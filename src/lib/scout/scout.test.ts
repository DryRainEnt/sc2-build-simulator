import { describe, expect, it } from "vitest";
import { DEFAULT_PATCH } from "../data/registry";
import type { Race } from "../engine/types";
import { SCOUT_BUILDS, buildsOf, parseSteps } from "./builds";
import { conflictOf, countAt, remaining, suggestScouting } from "./deduce";
import { makeQuiz, makeScenario, scoreFor, takeSnapshot, type Difficulty, type Rng } from "./quiz";
import { subject } from "./text";
import { TIPS } from "./tips";
import type { Observation } from "./types";

const RACES: Race[] = ["terran", "protoss", "zerg"];
const units = DEFAULT_PATCH.units;
const byId = (id: string) => SCOUT_BUILDS.find((b) => b.id === id)!;
const seeded = (seed: number): Rng => () => {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 2 ** 32;
};
const see = (t: number, id: string, op: Observation["op"], n: number, where: Observation["where"] = "home") =>
  ({ t, id, op, n, where }) satisfies Observation;

describe("빌드 도감 데이터", () => {
  it("id 중복 없음, 모든 단계가 해당 종족의 실제 유닛/건물/업그레이드", () => {
    expect(new Set(SCOUT_BUILDS.map((b) => b.id)).size).toBe(SCOUT_BUILDS.length);
    for (const b of SCOUT_BUILDS)
      for (const s of b.steps) {
        expect(units[s.id], `${b.id}: ${s.id}`).toBeDefined();
        // 애드온은 종족 필드와 무관하게 테란 빌드에서만
        expect(units[s.id].race, `${b.id}: ${s.id}`).toBe(b.race);
        expect(s.t, `${b.id}: ${s.id}`).toBeLessThanOrEqual(b.until);
      }
  });

  it("테크트리상 가능한 순서다 (선행 건물 완성 후 착수, 원본 기록 오차 12초 허용)", () => {
    const bad: string[] = [];
    for (const b of SCOUT_BUILDS)
      for (const s of b.steps) {
        const u = units[s.id];
        const needs = [...(u.requires ?? []), ...(u.category === "unit" ? (u.producedFrom ?? []) : [])];
        for (const need of needs) {
          const nd = units[need];
          if (!nd || nd.category !== "building" || nd.startCount || need === "pylon" || need === "supply_depot") continue; // 보급 건물은 도감에서 생략
          const ready = b.steps.filter((x) => x.id === need).map((x) => x.t + nd.buildTime);
          if (!ready.some((r) => r <= s.t + 12)) bad.push(`${b.id}: ${s.id}@${s.t} ← ${need} ${ready}`);
        }
      }
    expect(bad).toEqual([]);
  });

  it("형식 오류는 바로 드러난다", () => {
    expect(parseSteps("4:21 barracks*2, 0:35 barracks@proxy")).toEqual([
      { t: 35, id: "barracks", n: 1, where: "proxy" },
      { t: 261, id: "barracks", n: 2, where: "home" },
    ]);
    expect(() => parseSteps("35 barracks")).toThrow();
  });
});

describe("매치업과 팁", () => {
  it("모든 빌드에 팁이 있고 남는 팁은 없다", () => {
    expect(Object.keys(TIPS).sort()).toEqual(SCOUT_BUILDS.map((b) => b.id).sort());
    for (const [id, tip] of Object.entries(TIPS)) {
      const texts = [tip.exposed, ...Object.values(tip.late)];
      expect(texts.length, id).toBeGreaterThan(1);
      for (const x of texts) expect(x.ko && x.en, id).toBeTruthy();
    }
  });

  it("9개 매치업 모두 퀴즈를 낼 수 있고, 다른 매치업 빌드가 섞이지 않는다", () => {
    for (const me of RACES)
      for (const foe of RACES) {
        const pool = buildsOf(foe, me);
        expect(pool.length, `${me} vs ${foe}`).toBeGreaterThanOrEqual(4);
        for (const q of makeQuiz([pool], "hard", seeded(7))) {
          expect(q.choices).toHaveLength(4);
          expect(q.choices.every((c) => c.race === foe && TIPS[c.id].late[me])).toBe(true);
          expect(remaining(q.choices, q.snaps.flatMap((s) => s.obs))).toEqual([q.answer]);
        }
      }
    expect(buildsOf("terran", "zerg").map((b) => b.id)).not.toContain("t_proxy_marauder");
  });
});

