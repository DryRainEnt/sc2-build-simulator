import type { Race } from "../engine/types";

/** 빌드 성향. */
export type BuildStyle = "macro" | "pressure" | "allin";
/** 어디서 봤는가: 본진·앞마당 / 전진(맵 중앙·내 기지 근처). */
export type Where = "home" | "proxy";

export interface Text {
  ko: string;
  en: string;
}

/** 빌드의 한 단계. t = 건설/생산 "시작" 시각(초). */
export interface BuildStep {
  t: number;
  id: string;
  n: number;
  where: Where;
}

export interface ScoutBuild {
  id: string;
  race: Race;
  style: BuildStyle;
  name: Text;
  /** 특징 한 줄. */
  desc: Text;
  /** 알아챘을 때의 대응 한 줄. */
  answer: Text;
  steps: BuildStep[];
  /** 데이터가 있는 마지막 시각(초). 이후는 "모름"으로 취급한다. */
  until: number;
  source: string;
}

/**
 * 정찰 정보 하나.
 * - atLeast: n개 이상 봤다 (일부만 봤을 때)
 * - exactly: 전부 확인했고 정확히 n개다 (0 = 없음)
 */
export interface Observation {
  t: number;
  id: string;
  op: "atLeast" | "exactly";
  n: number;
  where: Where;
  /** 건물 상태. done = 완성된 것 n개, wip = 건설 중인 것 n개. 없으면 착공 여부만 본다. */
  state?: "done" | "wip";
}

/** 한 번의 정찰 장면: t초에 시야에 들어온 것들. 여기 없는 것은 "없음"이 아니라 "못 봄"이다. */
export interface Snapshot {
  t: number;
  obs: Observation[];
}
