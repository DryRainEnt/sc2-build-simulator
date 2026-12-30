import { derived } from "svelte/store";
import { formatTime } from "../config";
import { lang, un } from "../i18n";
import { type Conflict, isTownHall, isUnit, nameOf } from "./deduce";
import type { Observation, Text } from "./types";

/** 주격 조사 (받침 있으면 "이", 없으면 "가"). */
export function subject(word: string): string {
  const code = word.charCodeAt(word.length - 1) - 0xac00;
  return `${word}${code >= 0 && code < 11172 && code % 28 > 0 ? "이" : "가"}`;
}

/** 게임 시계 표기 (정찰 훈련은 항상 분:초). */
export const clock = (t: number): string => formatTime(t, "mmss");

/** 언어별 텍스트 선택. 사용: {$tx(build.name)} */
export const tx = derived(lang, ($l) => (x: Text) => x[$l]);

/** 정찰 정보 → 문장 (시각 제외). */
export const describeObs = derived([lang, un], ([$l, $un]) => (o: Observation): string => {
  const ko = $l === "ko";
  const name = $un(o.id, nameOf(o.id));
  if (o.state) {
    const wip = o.state === "wip";
    if (isTownHall(o.id) && o.where === "home") {
      if (wip) return ko ? "확장 기지 건설 중" : "Expansion under construction";
      return ko ? `완성된 기지 ${o.n}개` : `${o.n} finished bases`;
    }
    const w = o.where === "proxy" ? (ko ? `전진 ${name}` : `Proxy ${name}`) : name;
    if (ko) return `${w} ${o.n}개 ${wip ? "건설 중" : "완성"}`;
    return `${o.n} × ${w} ${wip ? "in progress" : "finished"}`;
  }
  if (isTownHall(o.id) && o.where === "home") {
    if (o.op === "atLeast") return ko ? `기지 ${o.n}개 이상` : `${o.n}+ bases`;
    if (o.n === 1) return ko ? "기지 1개뿐 (앞마당 없음)" : "Only 1 base (no natural)";
    return ko ? `기지 ${o.n}개` : `${o.n} bases`;
  }
  const label = o.where === "proxy" ? (ko ? `전진 ${name}` : `Proxy ${name}`) : name;
  if (o.op === "exactly") {
    if (o.n === 0) return ko ? `본진·앞마당에 ${name} 없음` : `No ${name} at main or natural`;
    return ko ? `${label} ${o.n}개뿐` : `Exactly ${o.n} ${label}`;
  }
  if (o.n === 1) return ko ? `${label} 발견` : `${label} spotted`;
  if (isUnit(o.id)) return ko ? `${label} ${o.n}기` : `${o.n} × ${label}`;
  return ko ? `${label} ${o.n}개 이상` : `${o.n}+ ${label}`;
});

/** 지워진 이유 → 문장. */
export const describeConflict = derived([lang, un], ([$l, $un]) => (o: Observation, c: Conflict): string => {
  const ko = $l === "ko";
  const unit = $un(o.id, nameOf(o.id));
  const base = isTownHall(o.id) && o.where === "home";
  const proxy = o.where === "proxy";
  const name = base ? (ko ? "기지" : "base") : proxy ? (ko ? `전진 ${unit}` : `proxy ${unit}`) : unit;
  if (c.kind === "never") {
    if (c.n === 1) return ko ? `이 빌드에는 ${subject(name)} 없음` : `No ${name} in this build`;
    return ko ? `이 빌드는 ${name} ${c.n}개까지 가지 않음` : `Never reaches ${c.n} × ${name}`;
  }
  const at = clock(c.at);
  if (c.kind === "finished") return ko ? `${name} 건설은 ${at}에 이미 끝남` : `${name} already finished by ${at}`;
  if (c.kind === "late" && o.state === "done") return ko ? `${name} ${c.n}개째 완성은 ${at}` : `${name} #${c.n} finishes at ${at}`;
  if (c.kind === "late") return ko ? `${name} ${c.n}개째는 ${at}` : `${name} #${c.n} only at ${at}`;
  return ko ? `${at}에 이미 ${name} ${c.n}개` : `Already ${c.n} × ${name} at ${at}`;
});

export const STYLE_LABEL = { macro: "운영", pressure: "압박", allin: "올인·날빌" } as const;
