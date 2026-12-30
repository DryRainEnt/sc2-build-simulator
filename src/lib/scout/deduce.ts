import type { Race } from "../engine/types";
import { DEFAULT_PATCH } from "../data/registry";
import type { BuildStep, Observation, ScoutBuild } from "./types";

// 정찰 정보로 빌드 후보를 지우는 로직.
//
// 실제 상대는 교과서 타이밍에서 몇 초씩 벗어나므로 허용오차(tol)를 둔다.
// "n개 이상"은 t+tol 까지 n개가 될 수 있으면 통과, "정확히 n개"는 거기에 더해
// t-tol 에 이미 n개를 넘지 않았어야 통과한다. 빌드 데이터가 끝난 뒤(until)의 일은 모르므로 지우지 않는다.

export const DEFAULT_TOL = 10;
export const TOWN_HALLS: Record<Race, string> = { terran: "command_center", protoss: "nexus", zerg: "hatchery" };
/** 상황에 따라 누구나 짓는 건물 — 빌드 판별 근거로 쓰지 않는다. */
const ADAPTIVE = new Set(["bunker", "missile_turret", "spore_crawler", "spine_crawler", "shield_battery"]);
/** 어느 빌드든 뽑을 수 있는 기본 유닛 — 원본 기록에 없다고 해서 그 빌드를 지우지 않는다. */
const COMMON_UNITS = new Set(["marine", "zergling", "queen"]);
/** 기지 변형 — 기지 수에 이미 포함. 번식지만 테크 신호로 남긴다. */
const TOWN_HALL_MORPHS = new Set(["orbital_command", "planetary_fortress"]);

const units = DEFAULT_PATCH.units;

export const isTownHall = (id: string): boolean => Object.values(TOWN_HALLS).includes(id);
export const isUnit = (id: string): boolean => units[id]?.category === "unit";
export const nameOf = (id: string): string => units[id]?.name ?? id;

/** 정찰 정보로 쓸 수 있는 항목인가 (건물·유닛. 업그레이드/애드온/수비 건물 제외). */
export function isObservable(id: string): boolean {
  const u = units[id];
  if (!u || u.addon || ADAPTIVE.has(id) || TOWN_HALL_MORPHS.has(id)) return false;
  return u.category === "building" || u.category === "unit";
}

/** 빌드들에 등장하는 관찰 가능 항목 (건물 먼저, 처음 등장하는 순). */
export function observableIds(builds: ScoutBuild[]): { buildings: string[]; units: string[] } {
  const first = new Map<string, number>();
  for (const b of builds)
    for (const s of b.steps)
      if (isObservable(s.id)) first.set(s.id, Math.min(first.get(s.id) ?? Infinity, s.t));
  const ids = [...first.keys()].sort((a, b) => first.get(a)! - first.get(b)!);
  return { buildings: ids.filter((i) => !isUnit(i)), units: ids.filter(isUnit) };
}

/** 그 단계가 눈에 보이기 시작하는 시각: 건물은 착공, 유닛은 완성(워프인 반영). */
function visibleAt(b: ScoutBuild, s: BuildStep): number {
  if (!isUnit(s.id)) return s.t;
  const u = units[s.id];
  const warpgate = b.steps.find((x) => x.id === "warpgate");
  // 시간 증폭을 감안해 연구 80초 뒤부터 소환으로 본다.
  if (warpgate && u.producedFrom?.includes("gateway") && s.t >= warpgate.t + 80) {
    return s.t + (DEFAULT_PATCH.warpInSeconds ?? 4);
  }
  return s.t + u.buildTime;
}

/** t초까지 보이는 개수. 기지는 시작 기지 1개를 포함한다. */
export function countAt(b: ScoutBuild, id: string, where: Observation["where"], t: number): number {
  let n = where === "home" && isTownHall(id) ? 1 : 0;
  for (const s of b.steps) if (s.id === id && (isUnit(id) || s.where === where) && visibleAt(b, s) <= t) n += s.n;
  return n;
}

/** n개째가 보이는 시각. 없으면 null. */
function timeOfNth(b: ScoutBuild, id: string, where: Observation["where"], n: number): number | null {
  const times = b.steps
    .filter((s) => s.id === id && (isUnit(id) || s.where === where))
    .map((s) => visibleAt(b, s))
    .sort((x, y) => x - y);
  return times.find((t) => countAt(b, id, where, t) >= n) ?? null;
}

/** 후보에서 지워지는 이유. */
export type Conflict =
  | { kind: "never"; n: number } // 이 빌드에는 n개째가 (데이터 범위 안에) 없다
  | { kind: "late"; n: number; at: number } // n개째는 at 에야 나온다
  | { kind: "early"; n: number; at: number } // at 에 이미 n개다
  | { kind: "finished"; at: number }; // 건설 중이어야 하는데 at 에 이미 완성된다