describe("추론", () => {
  it("조사", () => {
    expect(subject("정제소")).toBe("정제소가");
    expect(subject("병영")).toBe("병영이");
  });

  it("기지 수는 시작 기지를 포함하고, 전진 건물은 본진에서 안 보인다", () => {
    expect(countAt(byId("t_111"), "command_center", "home", 90)).toBe(1);
    expect(countAt(byId("t_111"), "command_center", "home", 100)).toBe(2);
    expect(countAt(byId("t_proxy_reaper"), "barracks", "home", 120)).toBe(0);
    expect(countAt(byId("t_proxy_reaper"), "barracks", "proxy", 120)).toBe(2);
  });

  it("허용오차 안의 차이로는 지우지 않는다", () => {
    const b = byId("t_111"); // 앞마당 1:40
    expect(conflictOf(b, see(91, "command_center", "exactly", 2), 10)).toBeNull();
    expect(conflictOf(b, see(85, "command_center", "exactly", 2), 10)).toMatchObject({ kind: "late", at: 100 });
    expect(conflictOf(b, see(109, "command_center", "exactly", 1), 10)).toBeNull();
    expect(conflictOf(b, see(115, "command_center", "exactly", 1), 10)).toMatchObject({ kind: "early", n: 2, at: 100 });
    expect(conflictOf(b, see(120, "fusion_core", "atLeast", 1), 10)).toMatchObject({ kind: "never" });
  });

  it("'n개 이상'은 더 많은 빌드를 지우지 않는다", () => {
    const b = byId("p_4gate"); // 2:21 이후 관문 4
    expect(conflictOf(b, see(180, "gateway", "atLeast", 2))).toBeNull();
    expect(conflictOf(b, see(180, "gateway", "exactly", 2))).toMatchObject({ kind: "early", n: 3 });
  });

  it("데이터가 끝난 뒤의 관찰로는 '없다'고 단정하지 않는다", () => {
    const b = byId("z_12pool"); // 2:33 까지
    expect(conflictOf(b, see(240, "roach_warren", "atLeast", 1))).toBeNull();
    expect(conflictOf(b, see(120, "roach_warren", "atLeast", 1))).toMatchObject({ kind: "never" });
  });

  it("기본 유닛은 '없음'으로 지우지 않고, 시각이 너무 이르면 지운다", () => {
    expect(conflictOf(byId("z_proxy_hatch"), see(90, "zergling", "atLeast", 1))).toBeNull();
    expect(conflictOf(byId("z_3hatch"), see(90, "zergling", "atLeast", 1))).toMatchObject({ kind: "late" });
  });

  it("건설 중/완성 상태로 시각을 가늠한다", () => {
    const b = byId("t_111"); // 군수공장 2:08 착공, 43초 → 2:51 완성
    const at = (t: number, state: "wip" | "done") => conflictOf(b, { ...see(t, "factory", "atLeast", 1), state });
    expect(at(150, "wip")).toBeNull();
    expect(at(100, "wip")).toMatchObject({ kind: "late", at: 128 });
    expect(at(200, "wip")).toMatchObject({ kind: "finished" });
    expect(at(200, "done")).toBeNull();
    expect(at(140, "done")).toMatchObject({ kind: "late" });
    // 수비 건물은 보여도 근거로 쓰지 않는다
    expect(conflictOf(byId("t_3rax"), see(90, "bunker", "atLeast", 1))).toBeNull();
  });

  it("본진에 병영이 없는데 가스가 있으면 전진 병영만 남는다", () => {
    const left = remaining(buildsOf("terran"), [see(75, "barracks", "exactly", 0), see(75, "refinery", "atLeast", 1)]);
    expect(left.map((b) => b.id).sort()).toEqual(["t_proxy_marauder", "t_proxy_reaper"]);
  });

  it("정찰 추천은 후보를 실제로 줄이는 것만, 후보가 하나면 없음", () => {
    for (const r of RACES) {
      const s = suggestScouting(buildsOf(r));
      expect(s.length).toBeGreaterThan(0);
      for (const x of s) expect(x.expected).toBeLessThan(buildsOf(r).length);
    }
    expect(suggestScouting([byId("t_111")])).toEqual([]);
  });
});

