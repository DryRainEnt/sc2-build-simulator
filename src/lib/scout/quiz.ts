import { DEFAULT_TOL, conflictOf, remaining, truthsAt } from "./deduce";
import type { Observation, ScoutBuild } from "./types";

// 정찰 단서와 객관식 문제 생성. 난수는 주입받아 테스트에서 재현 가능하게 한다.

export type Rng = () => number;
export type Difficulty = "easy" | "normal" | "hard";

export const LEVELS: Record<Difficulty, { seconds: number; similar: boolean }> = {
  easy: { seconds: 25, similar: false },
  normal: { seconds: 15, similar: false },
  hard: { seconds: 10, similar: true },
};
export const QUESTIONS = 10;
const CHOICES = 4;
const STEP = 15;
const START = 45;

function pick<T>(xs: T[], rng: Rng, weight: (x: T) => number = () => 1): T {
  const ws = xs.map(weight);
  let r = rng() * ws.reduce((a, b) => a + b, 0);
  for (let i = 0; i < xs.length; i++) if ((r -= ws[i]) < 0) return xs[i];
  return xs[xs.length - 1];
}

export function shuffle<T>(xs: T[], rng: Rng): T[] {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/**
 * 시간순 단서 목록. 모두 정답 빌드에서 참이고, 전부 보면 pool 에서 정답만 남는다.
 * 각 단서는 그 시점까지 남은 후보를 하나 이상 지운다(적게 지우는 단서를 선호해 천천히 좁힌다).
 */
export function generateClues(answer: ScoutBuild, pool: ScoutBuild[], rng: Rng, tol = DEFAULT_TOL): Observation[] {
  const clues: Observation[] = [];
  let left = pool;
  for (let t = START; t <= answer.until && left.length > 1; t += STEP) {
    const useful = truthsAt(answer, pool, t)
      .map((o) => ({ o, cut: left.filter((b) => conflictOf(b, o, tol)).length }))
      .filter((x) => x.cut > 0);
    if (useful.length === 0) continue;
    const { o } = pick(useful, rng, (x) => 1 / x.cut);
    clues.push(o);
    left = left.filter((b) => !conflictOf(b, o, tol));
  }
  // 한 시각에 하나씩만 골라 놓친 후보가 있으면 전체 시각에서 마저 채운다.
  while (left.length > 1) {
    let best: { o: Observation; cut: number } | null = null;
    for (let t = START; t <= answer.until; t += STEP)
      for (const o of truthsAt(answer, pool, t)) {
        const cut = left.filter((b) => conflictOf(b, o, tol)).length;
        if (cut > (best?.cut ?? 0)) best = { o, cut };
      }
    if (!best) break; // 구별 불가 (테스트가 막아 준다)
    const { o } = best;
    clues.push(o);
    left = left.filter((b) => !conflictOf(b, o, tol));
  }
  return clues.sort((a, b) => a.t - b.t);
}

/** 두 빌드가 처음 갈라지는 시각. 늦을수록 헷갈리는 짝. */
export function divergence(a: ScoutBuild, b: ScoutBuild, tol = DEFAULT_TOL): number {
  for (let t = START; t <= a.until; t += STEP) if (truthsAt(a, [a, b], t).some((o) => conflictOf(b, o, tol))) return t;
  return Infinity;
}

export interface Question {
  answer: ScoutBuild;
  choices: ScoutBuild[];
  clues: Observation[];
}

export function makeQuestion(answer: ScoutBuild, pool: ScoutBuild[], level: Difficulty, rng: Rng): Question {
  const others = shuffle(pool.filter((b) => b.id !== answer.id), rng);
  if (LEVELS[level].similar) others.sort((a, b) => divergence(answer, b) - divergence(answer, a));
  const choices = shuffle([answer, ...others.slice(0, CHOICES - 1)], rng);
  const clues = generateClues(answer, choices, rng);
  // 쉬움이 아니면 판별에 도움 안 되는 참인 정보를 하나 섞어, 중요한 단서를 골라내게 한다.
  if (level !== "easy") {
    const used = new Set(clues.map((c) => c.id));
    const noise: Observation[] = [];
    for (let t = START; t <= Math.min(answer.until, 180); t += STEP)
      for (const o of truthsAt(answer, pool, t))
        if (o.n > 0 && !used.has(o.id) && remaining(choices, [o]).length === choices.length) noise.push(o);
    if (noise.length) clues.push(pick(noise, rng));
  }
  return { answer, choices, clues: clues.sort((a, b) => a.t - b.t) };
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
