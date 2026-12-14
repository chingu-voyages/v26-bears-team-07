"use client";

import React, { createContext, useCallback, useContext, useState } from "react";

export interface MetronomePreset {
  bpm?: number;
  label?: string;
  classId?: string | null;
  assignmentId?: string | null;
  autoStart?: boolean;
}

interface MetronomeContextValue {
  isOpen: boolean;
  bpm: number;
  timeSignature: "2/4" | "3/4" | "4/4" | "6/8";
  activeLabel: string;
  activeClassId: string | null;
  activeAssignmentId: string | null;
  isPlaying: boolean;
  setIsOpen: (open: boolean) => void;
  setBpm: (bpm: number) => void;
  setTimeSignature: (sig: "2/4" | "3/4" | "4/4" | "6/8") => void;
  setIsPlaying: (playing: boolean) => void;
  openMetronome: (preset?: MetronomePreset) => void;
}

const MetronomeContext = createContext<MetronomeContextValue | null>(null);

export function MetronomeProvider({ children }: { children: React.ReactNode }) {
  const [isOpen, setIsOpen] = useState(false);
  const [bpm, setBpmState] = useState(88);
  const [timeSignature, setTimeSignature] = useState<
    "2/4" | "3/4" | "4/4" | "6/8"
  >("4/4");
  const [activeLabel, setActiveLabel] = useState("Studio Metronome");
  const [activeClassId, setActiveClassId] = useState<string | null>(null);
  const [activeAssignmentId, setActiveAssignmentId] = useState<string | null>(
    null
  );
  const [isPlaying, setIsPlaying] = useState(false);

  const setBpm = useCallback((next: number) => {
    const clamped = Math.max(40, Math.min(220, Math.round(next)));
    setBpmState(clamped);
  }, []);

  const openMetronome = useCallback(
    (preset?: MetronomePreset) => {
      if (preset?.bpm) {
        setBpm(preset.bpm);
      }
      if (preset?.label) {
        setActiveLabel(preset.label);
      }
      if (preset?.classId !== undefined) {
        setActiveClassId(preset.classId);
      }
      if (preset?.assignmentId !== undefined) {
        setActiveAssignmentId(preset.assignmentId);
      }
      setIsOpen(true);
      if (preset?.autoStart) {
        setIsPlaying(true);
      }
    },
    [setBpm]
  );

  return (
    <MetronomeContext.Provider
      value={{
        isOpen,
        bpm,
        timeSignature,
        activeLabel,
        activeClassId,
        activeAssignmentId,
        isPlaying,
        setIsOpen,
        setBpm,
        setTimeSignature,
        setIsPlaying,
        openMetronome,
      }}
    >
      {children}
    </MetronomeContext.Provider>
  );
}

export function useMetronome() {
  const ctx = useContext(MetronomeContext);
  if (!ctx) {
    throw new Error("useMetronome must be used inside MetronomeProvider");
  }
  return ctx;
}
