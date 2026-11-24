"use client";

import { useSyncExternalStore } from "react";
import { sound, type SoundState } from "./sound";

const SERVER: SoundState = { enabled: false, playing: null };

export function useSound(): SoundState {
  return useSyncExternalStore(
    (cb) => sound.subscribe(cb),
    () => sound.snapshot,
    () => SERVER,
  );
}
