import { create } from 'zustand';
import { A429Frame } from '../schemas';
import { buildDemoA429Frame } from '../data/demoData';

export interface TrackPoint {
  lat: number;
  lon: number;
}

const IS_DEMO_ONLY = import.meta.env.VITE_DEMO_ONLY === '1';

interface TelemetryState {
  a429: A429Frame | null;
  track: TrackPoint[];
  pushFrame: (frame: A429Frame) => void;
  setFrame: (frame: A429Frame | null) => void;
  resetTrack: () => void;
}

export const useTelemetryStore = create<TelemetryState>((set) => ({
  a429: IS_DEMO_ONLY ? buildDemoA429Frame('cruise', 0, false) : null,
  track: [],
  pushFrame: (frame) =>
    set((s) => ({
      a429: frame,
      track: [
        ...s.track.slice(-119),
        { lat: frame.flight.latitude, lon: frame.flight.longitude },
      ],
    })),
  setFrame: (frame) => set({ a429: frame }),
  resetTrack: () => set({ track: [] }),
}));