/** 건설 상태까지 본 건물의 모순. */
function stateConflict(b: ScoutBuild, o: Observation, tol: number): Conflict | null {
  const build = units[o.id].buildTime;
  const starts = b.steps.filter((s) => s.id === o.id && s.where === o.where).flatMap((s) => Array<number>(s.n).fill(s.t));
  if (o.state === "done") {
    if (o.t + tol > b.until) return null;
    const need = o.n - (isTownHall(o.id) && o.where === "home" ? 1 : 0);
    if (need <= 0 || starts.filter((s) => s + build <= o.t + tol).length >= need) return null;
    return starts.length < need ? { kind: "never", n: o.n } : { kind: "late", n: o.n, at: starts[need - 1] + build };
  }
  if (starts.filter((s) => s <= o.t + tol && s + build > o.t - tol).length >= o.n) return null;
  if (o.t + tol > b.until) return null; // 기록이 끝난 뒤 새로 짓는 중일 수 있다
  const later = starts.find((s) => s > o.t + tol);
  if (later !== undefined) return { kind: "late", n: starts.indexOf(later) + 1, at: later };
  return starts.length ? { kind: "finished", at: starts[starts.length - 1] + build } : { kind: "never", n: o.n };
}

/** 관찰과 빌드의 모순. 양립 가능하면 null. */
export function conflictOf(b: ScoutBuild, o: Observation, tol = DEFAULT_TOL): Conflict | null {
  // 수비 건물·애드온 등은 누구나 지을 수 있어 장면에는 보여도 판별 근거로 쓰지 않는다.
  if (!isObservable(o.id)) return null;
  if (o.state) return stateConflict(b, o, tol);
  // 마릿수는 같은 빌드라도 조금씩 다르다. 기본 유닛은 나왔는지만, 나머지는 본 수의 절반만 요구한다.
  if (isUnit(o.id) && o.n > 1) {
    o = { ...o, n: COMMON_UNITS.has(o.id) ? 1 : Math.ceil(o.n / 2) };
  }
  if (o.t + tol <= b.until && countAt(b, o.id, o.where, o.t + tol) < o.n) {
    const at = timeOfNth(b, o.id, o.where, o.n);
    if (at === null && COMMON_UNITS.has(o.id)) return null;
    return at === null ? { kind: "never", n: o.n } : { kind: "late", n: o.n, at };
  }
  if (o.op === "exactly" && countAt(b, o.id, o.where, o.t - tol) > o.n) {
    return { kind: "early", n: o.n + 1, at: timeOfNth(b, o.id, o.where, o.n + 1)! };
  }
  return null;
}

/** 빌드를 지우는 첫 관찰과 이유. 살아 있으면 null. */
export function eliminatedBy(
  b: ScoutBuild,
  obs: Observation[],
  tol = DEFAULT_TOL,
): { obs: Observation; conflict: Conflict } | null {
  for (const o of obs) {
    const conflict = conflictOf(b, o, tol);
    if (conflict) return { obs: o, conflict };
  }
  return null;
}

export function remaining(builds: ScoutBuild[], obs: Observation[], tol = DEFAULT_TOL): ScoutBuild[] {
  return builds.filter((b) => !eliminatedBy(b, obs, tol));
}

/** 이 빌드를 t초에 정찰했을 때 참인 관찰 전부. */
export function truthsAt(b: ScoutBuild, pool: ScoutBuild[], t: number): Observation[] {
  if (t > b.until) return [];
  const ids = observableIds(pool);
  const out: Observation[] = [];
  for (const id of ids.buildings) {
    out.push({ t, id, op: "exactly", n: countAt(b, id, "home", t), where: "home" });
    const p = countAt(b, id, "proxy", t);
    if (p > 0) out.push({ t, id, op: "atLeast", n: p, where: "proxy" });
  }
  // 유닛은 못 볼 수도, 이미 죽었을 수도 있으니 "봤다"만 근거로 쓴다.
  for (const id of ids.units) if (countAt(b, id, "home", t) > 0) out.push({ t, id, op: "atLeast", n: 1, where: "home" });
  return out;
}

export interface Suggestion {
  t: number;
  id: string;
  /** 확인했을 때 평균적으로 남는 후보 수. */
  expected: number;
}

/** 다음에 확인하면 후보가 가장 많이 줄어드는 (시각, 본진 건물) 추천. 항목당 하나. */
export function suggestScouting(cands: ScoutBuild[], from = 40, tol = DEFAULT_TOL, limit = 3): Suggestion[] {
  if (cands.length < 2) return [];
  const best = new Map<string, Suggestion>();
  for (let t = Math.max(40, Math.ceil(from / 15) * 15); t <= 240; t += 15) {
    for (const id of observableIds(cands).buildings) {
      let sum = 0;
      for (const truth of cands) {
        // 데이터가 끝난 빌드는 결과를 모르므로 하나도 못 줄인다고 본다.
        if (t > truth.until) sum += cands.length;
        else sum += remaining(cands, [{ t, id, op: "exactly", n: countAt(truth, id, "home", t), where: "home" }], tol).length;
      }
      const expected = sum / cands.length;
      if (expected < cands.length && expected < (best.get(id)?.expected ?? Infinity)) best.set(id, { t, id, expected });
    }
  }
  return [...best.values()].sort((a, b) => a.expected - b.expected || a.t - b.t).slice(0, limit);
}
