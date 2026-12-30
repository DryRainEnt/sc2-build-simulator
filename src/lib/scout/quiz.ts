import { DEFAULT_PATCH } from "../data/registry";
import { DEFAULT_TOL, TOWN_HALLS, conflictOf, countAt, eliminatedBy, isTownHall, isUnit, remaining, truthsAt } from "./deduce";
import type { Observation, ScoutBuild, Snapshot, Where } from "./types";

// 정찰 장면과 객관식 문제 생성. 난수는 주입받아 테스트에서 재현 가능하게 한다.

export type Rng = () => number;
export type Difficulty = "easy" | "normal" | "hard";

/** visibility: 건물·유닛 하나가 정찰에서 눈에 띌 확률. */
export const LEVELS: Record<Difficulty, { seconds: number; visibility: number; similar: boolean }> = {
  easy: { seconds: 30, visibility: 0.85, similar: false },
  normal: { seconds: 20, visibility: 0.65, similar: false },
  hard: { seconds: 15, visibility: 0.5, similar: true },
};
/** 앞마당은 입구 근처라 본진 안쪽보다 잘 보인다. */
const NATURAL_VISIBILITY = 0.85;
/** 전진 건물은 숨겨 짓는 것이라 덜 보인다. */
const PROXY_FACTOR = 0.6;
export const QUESTIONS = 10;
const CHOICES = 4;
const STEP = 15;
const START = 45;