describe("문제 생성", () => {
  it("정찰 장면: 보인 것만 담고, 실제보다 많이 세지 않으며, 정답과 모순되지 않는다", () => {
    for (const b of SCOUT_BUILDS)
      for (let seed = 1; seed <= 30; seed++) {
        const rng = seeded(seed);
        const t = 60 + Math.floor(rng() * (b.until - 70));
        const snap = takeSnapshot(b, t, 0.6, rng);
        for (const o of snap.obs) {
          expect(o.t).toBe(t);
          expect(o.n).toBeLessThanOrEqual(countAt(b, o.id, o.where, t));
          expect(conflictOf(b, o, 0), `${b.id} ${JSON.stringify(o)}`).toBeNull();
          // 못 본 것을 "없다"고 말하지 않는다 (직접 본 빈 앞마당만 예외)
          if (o.op === "exactly") expect(o).toMatchObject({ n: 1, id: { terran: "command_center", protoss: "nexus", zerg: "hatchery" }[b.race] });
        }
      }
  });

  it("추론 시나리오: 시간순이고 매 장면이 후보를 줄이며 정답은 끝까지 남는다", () => {
    let solved = 0;
    let total = 0;
    for (const race of RACES)
      for (const answer of buildsOf(race))
        for (let seed = 1; seed <= 25; seed++) {
          const pool = buildsOf(race);
          const snaps = makeScenario(answer, pool, seeded(seed));
          expect(snaps.length, `${answer.id} #${seed}`).toBeGreaterThan(0);
          let left = pool;
          snaps.forEach((s, i) => {
            if (i) expect(s.t).toBeGreaterThan(snaps[i - 1].t);
            const next = remaining(left, s.obs);
            expect(next.length).toBeLessThan(left.length);
            expect(next).toContain(answer);
            left = next;
          });
          total++;
          if (left.length === 1) solved++;
        }
    expect(solved / total).toBeGreaterThan(0.6);
  });

  it("퀴즈: 10문제, 보기 4개, 보기 중 정답 유일, 정답 반복 없음, 대부분 한 장면", () => {
    let two = 0;
    let all = 0;
    for (const level of ["easy", "normal", "hard"] as Difficulty[])
      for (let seed = 1; seed <= 20; seed++) {
        const qs = makeQuiz(RACES.map((r) => buildsOf(r)), level, seeded(seed));
        expect(qs).toHaveLength(10);
        expect(new Set(qs.map((q) => q.answer.id)).size).toBe(10);
        for (const q of qs) {
          expect(new Set(q.choices.map((c) => c.id)).size).toBe(4);
          expect(q.choices.every((c) => c.race === q.answer.race)).toBe(true);
          expect(remaining(q.choices, q.snaps.flatMap((s) => s.obs)).map((b) => b.id)).toEqual([q.answer.id]);
          all++;
          if (q.snaps.length > 1) two++;
        }
      }
    expect(two / all).toBeLessThan(0.1);
  });

  it("빌드 수보다 문제가 많아도 같은 정답이 연달아 나오지 않는다", () => {
    for (let seed = 1; seed <= 20; seed++) {
      const ids = makeQuiz([buildsOf("terran")], "easy", seeded(seed), 30).map((q) => q.answer.id);
      ids.slice(1).forEach((id, i) => expect(id).not.toBe(ids[i]));
    }
  });

  it("후보가 없으면 빈 퀴즈 (무한 반복하지 않음)", () => {
    expect(makeQuiz([[]], "easy", seeded(1))).toEqual([]);
  });

  it("점수: 오답 0, 빠를수록·연속일수록 높다", () => {
    expect(scoreFor(false, 1, 5)).toBe(0);
    expect(scoreFor(true, 0, 1)).toBe(100);
    expect(scoreFor(true, 1, 1)).toBe(200);
    expect(scoreFor(true, 1, 9)).toBe(300);
  });
});
