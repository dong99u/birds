import type { Feature, FeatureCollection, MultiLineString, Point } from "geojson";
import type { LngLat, Track } from "@/data/types";
import { densify, interpolateGreatCircle, splitAtAntimeridian } from "./geo";

export interface Segment {
  fromDay: number;
  toDay: number;
  from: LngLat;
  to: LngLat;
  path: LngLat[];
  place: string;
  moving: boolean;
}

const segmentCache = new Map<string, Segment[]>();

export function segmentsOf(track: Track): Segment[] {
  const cached = segmentCache.get(track.id);
  if (cached) return cached;
  const segments = track.points.slice(1).map((p, i) => {
    const prev = track.points[i];
    const moving = prev.at[0] !== p.at[0] || prev.at[1] !== p.at[1];
    return {
      fromDay: prev.day,
      toDay: p.day,
      from: prev.at,
      to: p.at,
      path: moving ? densify(prev.at, p.at) : [prev.at],
      place: moving ? `${prev.place} → ${p.place}` : prev.place,
      moving,
    };
  });
  segmentCache.set(track.id, segments);
  return segments;
}

export function segmentAt(segments: Segment[], day: number): number {
  const i = segments.findIndex((s) => day < s.toDay);
  return i === -1 ? segments.length - 1 : i;
}

export interface TrackState {
  position: LngLat;
  place: string;
  moving: boolean;
  travelled: LngLat[];
}

export function trackStateAt(track: Track, day: number): TrackState {
  const segments = segmentsOf(track);
  const index = segmentAt(segments, day);
  const seg = segments[index];
  const t = Math.min(1, Math.max(0, (day - seg.fromDay) / Math.max(1, seg.toDay - seg.fromDay)));
  const position = seg.moving ? interpolateGreatCircle(seg.from, seg.to, t) : seg.from;

  const travelled: LngLat[] = [];
  for (let i = 0; i < index; i++) travelled.push(...segments[i].path);
  if (seg.moving) {
    const keep = Math.floor(t * (seg.path.length - 1));
    travelled.push(...seg.path.slice(0, keep + 1), position);
  } else {
    travelled.push(position);
  }
  return { position, place: seg.place, moving: seg.moving, travelled };
}

function multiLine(coords: LngLat[]): MultiLineString {
  return { type: "MultiLineString", coordinates: splitAtAntimeridian(coords) };
}

export function fullPaths(tracks: Track[], colorOf: (speciesId: string) => string): FeatureCollection<MultiLineString> {
  return {
    type: "FeatureCollection",
    features: tracks.map((track) => ({
      type: "Feature",
      geometry: multiLine(segmentsOf(track).flatMap((s) => s.path)),
      properties: { id: track.id, color: colorOf(track.speciesId) },
    })),
  };
}

export function trackFeaturesAt(
  tracks: Track[],
  day: number,
  colorOf: (speciesId: string) => string,
  nameOf: (speciesId: string) => string,
): { lines: FeatureCollection<MultiLineString>; heads: FeatureCollection<Point> } {
  const lines: Feature<MultiLineString>[] = [];
  const heads: Feature<Point>[] = [];
  for (const track of tracks) {
    const state = trackStateAt(track, day);
    const color = colorOf(track.speciesId);
    lines.push({ type: "Feature", geometry: multiLine(state.travelled), properties: { id: track.id, color } });
    heads.push({
      type: "Feature",
      geometry: { type: "Point", coordinates: state.position },
      properties: {
        id: track.id,
        speciesId: track.speciesId,
        color,
        label: `${nameOf(track.speciesId)}\n${state.place}`,
        moving: state.moving ? 1 : 0,
      },
    });
  }
  return {
    lines: { type: "FeatureCollection", features: lines },
    heads: { type: "FeatureCollection", features: heads },
  };
}
