"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Check,
  Clock,
  Minus,
  Music2,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { useMetronome } from "./metronome-context";
import { getTempoMarking } from "@/lib/utils";

const BEATS_PER_BAR: Record<"2/4" | "3/4" | "4/4" | "6/8", number> = {
  "2/4": 2,
  "3/4": 3,
  "4/4": 4,
  "6/8": 6,
};

export function MetronomeDock() {
  const router = useRouter();
  const {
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
  } = useMetronome();

  const [muted, setMuted] = useState(false);
  const [currentBeat, setCurrentBeat] = useState<number>(-1);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [timerRunning, setTimerRunning] = useState(false);
  const [logNotes, setLogNotes] = useState("");
  const [logging, setLogging] = useState(false);
  const [logSuccess, setLogSuccess] = useState<string | null>(null);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const schedulerRef = useRef<number | null>(null);
  const nextNoteTimeRef = useRef<number>(0);
  const beatIndexRef = useRef<number>(0);
  const tapTimesRef = useRef<number[]>([]);

  const bpmRef = useRef(bpm);
  const sigRef = useRef(timeSignature);
  const mutedRef = useRef(muted);

  useEffect(() => {
    bpmRef.current = bpm;
  }, [bpm]);

  useEffect(() => {
    sigRef.current = timeSignature;
    beatIndexRef.current = 0;
  }, [timeSignature]);

  useEffect(() => {
    mutedRef.current = muted;
  }, [muted]);

  const scheduleClick = useCallback((time: number, beatIndex: number) => {
    const ctx = audioCtxRef.current;
    if (!ctx) return;

    const isAccent = beatIndex === 0;
    const isSecondaryAccent = sigRef.current === "6/8" && beatIndex === 3;

    if (!mutedRef.current) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = isAccent ? "triangle" : "sine";
      osc.frequency.setValueAtTime(
        isAccent ? 1050 : isSecondaryAccent ? 880 : 740,
        time
      );

      gain.gain.setValueAtTime(0.001, time);
      gain.gain.linearRampToValueAtTime(isAccent ? 0.36 : 0.2, time + 0.004);
      gain.gain.exponentialRampToValueAtTime(0.001, time + 0.048);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(time);
      osc.stop(time + 0.055);
    }

    const delayMs = Math.max(0, (time - ctx.currentTime) * 1000);
    window.setTimeout(() => {
      setCurrentBeat(beatIndex);
    }, delayMs);
  }, []);

  useEffect(() => {
    if (!isPlaying) {
      if (schedulerRef.current !== null) {
        window.clearInterval(schedulerRef.current);
        schedulerRef.current = null;
      }
      setCurrentBeat(-1);
      return;
    }

    if (typeof window === "undefined") return;

    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;

    if (!AudioCtx) {
      // Fallback visual-only timer if Web Audio unavailable
      beatIndexRef.current = 0;
      const ms = (60 / bpmRef.current) * 1000;
      schedulerRef.current = window.setInterval(() => {
        const total = BEATS_PER_BAR[sigRef.current];
        const beat = beatIndexRef.current % total;
        setCurrentBeat(beat);
        beatIndexRef.current = (beat + 1) % total;
      }, ms);
      return () => {
        if (schedulerRef.current !== null) {
          window.clearInterval(schedulerRef.current);
          schedulerRef.current = null;
        }
      };
    }

    if (!audioCtxRef.current) {
      audioCtxRef.current = new AudioCtx();
    }

    const ctx = audioCtxRef.current;
    if (ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }

    beatIndexRef.current = 0;
    nextNoteTimeRef.current = ctx.currentTime + 0.04;

    schedulerRef.current = window.setInterval(() => {
      const lookahead = 0.1;
      while (nextNoteTimeRef.current < ctx.currentTime + lookahead) {
        const total = BEATS_PER_BAR[sigRef.current];
        const beat = beatIndexRef.current % total;
        scheduleClick(nextNoteTimeRef.current, beat);
        const secondsPerBeat = 60.0 / bpmRef.current;
        nextNoteTimeRef.current += secondsPerBeat;
        beatIndexRef.current = (beat + 1) % total;
      }
    }, 25);

    return () => {
      if (schedulerRef.current !== null) {
        window.clearInterval(schedulerRef.current);
        schedulerRef.current = null;
      }
    };
  }, [isPlaying, scheduleClick]);

  // Practice session stopwatch
  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning]);

  const handleTapTempo = () => {
    const now = performance.now();
    const recent = tapTimesRef.current.filter((t) => now - t < 2500);
    recent.push(now);
    tapTimesRef.current = recent.slice(-5);

    if (recent.length >= 2) {
      let sum = 0;
      for (let i = 1; i < recent.length; i++) {
        sum += recent[i] - recent[i - 1];
      }
      const avgMs = sum / (recent.length - 1);
      if (avgMs > 200) {
        setBpm(Math.round(60000 / avgMs));
      }
    }
  };

  const togglePlay = () => {
    const next = !isPlaying;
    setIsPlaying(next);
    if (next && !timerRunning) {
      setTimerRunning(true);
    }
  };

  const handleLogPractice = async () => {
    const mins = Math.max(1, Math.round(elapsedSeconds / 60) || 15);
    setLogging(true);
    setLogSuccess(null);
    try {
      const res = await fetch("/api/practice-logs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          durationMinutes: mins,
          bpm,
          notes: logNotes.trim() || `${activeLabel} at ${bpm} BPM (${timeSignature})`,
          classId: activeClassId,
          assignmentId: activeAssignmentId,
        }),
      });
      if (res.ok) {
        setLogSuccess(`Logged ${mins} min at ${bpm} BPM`);
        setLogNotes("");
        setElapsedSeconds(0);
        setTimerRunning(false);
        router.refresh();
      }
    } finally {
      setLogging(false);
    }
  };

  const formattedTime = `${String(Math.floor(elapsedSeconds / 60)).padStart(
    2,
    "0"
  )}:${String(elapsedSeconds % 60).padStart(2, "0")}`;

  const totalBeats = BEATS_PER_BAR[timeSignature];

  if (!isOpen) {
    return (
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        aria-label="Open Practice Metronome"
        className="fixed bottom-5 right-5 z-40 flex items-center gap-2.5 rounded-full border border-[#E6DFD3] bg-[#1B1F2A] px-4 py-2.5 text-sm font-medium text-[#FDFBF7] shadow-lg transition hover:bg-[#26418F]"
      >
        <span
          className={`h-2.5 w-2.5 rounded-full ${
            isPlaying ? "animate-ping bg-[#C98A2C]" : "bg-[#C98A2C]"
          }`}
        />
        <Music2 className="h-4 w-4 text-[#DFAA50]" />
        <span className="font-mono text-xs tracking-wide tabular-nums">
          {bpm} BPM
        </span>
      </button>
    );
  }

  return (
    <aside
      aria-label="Conservatory Practice Metronome"
      className="fixed bottom-4 right-4 z-50 w-[calc(100vw-2rem)] max-w-[356px] overflow-hidden rounded-2xl border border-[#DDD3C2] bg-[#FDFBF7] shadow-2xl"
    >
      {/* Header */}
      <div className="flex items-center justify-between border-b border-[#E6DFD3] bg-[#1B1F2A] px-4 py-3 text-[#FDFBF7]">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span
              className={`h-2 w-2 rounded-full ${
                isPlaying ? "bg-[#DFAA50]" : "bg-[#6E778B]"
              }`}
            />
            <span className="text-xs font-semibold uppercase tracking-widest text-[#DFAA50]">
              Web Audio Metronome
            </span>
          </div>
          <p className="truncate font-serif text-sm italic text-[#F5F0E6]">
            {activeLabel}
          </p>
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setMuted((m) => !m)}
            title={muted ? "Unmute click" : "Mute click"}
            aria-label={muted ? "Unmute metronome" : "Mute metronome"}
            className="rounded-lg p-1.5 text-[#D8D2C5] transition hover:bg-white/10 hover:text-white"
          >
            {muted ? (
              <VolumeX className="h-4 w-4" />
            ) : (
              <Volume2 className="h-4 w-4" />
            )}
          </button>
          <button
            type="button"
            onClick={() => setIsOpen(false)}
            aria-label="Minimize Metronome"
            className="rounded-lg p-1.5 text-[#D8D2C5] transition hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="space-y-4 p-4">
        {/* Tempo Readout & Visual Beat Pulse */}
        <div className="rounded-xl border border-[#E6DFD3] bg-white p-3.5">
          <div className="flex items-end justify-between">
            <div>
              <span className="font-serif text-base italic text-[#5B6272]">
                {getTempoMarking(bpm)}
              </span>
              <div className="flex items-baseline gap-1.5">
                <span
                  data-testid="metronome-bpm-value"
                  className="font-mono text-4xl font-semibold tracking-tight text-[#1B1F2A] tabular-nums"
                >
                  {bpm}
                </span>
                <span className="font-mono text-xs font-medium uppercase text-[#5B6272]">
                  BPM
                </span>
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setBpm(bpm - 2)}
                aria-label="Decrease tempo"
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#E6DFD3] bg-[#FAF6EE] text-[#1B1F2A] transition hover:border-[#26418F]"
              >
                <Minus className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setBpm(bpm + 2)}
                aria-label="Increase tempo"
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#E6DFD3] bg-[#FAF6EE] text-[#1B1F2A] transition hover:border-[#26418F]"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <input
            type="range"
            min={40}
            max={220}
            value={bpm}
            onChange={(e) => setBpm(Number(e.target.value))}
            aria-label="Tempo BPM slider"
            className="metronome-slider mt-3 w-full"
          />

          {/* Beat Pulse Dots */}
          <div className="mt-3.5 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              {Array.from({ length: totalBeats }).map((_, idx) => {
                const active = isPlaying && currentBeat === idx;
                const accent = idx === 0;
                return (
                  <span
                    key={idx}
                    className="h-3.5 w-3.5 rounded-full border transition-transform duration-75"
                    style={{
                      transform: active ? "scale(1.3)" : "scale(1)",
                      backgroundColor: active
                        ? accent
                          ? "#C98A2C"
                          : "#26418F"
                        : "#F5F0E6",
                      borderColor: accent ? "#C98A2C" : "#D2C8B7",
                    }}
                  />
                );
              })}
            </div>

            {/* Time Signatures */}
            <div className="flex items-center gap-1 rounded-lg bg-[#F5F0E6] p-0.5">
              {(["2/4", "3/4", "4/4", "6/8"] as const).map((sig) => (
                <button
                  key={sig}
                  type="button"
                  onClick={() => setTimeSignature(sig)}
                  className={`rounded-md px-2 py-0.5 font-mono text-xs transition ${
                    timeSignature === sig
                      ? "bg-[#26418F] font-semibold text-white"
                      : "text-[#5B6272] hover:text-[#1B1F2A]"
                  }`}
                >
                  {sig}
                </button>
              ))}
            </div>
          </div>

          {/* Start/Stop & Tap Tempo */}
          <div className="mt-3.5 grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={togglePlay}
              data-testid="metronome-toggle-btn"
              className={`col-span-2 flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-white transition ${
                isPlaying
                  ? "bg-[#8C2D3B] hover:bg-[#72232F]"
                  : "bg-[#26418F] hover:bg-[#1B2E66]"
              }`}
            >
              {isPlaying ? (
                <>
                  <Pause className="h-4 w-4" />
                  Stop Beat
                </>
              ) : (
                <>
                  <Play className="h-4 w-4" />
                  Start Beat
                </>
              )}
            </button>
            <button
              type="button"
              onClick={handleTapTempo}
              className="rounded-xl border border-[#E6DFD3] bg-[#F5F0E6] px-2 py-2.5 text-xs font-semibold text-[#1B1F2A] transition hover:border-[#C98A2C] hover:bg-[#EFE6D7]"
            >
              Tap Tempo
            </button>
          </div>
        </div>

        {/* Practice Timer & Quick Log */}
        <div className="rounded-xl border border-[#E6DFD3] bg-[#F5F0E6]/75 p-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[#5B6272]">
              <Clock className="h-3.5 w-3.5 text-[#C98A2C]" />
              Practice Stopwatch
            </div>
            <div className="flex items-center gap-1.5">
              <span className="font-mono text-base font-semibold text-[#1B1F2A] tabular-nums">
                {formattedTime}
              </span>
              <button
                type="button"
                onClick={() => setTimerRunning((r) => !r)}
                className="rounded-md border border-[#E6DFD3] bg-white px-2 py-0.5 text-xs font-medium text-[#26418F] hover:bg-[#FDFBF7]"
              >
                {timerRunning ? "Pause" : "Run"}
              </button>
              <button
                type="button"
                onClick={() => {
                  setTimerRunning(false);
                  setElapsedSeconds(0);
                }}
                aria-label="Reset stopwatch"
                className="rounded-md p-1 text-[#5B6272] hover:bg-white hover:text-[#1B1F2A]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <div className="mt-2.5 flex gap-1.5">
            <input
              type="text"
              value={logNotes}
              onChange={(e) => setLogNotes(e.target.value)}
              placeholder="Optional note (e.g. Bars 12–18 legato)"
              className="w-full rounded-lg border border-[#E6DFD3] bg-white px-2.5 py-1.5 text-xs text-[#1B1F2A] placeholder:text-[#8E95A4]"
            />
            <button
              type="button"
              onClick={handleLogPractice}
              disabled={logging}
              className="shrink-0 rounded-lg bg-[#245347] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#1B3E35] disabled:opacity-60"
            >
              {logging ? "Saving..." : "Log"}
            </button>
          </div>

          {logSuccess && (
            <p className="mt-2 flex items-center gap-1.5 text-xs font-medium text-[#245347]">
              <Check className="h-3.5 w-3.5" />
              {logSuccess}
            </p>
          )}
        </div>
      </div>
    </aside>
  );
}
