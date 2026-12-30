import { describe, it, expect } from "vitest";
import { computeLarva } from "./larva";
import { scheduleProduction } from "./schedule";
import { DEFAULT_PATCH } from "../data/registry"; // 5.0.17: 애벌레 10.7초
import type { BuildEvent } from "./types";

const drones = (n: number, time = 0): BuildEvent[] =>
  Array.from({ length: n }, () => ({ time, kind: "train_unit", unitId: "drone" }));

describe("computeLarva — 저그 애벌레 풀", () => {
  it("시작 애벌레 3, 기지당 3까지만 참", () => {
    const lr = computeLarva([], DEFAULT_PATCH, "zerg");
    expect(lr.larvaAt(0)).toBe(3);
    expect(lr.larvaAt(100)).toBe(3); // 상한
  });

  it("비저그는 애벌레 없음", () => {
    expect(computeLarva([], DEFAULT_PATCH, "terran").larvaAt(50)).toBe(0);
  });

  it("퀸 인젝트는 애벌레 +3 (기본 상한 초과 가능)", () => {
    const lr = computeLarva([{ time: 0, kind: "inject" }], DEFAULT_PATCH, "zerg");
    expect(lr.larvaAt(0)).toBe(6); // 시작3 + 인젝트3
  });

  it("인젝트로 확보한 애벌레로 즉시 추가 생산", () => {
    // 인젝트(3) + 시작(3) = 6 → 드론 6기 즉시
    const events: BuildEvent[] = [
      { time: 0, kind: "inject" },
      ...drones(6),
    ];
    const d = scheduleProduction(events, DEFAULT_PATCH, "zerg").filter((s) => s.unitId === "drone");
    expect(d.every((x) => x.start === 0)).toBe(true);
  });

  it("애벌레 소비 후 10.7초마다 재생", () => {
    const lr = computeLarva(drones(3), DEFAULT_PATCH, "zerg"); // 3개 소비 → 0
    expect(lr.larvaAt(0)).toBe(0);
    expect(lr.larvaAt(10.7)).toBe(1); // 한 번 재생
    expect(lr.larvaAt(21.4)).toBe(2);
  });
});

describe("scheduleProduction — 애벌레 게이팅", () => {
  it("시작 3애벌레: 드론 3기 즉시, 4번째는 재생 대기(10.7s)", () => {
    const sched = scheduleProduction(drones(4), DEFAULT_PATCH, "zerg");
    const d = sched.filter((s) => s.unitId === "drone");
    expect(d[0].start).toBe(0);
    expect(d[1].start).toBe(0);
    expect(d[2].start).toBe(0);
    expect(d[3].start).toBeCloseTo(10.7, 5); // 애벌레 없어 다음 재생까지
    expect(d[3].facility).toBe("larva");
  });

  it("저글링 1클릭=쌍(애벌레 1): 3라바로 3쌍 즉시, 4번째는 재생 대기", () => {
    const events: BuildEvent[] = Array.from({ length: 4 }, () => ({
      time: 0,
      kind: "train_unit",
      unitId: "zergling",
    }));
    const z = scheduleProduction(events, DEFAULT_PATCH, "zerg").filter((s) => s.unitId === "zergling");
    expect(z[0].start).toBe(0);
    expect(z[1].start).toBe(0);
    expect(z[2].start).toBe(0);
    expect(z[3].start).toBeCloseTo(10.7, 5); // 애벌레 1 재생 대기
  });
});
