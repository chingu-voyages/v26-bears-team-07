"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { KeyRound, Plus, Sparkles, X } from "lucide-react";
import type { BannerTheme } from "@/db/schema";
import { BANNER_THEME_STYLES } from "@/lib/utils";

interface CreateClassModalProps {
  open: boolean;
  onClose: () => void;
}

export function CreateClassModal({ open, onClose }: CreateClassModalProps) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [section, setSection] = useState("");
  const [subject, setSubject] = useState("Classical Piano");
  const [room, setRoom] = useState("");
  const [description, setDescription] = useState("");
  const [bannerTheme, setBannerTheme] = useState<BannerTheme>("indigo");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/classes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          section,
          subject,
          room,
          description,
          bannerTheme,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not create class.");
        return;
      }
      setName("");
      setSection("");
      setRoom("");
      setDescription("");
      onClose();
      router.refresh();
    } catch {
      setError("Network error while creating class.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1B1F2A]/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-class-title"
    >
      <div className="w-full max-w-lg overflow-hidden rounded-2xl border border-[#E6DFD3] bg-[#FDFBF7] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#E6DFD3] bg-white px-6 py-4">
          <div>
            <h2
              id="create-class-title"
              className="font-serif text-xl font-semibold text-[#1B1F2A]"
            >
              Create Studio Class
            </h2>
            <p className="text-xs text-[#5B6272]">
              A unique 6-character conservatory invite code will be generated automatically.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-[#5B6272] hover:bg-[#F5F0E6] hover:text-[#1B1F2A]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-6">
          <div>
            <label
              htmlFor="class-name"
              className="mb-1 block text-xs font-semibold uppercase tracking-wider text-[#5B6272]"
            >
              Class Name *
            </label>
            <input
              id="class-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Chamber Strings Workshop"
              className="w-full rounded-xl border border-[#E6DFD3] bg-white px-3.5 py-2.5 text-sm text-[#1B1F2A] placeholder:text-[#9AA0AE]"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="class-subject"
                className="mb-1 block text-xs font-semibold uppercase tracking-wider text-[#5B6272]"
              >
                Subject / Instrument
              </label>
              <input
                id="class-subject"
                type="text"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="e.g. Strings"
                className="w-full rounded-xl border border-[#E6DFD3] bg-white px-3.5 py-2 text-sm text-[#1B1F2A]"
              />
            </div>

            <div>
              <label
                htmlFor="class-room"
                className="mb-1 block text-xs font-semibold uppercase tracking-wider text-[#5B6272]"
              >
                Room / Studio
              </label>
              <input
                id="class-room"
                type="text"
                value={room}
                onChange={(e) => setRoom(e.target.value)}
                placeholder="e.g. Recital Hall"
                className="w-full rounded-xl border border-[#E6DFD3] bg-white px-3.5 py-2 text-sm text-[#1B1F2A]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="class-section"
                className="mb-1 block text-xs font-semibold uppercase tracking-wider text-[#5B6272]"
              >
                Section / Term
              </label>
              <input
                id="class-section"
                type="text"
                value={section}
                onChange={(e) => setSection(e.target.value)}
                placeholder="e.g. Spring Ensemble"
                className="w-full rounded-xl border border-[#E6DFD3] bg-white px-3.5 py-2 text-sm text-[#1B1F2A]"
              />
            </div>

            <div>
              <span className="mb-1 block text-xs font-semibold uppercase tracking-wider text-[#5B6272]">
                Conservatory Banner Tone
              </span>
              <div className="flex items-center gap-2 pt-1">
                {(["indigo", "forest", "burgundy", "brass"] as const).map(
                  (tone) => (
                    <button
                      key={tone}
                      type="button"
                      onClick={() => setBannerTheme(tone)}
                      title={BANNER_THEME_STYLES[tone].label}
                      aria-label={BANNER_THEME_STYLES[tone].label}
                      className={`h-8 w-8 rounded-full border-2 transition ${
                        bannerTheme === tone
                          ? "scale-110 border-[#1B1F2A] ring-2 ring-[#C98A2C]/50"
                          : "border-white shadow-xs"
                      }`}
                      style={{ backgroundColor: BANNER_THEME_STYLES[tone].bg }}
                    />
                  )
                )}
              </div>
            </div>
          </div>

          <div>
            <label
              htmlFor="class-desc"
              className="mb-1 block text-xs font-semibold uppercase tracking-wider text-[#5B6272]"
            >
              Syllabus Focus (Optional)
            </label>
            <textarea
              id="class-desc"
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Repertoire goals, bowing technique, ensemble coaching schedule..."
              className="w-full rounded-xl border border-[#E6DFD3] bg-white px-3.5 py-2 text-sm text-[#1B1F2A] placeholder:text-[#9AA0AE]"
            />
          </div>

          {error && (
            <p className="rounded-lg bg-[#8C2D3B]/10 px-3 py-2 text-xs font-medium text-[#8C2D3B]">
              {error}
            </p>
          )}

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-[#E6DFD3] bg-white px-4 py-2 text-sm font-medium text-[#5B6272] hover:text-[#1B1F2A]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#26418F] px-5 py-2 text-sm font-semibold text-white transition hover:bg-[#1B2E66] disabled:opacity-60"
            >
              <Plus className="h-4 w-4" />
              {submitting ? "Creating..." : "Create Class"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

interface JoinClassModalProps {
  open: boolean;
  onClose: () => void;
  suggestedCodes?: { name: string; inviteCode: string }[];
}

export function JoinClassModal({
  open,
  onClose,
  suggestedCodes = [],
}: JoinClassModalProps) {
  const router = useRouter();
  const [inviteCode, setInviteCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (!open) return null;

  const handleJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/classes/join", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ inviteCode }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Invalid invite code.");
        return;
      }
      setInviteCode("");
      onClose();
      router.refresh();
    } catch {
      setError("Network error while joining class.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1B1F2A]/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="join-class-title"
    >
      <div className="w-full max-w-md overflow-hidden rounded-2xl border border-[#E6DFD3] bg-[#FDFBF7] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#E6DFD3] bg-white px-6 py-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#26418F]/10 text-[#26418F]">
              <KeyRound className="h-4 w-4" />
            </span>
            <div>
              <h2
                id="join-class-title"
                className="font-serif text-xl font-semibold text-[#1B1F2A]"
              >
                Join Studio Class
              </h2>
              <p className="text-xs text-[#5B6272]">
                Enter the 6-character code shared by your instructor.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-[#5B6272] hover:bg-[#F5F0E6] hover:text-[#1B1F2A]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleJoin} className="space-y-4 p-6">
          <div>
            <label
              htmlFor="invite-code-input"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#5B6272]"
            >
              Class Invite Code
            </label>
            <input
              id="invite-code-input"
              type="text"
              required
              value={inviteCode}
              onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
              placeholder="e.g. BACH04"
              maxLength={10}
              className="w-full rounded-xl border border-[#E6DFD3] bg-white px-4 py-3 text-center font-mono text-xl font-semibold tracking-[0.22em] text-[#1B1F2A] uppercase placeholder:tracking-normal placeholder:text-[#A4A9B5]"
            />
          </div>

          {suggestedCodes.length > 0 && (
            <div className="rounded-xl border border-[#E6DFD3] bg-[#F5F0E6]/80 p-3">
              <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-[#5B6272]">
                <Sparkles className="h-3.5 w-3.5 text-[#C98A2C]" />
                Open Conservatory Classes You Can Join:
              </p>
              <div className="flex flex-wrap gap-2">
                {suggestedCodes.map((c) => (
                  <button
                    key={c.inviteCode}
                    type="button"
                    onClick={() => setInviteCode(c.inviteCode)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#E6DFD3] bg-white px-2.5 py-1 text-xs transition hover:border-[#26418F]"
                  >
                    <span className="font-mono font-semibold text-[#26418F]">
                      {c.inviteCode}
                    </span>
                    <span className="text-[#5B6272]">{c.name}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {error && (
            <p className="rounded-lg bg-[#8C2D3B]/10 px-3 py-2 text-xs font-medium text-[#8C2D3B]">
              {error}
            </p>
          )}

          <div className="flex items-center justify-end gap-2.5 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-[#E6DFD3] bg-white px-4 py-2 text-sm font-medium text-[#5B6272] hover:text-[#1B1F2A]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-xl bg-[#245347] px-5 py-2 text-sm font-semibold text-white transition hover:bg-[#1B3E35] disabled:opacity-60"
            >
              {submitting ? "Enrolling..." : "Enroll in Class"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
