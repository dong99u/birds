"use client";

import { useEffect, useMemo, useState } from "react";
import type { Species } from "@/data/types";
import { distributionAt } from "./distribution";
import { ST_ENABLED, loadStIndex, loadStSpecies, stDistributionAt, type StSpecies } from "./stDistribution";
import type { DistPoint } from "./globe/scene";

/**
 * 지구본에 찍을 종 분포 점.
 * eBird S&T 파일이 있는 종은 주간 상대 개체량을, 나머지는 근사 분포를 쓴다. 읽는 중인 종은 잠시 비운다.
 */
export function useDistribution(visibleSpecies: Species[], day: number): DistPoint[] {
  // eBird 파일이 있는 종 id (null = 목록을 읽는 중). 플래그가 꺼져 있으면 빈 집합이다
  const [stIds, setStIds] = useState<Set<string> | null>(() => (ST_ENABLED ? null : new Set()));
  // 종별 eBird 데이터. null이면 읽기에 실패해 근사 분포를 쓴다
  const [stData, setStData] = useState<Record<string, StSpecies | null>>({});

  useEffect(() => {
    if (!ST_ENABLED) return;
    loadStIndex().then((index) => setStIds(new Set(Object.keys(index.species))));
  }, []);

  useEffect(() => {
    if (!stIds) return;
    for (const species of visibleSpecies) {
      if (!stIds.has(species.id)) continue;
      loadStSpecies(species.id).then((data) =>
        setStData((prev) => (species.id in prev ? prev : { ...prev, [species.id]: data })),
      );
    }
  }, [stIds, visibleSpecies]);

  return useMemo(() => {
    if (ST_ENABLED && !stIds) return [];
    const real: StSpecies[] = [];
    const approx: Species[] = [];
    for (const species of visibleSpecies) {
      const data = stData[species.id];
      if (!ST_ENABLED || !stIds!.has(species.id) || data === null) approx.push(species);
      else if (data) real.push(data);
    }
    const features = [...distributionAt(approx, day).features, ...stDistributionAt(real, day).features];
    return features.map((f) => ({
      at: f.geometry.coordinates as [number, number],
      species: f.properties!.species as string,
      w: f.properties!.w as number,
    }));
  }, [visibleSpecies, day, stIds, stData]);
}
