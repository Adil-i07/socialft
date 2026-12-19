import { useEffect, useSyncExternalStore } from "react";

/**
 * ระดับเสียงรีลที่ใช้ร่วมกันทุกคลิป: เริ่มต้น 25% และปรับตรงไหนก็มีผลกับทุกคลิป
 * (จำค่าไว้ใน localStorage ให้ด้วย)
 */
type ReelAudio = { volume: number; muted: boolean };

const DEFAULT_VOLUME = 0.25;
const KEY = "ft-reel-volume";
const SERVER_STATE: ReelAudio = { volume: DEFAULT_VOLUME, muted: false };

let state: ReelAudio = SERVER_STATE;
let loaded = false;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

function load() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  try {
    const raw = localStorage.getItem(KEY);
    if (raw !== null) {
      const v = Number(raw);
      if (Number.isFinite(v) && v > 0 && v <= 1) {
        state = { ...state, volume: v };
        emit();
      }
    }
  } catch {
    /* ไม่มี localStorage */
  }
}

export function setReelVolume(value: number) {
  const volume = Math.min(1, Math.max(0, value));
  state = { volume, muted: volume === 0 };
  if (volume > 0) {
    try {
      localStorage.setItem(KEY, String(volume));
    } catch {
      /* ไม่มี localStorage */
    }
  }
  emit();
}

export function setReelMuted(muted: boolean) {
  // เปิดเสียงตอนระดับเสียงเป็น 0 -> กลับไปค่าเริ่มต้น 25%
  const volume = !muted && state.volume === 0 ? DEFAULT_VOLUME : state.volume;
  state = { volume, muted };
  emit();
}

const subscribe = (cb: () => void) => {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
};

export function useReelAudio(): ReelAudio {
  useEffect(load, []);
  return useSyncExternalStore(subscribe, () => state, () => SERVER_STATE);
}
