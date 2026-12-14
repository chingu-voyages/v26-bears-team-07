"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Copy, Mail, Music, UserPlus, X } from "lucide-react";
import type { UserRole } from "@/db/schema";
import { formatShortDate } from "@/lib/utils";
import { Avatar } from "./avatar";

interface RosterPerson {
  enrollmentId: string;
  role: UserRole;
  joinedAt: string;
  userId: string;
  name: string;
  email: string;
  instrument: string;
  avatarColor: string;
}

interface PeopleClientProps {
  classId: string;
  inviteCode: string;
  userRole: UserRole | null;
  teachers: RosterPerson[];
  students: RosterPerson[];
}

export function PeopleClient({
  classId,
  inviteCode,
  userRole,
  teachers,
  students,
}: PeopleClientProps) {
  const router = useRouter();
  const isTeacher = userRole === "teacher";

  const [copied, setCopied] = useState(false);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [instrument, setInstrument] = useState("Piano");
  const [role, setRole] = useState<"student" | "teacher">("student");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(inviteCode);
    } catch {}
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch(`/api/classes/${classId}/people`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, name, instrument, role }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not enroll member.");
        return;
      }
      setEmail("");
      setName("");
      setInviteOpen(false);
      router.refresh();
    } catch {
      setError("Network error while enrolling member.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-8">
      {/* Invite Code & Quick Action Strip */}
      <div className="flex flex-col gap-4 rounded-2xl border border-[#E6DFD3] bg-[#F5F0E6]/80 p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#5B6272]">
            Class Enrollment Code
          </p>
          <div className="mt-1 flex items-center gap-3">
            <span className="font-mono text-2xl font-semibold tracking-[0.2em] text-[#26418F]">
              {inviteCode}
            </span>
            <button
              type="button"
              onClick={copyCode}
              className="inline-flex items-center gap-1 rounded-lg border border-[#E6DFD3] bg-white px-2.5 py-1 text-xs font-semibold text-[#1B1F2A] hover:border-[#26418F]"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-[#245347]" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  Copy
                </>
              )}
            </button>
          </div>
        </div>

        {isTeacher && (
          <button
            type="button"
            onClick={() => setInviteOpen(true)}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#26418F] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#1B2E66]"
          >
            <UserPlus className="h-4 w-4" />
            Invite Member
          </button>
        )}
      </div>

      {/* Faculty / Teachers */}
      <section className="overflow-hidden rounded-2xl border border-[#E6DFD3] bg-white shadow-xs">
        <div className="flex items-center justify-between border-b border-[#E6DFD3] px-6 py-4">
          <h2 className="font-serif text-2xl font-semibold text-[#1B1F2A]">
            Instructors
          </h2>
          <span className="font-mono text-xs text-[#5B6272]">
            {teachers.length} faculty
          </span>
        </div>
        <ul className="divide-y divide-[#F0EAE0]">
          {teachers.map((t) => (
            <li
              key={t.enrollmentId}
              className="flex items-center justify-between gap-4 px-6 py-4"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <Avatar name={t.name} color={t.avatarColor} size="md" />
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-[#1B1F2A]">
                    {t.name}
                  </p>
                  <p className="flex items-center gap-1.5 truncate text-xs text-[#5B6272]">
                    <Music className="h-3 w-3 text-[#C98A2C]" />
                    {t.instrument}
                  </p>
                </div>
              </div>
              <span className="hidden items-center gap-1.5 text-xs text-[#5B6272] sm:inline-flex">
                <Mail className="h-3.5 w-3.5" />
                {t.email}
              </span>
            </li>
          ))}
        </ul>
      </section>

      {/* Students */}
      <section className="overflow-hidden rounded-2xl border border-[#E6DFD3] bg-white shadow-xs">
        <div className="flex items-center justify-between border-b border-[#E6DFD3] px-6 py-4">
          <h2 className="font-serif text-2xl font-semibold text-[#1B1F2A]">
            Students
          </h2>
          <span className="font-mono text-xs text-[#5B6272]">
            {students.length} enrolled
          </span>
        </div>
        {students.length === 0 ? (
          <p className="p-8 text-center text-sm text-[#5B6272]">
            No students enrolled yet. Share code{" "}
            <span className="font-mono font-semibold text-[#26418F]">
              {inviteCode}
            </span>{" "}
            or invite students directly.
          </p>
        ) : (
          <ul className="divide-y divide-[#F0EAE0]">
            {students.map((s) => (
              <li
                key={s.enrollmentId}
                className="flex items-center justify-between gap-4 px-6 py-4"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <Avatar name={s.name} color={s.avatarColor} size="md" />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-[#1B1F2A]">
                      {s.name}
                    </p>
                    <p className="truncate text-xs text-[#5B6272]">
                      {s.instrument} · {s.email}
                    </p>
                  </div>
                </div>
                <span className="shrink-0 font-mono text-xs text-[#5B6272]">
                  Joined {formatShortDate(s.joinedAt)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Invite Member Modal */}
      {inviteOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1B1F2A]/50 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md overflow-hidden rounded-2xl border border-[#E6DFD3] bg-[#FDFBF7] shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#E6DFD3] bg-white px-6 py-4">
              <h3 className="font-serif text-xl font-semibold text-[#1B1F2A]">
                Enroll Studio Member
              </h3>
              <button
                type="button"
                onClick={() => setInviteOpen(false)}
                className="rounded-lg p-1 text-[#5B6272] hover:bg-[#F5F0E6]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleInvite} className="space-y-4 p-6">
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-[#5B6272]">
                  Email Address *
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="student@conservatory.edu"
                  className="w-full rounded-xl border border-[#E6DFD3] bg-white px-3.5 py-2 text-sm text-[#1B1F2A]"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-[#5B6272]">
                  Full Name (if new)
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Clara Schumann"
                  className="w-full rounded-xl border border-[#E6DFD3] bg-white px-3.5 py-2 text-sm text-[#1B1F2A]"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-[#5B6272]">
                    Role
                  </label>
                  <select
                    value={role}
                    onChange={(e) =>
                      setRole(e.target.value as "student" | "teacher")
                    }
                    className="w-full rounded-xl border border-[#E6DFD3] bg-white px-3 py-2 text-sm text-[#1B1F2A]"
                  >
                    <option value="student">Student</option>
                    <option value="teacher">Co-Teacher</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-[#5B6272]">
                    Instrument
                  </label>
                  <input
                    type="text"
                    value={instrument}
                    onChange={(e) => setInstrument(e.target.value)}
                    className="w-full rounded-xl border border-[#E6DFD3] bg-white px-3 py-2 text-sm text-[#1B1F2A]"
                  />
                </div>
              </div>
              {error && (
                <p className="rounded-lg bg-[#8C2D3B]/10 px-3 py-2 text-xs text-[#8C2D3B]">
                  {error}
                </p>
              )}
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setInviteOpen(false)}
                  className="rounded-xl border border-[#E6DFD3] bg-white px-4 py-2 text-sm text-[#5B6272]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-xl bg-[#26418F] px-5 py-2 text-sm font-semibold text-white hover:bg-[#1B2E66]"
                >
                  {submitting ? "Enrolling..." : "Add to Class"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