export function shuffle<T>(xs: T[], rng: Rng): T[] {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/**
 * t초에 정찰한 장면. 건물·유닛은 하나하나 visibility 확률로만 눈에 띈다.
 * 보인 것만 담으므로, 빠진 것이 "없다"는 뜻은 아니다. 예외는 직접 눈으로 본 빈 앞마당.
 */
export function takeSnapshot(b: ScoutBuild, t: number, visibility: number, rng: Rng): Snapshot {
  const seen = (n: number, p: number) => Array.from({ length: n }).filter(() => rng() < p).length;
  const obs: Observation[] = [];
  const hall = b.steps.find((s) => isTownHall(s.id))?.id ?? TOWN_HALLS[b.race];

  if (rng() < NATURAL_VISIBILITY && countAt(b, hall, "home", t) === 1) {
    obs.push({ t, id: hall, op: "exactly", n: 1, where: "home" });
  }
  const groups = new Map<string, { id: string; where: Where; done: number; wip: number }>();
  for (const s of b.steps) {
    const u = DEFAULT_PATCH.units[s.id];
    if (u.category !== "building" || s.t > t) continue;
    const g = groups.get(s.id + s.where) ?? { id: s.id, where: s.where, done: 0, wip: 0 };
    if (s.t + u.buildTime <= t) g.done += s.n;
    else g.wip += s.n;
    groups.set(s.id + s.where, g);
  }
  for (const g of groups.values()) {
    const isBase = isTownHall(g.id) && g.where === "home";
    const p = isBase ? NATURAL_VISIBILITY : g.where === "proxy" ? visibility * PROXY_FACTOR : visibility;
    const done = seen(g.done, p);
    const wip = seen(g.wip, p);
    // 완성된 기지는 시작 기지까지 합친 수로 적는다
    if (done) obs.push({ t, id: g.id, op: "atLeast", n: done + (isBase ? 1 : 0), where: g.where, state: "done" });
    if (wip) obs.push({ t, id: g.id, op: "atLeast", n: wip, where: g.where, state: "wip" });
  }
  for (const id of new Set(b.steps.map((s) => s.id).filter(isUnit))) {
    // countAt 은 생산이 끝난 유닛만 센다
    const n = seen(countAt(b, id, "home", t), visibility);
    if (n) obs.push({ t, id, op: "atLeast", n, where: "home" });
  }
  return { t, obs };
}

export const flat = (snaps: Snapshot[]): Observation[] => snaps.flatMap((s) => s.obs);
const between = (lo: number, hi: number, rng: Rng) => 5 * Math.round((lo + rng() * Math.max(0, hi - lo)) / 5);
const lastTime = (b: ScoutBuild) => Math.floor((b.until - DEFAULT_TOL) / 5) * 5;

/**
 * 추론 훈련용 정찰 장면들. 시간순이고 매 장면이 후보를 하나 이상 지운다.
 * 일부만 보이는 정보라 끝까지 봐도 후보가 여럿 남을 수 있다(실전과 같다).
 */
export function makeScenario(answer: ScoutBuild, pool: ScoutBuild[], rng: Rng, visibility = 0.6): Snapshot[] {
  const out: Snapshot[] = [];
  let left = pool;
  for (let t = between(55, 80, rng); t <= lastTime(answer) && left.length > 1; t += between(20, 40, rng)) {
    for (let i = 0; i < 8; i++) {
      const snap = takeSnapshot(answer, t, visibility, rng);
      const next = remaining(left, snap.obs);
      if (snap.obs.length < 2 || next.length === left.length) continue;
      out.push(snap);
      left = next;
      break;
    }
  }
  return out;
}

/** 두 빌드가 처음 갈라지는 시각. 늦을수록 헷갈리는 짝. */
export function divergence(a: ScoutBuild, b: ScoutBuild, tol = DEFAULT_TOL): number {
  for (let t = START; t <= a.until; t += STEP) if (truthsAt(a, [a, b], t).some((o) => conflictOf(b, o, tol))) return t;
  return Infinity;
}

export interface Question {
  answer: ScoutBuild;
  choices: ScoutBuild[];
  /** 보통 한 장면. 한 번으로 가릴 수 없는 빌드만 두 장면. */
  snaps: Snapshot[];
}

/** 장면을 먼저 뽑고, 그 장면과 모순되는 빌드로 오답 보기를 채운다 → 보기 중 정답은 항상 하나. */
export function makeQuestion(answer: ScoutBuild, pool: ScoutBuild[], level: Difficulty, rng: Rng): Question {
  const { visibility, similar } = LEVELS[level];
  const wrongNeeded = Math.min(CHOICES, pool.length) - 1;
  const end = lastTime(answer);
  let best: { snaps: Snapshot[]; wrong: ScoutBuild[] } = { snaps: [], wrong: [] };
  for (let i = 0; i < 120 && best.wrong.length < wrongNeeded; i++) {
    // 잘 안 갈리면 점점 더 많이 보여주고, 마지막에는 두 번 정찰한 것으로 한다.
    const vis = Math.min(1, visibility + i / 100);
    const first = takeSnapshot(answer, between(Math.min(75, end), end, rng), vis, rng);
    const snaps = [first];
    if (i >= 60) snaps.push(takeSnapshot(answer, between(Math.min(60, end), end, rng), vis, rng));
    snaps.sort((x, y) => x.t - y.t);
    if (snaps.some((s) => s.obs.length < 3) && i < 60) continue;
    const wrong = pool.filter((b) => eliminatedBy(b, flat(snaps)));
    if (wrong.length > best.wrong.length) best = { snaps, wrong };
  }
  const others = shuffle(best.wrong, rng);
  if (similar) others.sort((a, b) => divergence(answer, b) - divergence(answer, a));
  return { answer, choices: shuffle([answer, ...others.slice(0, wrongNeeded)], rng), snaps: best.snaps };
}

/** 정답이 최대한 겹치지 않는 한 판. pool 은 종족별로 나뉜 후보 목록들. */
export function makeQuiz(pools: ScoutBuild[][], level: Difficulty, rng: Rng, count = QUESTIONS): Question[] {
  const entries = pools.flatMap((pool) => pool.map((answer) => ({ answer, pool })));
  if (entries.length === 0) return [];
  const order: typeof entries = [];
  while (order.length < count) {
    const batch = shuffle(entries, rng);
    // 이어 붙일 때 같은 문제가 연달아 나오지 않게
    if (batch.length > 1 && order.length && batch[0].answer === order[order.length - 1].answer) batch.reverse();
    order.push(...batch);
  }
  return order.slice(0, count).map((e) => makeQuestion(e.answer, e.pool, level, rng));
}

/** 맞히면 100 + 남은 시간 비례 최대 100 + 연속 정답 보너스(최대 100). */
export function scoreFor(correct: boolean, leftRatio: number, streak: number): number {
  if (!correct) return 0;
  return 100 + Math.round(100 * Math.max(0, Math.min(1, leftRatio))) + 25 * Math.min(4, Math.max(0, streak - 1));
}
