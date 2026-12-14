"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  Calendar,
  Check,
  Clock,
  Copy,
  KeyRound,
  Music2,
  Plus,
  Sparkles,
  Users,
} from "lucide-react";
import type { SessionUser } from "@/lib/auth";
import type { DashboardClassItem, UpcomingItem } from "@/lib/queries";
import { BANNER_THEME_STYLES, formatRelativeTime, formatShortDate } from "@/lib/utils";
import { ClassBannerArtwork } from "./class-banner-artwork";
import { Avatar } from "./avatar";
import { CreateClassModal, JoinClassModal } from "./class-modals";
import { useMetronome } from "./metronome-context";

interface DashboardClientProps {
  user: SessionUser;
  classes: DashboardClassItem[];
  upcoming: UpcomingItem[];
  weeklyPracticeMinutes: number;
  recentLogs: {
    id: string;
    durationMinutes: number;
    bpm: number | null;
    notes: string;
    loggedAt: string;
  }[];
  discoverableClasses: {
    id: string;
    name: string;
    inviteCode: string;
    subject: string;
  }[];
}

export function DashboardClient({
  user,
  classes,
  upcoming,
  weeklyPracticeMinutes,
  recentLogs,
  discoverableClasses,
}: DashboardClientProps) {
  const { openMetronome } = useMetronome();
  const [createOpen, setCreateOpen] = useState(false);
  const [joinOpen, setJoinOpen] = useState(false);
  const [showArchived, setShowArchived] = useState(false);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  const activeClasses = classes.filter((c) => !c.archived);
  const archivedClasses = classes.filter((c) => c.archived);
  const displayedClasses = showArchived ? archivedClasses : activeClasses;

  const pendingReviewsTotal = activeClasses
    .filter((c) => c.userRole === "teacher")
    .reduce((sum, c) => sum + c.pendingReviewCount, 0);

  const openStudentTasks = upcoming.filter((u) => u.status === "assigned").length;

  const copyCode = async (e: React.MouseEvent, code: string) => {
    e.preventDefault();
    e.stopPropagation();
    try {
      await navigator.clipboard.writeText(code);
    } catch {
      // Clipboard may be unavailable in non-secure contexts
    }
    setCopiedCode(code);
    window.setTimeout(() => setCopiedCode(null), 1800);
  };

  return (
    <div className="space-y-8">
      {/* Editorial Conservatory Studio Header */}
      <section className="relative overflow-hidden rounded-3xl border border-[#E6DFD3] bg-white p-6 shadow-xs sm:p-8">
        <div
          className="pointer-events-none absolute right-0 top-0 h-full w-1/2 opacity-40"
          aria-hidden="true"
          style={{
            background:
              "radial-gradient(circle at 88% 22%, rgba(201,138,44,0.16), transparent 58%), radial-gradient(circle at 65% 85%, rgba(38,65,143,0.1), transparent 55%)",
          }}
        />
        <div className="relative flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl space-y-2">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#E6DFD3] bg-[#F5F0E6] px-3 py-1 text-xs font-semibold text-[#5B6272]">
              <span
                className="h-2 w-2 rounded-full"
                style={{
                  backgroundColor:
                    user.roleDefault === "teacher" ? "#26418F" : "#245347",
                }}
              />
              <span>
                {user.roleDefault === "teacher"
                  ? "Conservatory Faculty Studio"
                  : "Conservatory Student Bench"}
              </span>
              <span className="text-[#C98A2C]">•</span>
              <span>{user.instrument}</span>
            </div>

            <h1 className="font-serif text-3xl font-semibold tracking-tight text-[#1B1F2A] sm:text-4xl">
              Welcome back, {user.name}
            </h1>
            <p className="text-sm leading-relaxed text-[#5B6272] sm:text-base">
              {user.roleDefault === "teacher"
                ? "Guide repertoire phrasing, assign tempo benchmarks, and return measure-by-measure feedback across your studio."
                : "Track your repertoire assignments, lock into target tempi with the Web Audio metronome, and review your instructor's notes."}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => setJoinOpen(true)}
              className="inline-flex items-center gap-2 rounded-xl border border-[#DDD3C2] bg-[#FDFBF7] px-4 py-2.5 text-sm font-semibold text-[#1B1F2A] transition hover:border-[#245347] hover:text-[#245347]"
            >
              <KeyRound className="h-4 w-4 text-[#245347]" />
              Join Class
            </button>
            <button
              type="button"
              onClick={() => setCreateOpen(true)}
              className="inline-flex items-center gap-2 rounded-xl bg-[#26418F] px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-[#1B2E66]"
            >
              <Plus className="h-4 w-4" />
              Create Class
            </button>
          </div>
        </div>

        {/* Studio Metrics Ribbon */}
        <div className="relative mt-6 grid grid-cols-1 gap-3 border-t border-[#ECE6DA] pt-5 sm:grid-cols-3">
          <div className="flex items-center justify-between rounded-2xl bg-[#FAF6EE] px-4 py-3">
            <div>
              <p className="text-xs font-medium text-[#5B6272]">Active Studios</p>
              <p className="font-mono text-2xl font-semibold text-[#1B1F2A] tabular-nums">
                {activeClasses.length}
              </p>
            </div>
            <BookOpen className="h-5 w-5 text-[#26418F]" />
          </div>

          <div className="flex items-center justify-between rounded-2xl bg-[#FAF6EE] px-4 py-3">
            <div>
              <p className="text-xs font-medium text-[#5B6272]">
                Weekly Practice Logged
              </p>
              <p className="font-mono text-2xl font-semibold text-[#1B1F2A] tabular-nums">
                {weeklyPracticeMinutes}
                <span className="ml-1 text-xs font-normal text-[#5B6272]">min</span>
              </p>
            </div>
            <Clock className="h-5 w-5 text-[#C98A2C]" />
          </div>

          <div className="flex items-center justify-between rounded-2xl bg-[#FAF6EE] px-4 py-3">
            <div>
              <p className="text-xs font-medium text-[#5B6272]">
                {user.roleDefault === "teacher"
                  ? "Submissions to Grade"
                  : "Open Assignments"}
              </p>
              <p className="font-mono text-2xl font-semibold text-[#1B1F2A] tabular-nums">
                {user.roleDefault === "teacher"
                  ? pendingReviewsTotal
                  : openStudentTasks}
              </p>
            </div>
            <Sparkles className="h-5 w-5 text-[#245347]" />
          </div>
        </div>
      </section>

      {/* Main Two-Column Conservatory Layout */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Left: Studio Class Grid */}
        <section className="space-y-4 lg:col-span-8">
          <div className="flex items-center justify-between">
            <h2 className="font-serif text-2xl font-semibold text-[#1B1F2A]">
              {showArchived ? "Archived Studios" : "My Conservatory Classes"}
            </h2>
            {archivedClasses.length > 0 && (
              <button
                type="button"
                onClick={() => setShowArchived((s) => !s)}
                className="text-xs font-semibold text-[#26418F] hover:underline"
              >
                {showArchived
                  ? `Back to Active (${activeClasses.length})`
                  : `Archived (${archivedClasses.length})`}
              </button>
            )}
          </div>

          {displayedClasses.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#D8CEBC] bg-white p-10 text-center">
              <p className="font-serif text-xl text-[#1B1F2A]">
                {showArchived
                  ? "No archived classes."
                  : "Your conservatory roster is ready for its first studio."}
              </p>
              <p className="mt-1 text-sm text-[#5B6272]">
                Create a new music class or join an active ensemble with an invite code like{" "}
                <span className="font-mono font-semibold text-[#26418F]">BACH04</span>.
              </p>
              <div className="mt-5 flex justify-center gap-3">
                <button
                  type="button"
                  onClick={() => setJoinOpen(true)}
                  className="rounded-xl border border-[#E6DFD3] bg-[#FDFBF7] px-4 py-2 text-sm font-semibold text-[#1B1F2A]"
                >
                  Join with Code
                </button>
                <button
                  type="button"
                  onClick={() => setCreateOpen(true)}
                  className="rounded-xl bg-[#26418F] px-4 py-2 text-sm font-semibold text-white"
                >
                  Create Class
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              {displayedClasses.map((cls) => {
                const palette =
                  BANNER_THEME_STYLES[cls.bannerTheme] ??
                  BANNER_THEME_STYLES.indigo;

                return (
                  <article
                    key={cls.id}
                    className="group flex flex-col overflow-hidden rounded-2xl border border-[#E6DFD3] bg-white shadow-xs transition duration-200 hover:-translate-y-0.5 hover:border-[#CFC4B2] hover:shadow-md"
                  >
                    {/* Musical-Staff Banner */}
                    <Link
                      href={`/classes/${cls.id}`}
                      className="relative block h-36 p-5 text-white"
                    >
                      <ClassBannerArtwork theme={cls.bannerTheme} compact />
                      <div className="relative flex h-full flex-col justify-between">
                        <div className="flex items-start justify-between gap-2">
                          <span className="inline-flex items-center rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-semibold tracking-wide text-[#FDFBF7] backdrop-blur-xs">
                            {cls.subject}
                          </span>
                          <span className="rounded-full bg-black/20 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-white/90">
                            {cls.userRole}
                          </span>
                        </div>

                        <div>
                          <h3 className="line-clamp-2 font-serif text-xl font-semibold leading-snug text-white group-hover:underline">
                            {cls.name}
                          </h3>
                          <p className="mt-0.5 text-xs text-white/80">
                            {[cls.section, cls.room].filter(Boolean).join(" · ") ||
                              "Conservatory Studio"}
                          </p>
                        </div>
                      </div>
                    </Link>

                    {/* Card Body */}
                    <div className="flex flex-1 flex-col justify-between p-4">
                      <div className="space-y-3">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <Avatar
                              name={cls.ownerName}
                              color={cls.ownerColor}
                              size="sm"
                            />
                            <span className="truncate text-xs font-medium text-[#5B6272]">
                              {cls.ownerName}
                            </span>
                          </div>

                          <button
                            type="button"
                            onClick={(e) => copyCode(e, cls.inviteCode)}
                            title="Copy class invite code"
                            className="inline-flex items-center gap-1 rounded-lg border border-[#E6DFD3] bg-[#FAF6EE] px-2 py-1 font-mono text-[11px] font-semibold text-[#1B1F2A] transition hover:border-[#26418F]"
                          >
                            {copiedCode === cls.inviteCode ? (
                              <>
                                <Check className="h-3 w-3 text-[#245347]" />
                                <span className="text-[#245347]">Copied</span>
                              </>
                            ) : (
                              <>
                                <span>{cls.inviteCode}</span>
                                <Copy className="h-3 w-3 text-[#5B6272]" />
                              </>
                            )}
                          </button>
                        </div>

                        {/* Upcoming Repertoire / Assignment Snippet */}
                        {cls.nextAssignment ? (
                          <Link
                            href={`/classes/${cls.id}/assignments/${cls.nextAssignment.id}`}
                            className="block rounded-xl border border-[#EFE9DD] bg-[#FDFBF7] px-3 py-2.5 transition hover:border-[#C98A2C]"
                          >
                            <div className="flex items-center justify-between gap-2 text-[11px] text-[#5B6272]">
                              <span className="font-semibold uppercase tracking-wider text-[#C98A2C]">
                                Next Due {formatShortDate(cls.nextAssignment.dueDate)}
                              </span>
                              {cls.nextAssignment.targetBpm && (
                                <span className="font-mono font-semibold text-[#1B1F2A]">
                                  ♩={cls.nextAssignment.targetBpm}
                                </span>
                              )}
                            </div>
                            <p className="mt-0.5 line-clamp-1 text-xs font-semibold text-[#1B1F2A]">
                              {cls.nextAssignment.title}
                            </p>
                          </Link>
                        ) : (
                          <div className="rounded-xl border border-[#EFE9DD] bg-[#FDFBF7] px-3 py-2.5 text-xs text-[#5B6272]">
                            No upcoming assignments yet — open Classwork to assign repertoire.
                          </div>
                        )}
                      </div>

                      {/* Card Footer */}
                      <div className="mt-4 flex items-center justify-between border-t border-[#F0EAE0] pt-3 text-xs text-[#5B6272]">
                        <div className="flex items-center gap-3">
                          <span className="inline-flex items-center gap-1">
                            <Users className="h-3.5 w-3.5" />
                            {cls.studentCount} students
                          </span>
                          {cls.userRole === "teacher" &&
                            cls.pendingReviewCount > 0 && (
                              <span
                                className="rounded-full px-2 py-0.5 text-[11px] font-semibold"
                                style={{
                                  backgroundColor: palette.pillBg,
                                  color: palette.pillText,
                                }}
                              >
                                {cls.pendingReviewCount} to grade
                              </span>
                            )}
                        </div>

                        <Link
                          href={`/classes/${cls.id}`}
                          className="inline-flex items-center gap-1 font-semibold text-[#26418F] hover:underline"
                        >
                          Enter
                          <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          {/* Helpful Invitation Card when there are unjoined studios (e.g. Marcus -> BACH04) */}
          {discoverableClasses.length > 0 && (
            <div className="rounded-2xl border border-[#E6DFD3] bg-[#F5F0E6]/80 p-5">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#C98A2C]">
                    Open Conservatory Enrollment
                  </p>
                  <p className="mt-0.5 font-serif text-lg font-semibold text-[#1B1F2A]">
                    Have an invite code for another studio?
                  </p>
                  <p className="text-xs text-[#5B6272]">
                    Try joining{" "}
                    <span className="font-semibold text-[#1B1F2A]">
                      {discoverableClasses[0].name}
                    </span>{" "}
                    with code{" "}
                    <span className="rounded bg-white px-1.5 py-0.5 font-mono font-semibold text-[#26418F]">
                      {discoverableClasses[0].inviteCode}
                    </span>
                    .
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setJoinOpen(true)}
                  className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[#245347] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#1B3E35]"
                >
                  <KeyRound className="h-3.5 w-3.5" />
                  Join with Invite Code
                </button>
              </div>
            </div>
          )}
        </section>

        {/* Right: Upcoming Deadlines & Practice Bench Sidebar */}
        <aside className="space-y-5 lg:col-span-4">
          {/* Upcoming Deadlines */}
          <div className="rounded-2xl border border-[#E6DFD3] bg-white p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-lg font-semibold text-[#1B1F2A]">
                Upcoming Repertoire & Deadlines
              </h2>
              <Link
                href="/calendar"
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#26418F] hover:underline"
              >
                <Calendar className="h-3.5 w-3.5" />
                Calendar
              </Link>
            </div>

            {upcoming.length === 0 ? (
              <p className="mt-3 text-xs text-[#5B6272]">
                All caught up across your studios.
              </p>
            ) : (
              <ul className="mt-4 space-y-2.5">
                {upcoming.slice(0, 5).map((item) => {
                  const palette =
                    BANNER_THEME_STYLES[item.bannerTheme] ??
                    BANNER_THEME_STYLES.indigo;
                  return (
                    <li key={item.assignmentId}>
                      <Link
                        href={`/classes/${item.classId}/assignments/${item.assignmentId}`}
                        className="group block rounded-xl border border-[#EFE9DD] bg-[#FDFBF7] p-3 transition hover:border-[#26418F]"
                      >
                        <div className="flex items-center justify-between gap-2 text-[11px]">
                          <span
                            className="truncate font-semibold"
                            style={{ color: palette.bg }}
                          >
                            {item.className}
                          </span>
                          <span className="shrink-0 font-mono text-[#5B6272]">
                            {formatShortDate(item.dueDate)}
                          </span>
                        </div>
                        <p className="mt-1 text-sm font-semibold text-[#1B1F2A] group-hover:text-[#26418F]">
                          {item.title}
                        </p>
                        <div className="mt-1.5 flex items-center justify-between gap-2 text-[11px]">
                          {item.targetBpm ? (
                            <span className="font-mono text-[#5B6272]">
                              Target {item.targetBpm} BPM
                            </span>
                          ) : (
                            <span className="text-[#5B6272]">{item.topic}</span>
                          )}

                          {item.status === "graded" && item.grade !== null ? (
                            <span className="rounded-full bg-[#245347]/10 px-2 py-0.5 font-mono font-semibold text-[#245347]">
                              {item.grade}/{item.points}
                            </span>
                          ) : item.status === "needs_review" ? (
                            <span className="rounded-full bg-[#C98A2C]/15 px-2 py-0.5 font-semibold text-[#8A5B14]">
                              {item.turnedInCount} to grade
                            </span>
                          ) : item.status === "turned_in" ? (
                            <span className="rounded-full bg-[#26418F]/10 px-2 py-0.5 font-semibold text-[#26418F]">
                              Turned In
                            </span>
                          ) : (
                            <span className="rounded-full bg-[#EFE9DD] px-2 py-0.5 font-medium text-[#5B6272]">
                              Assigned
                            </span>
                          )}
                        </div>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          {/* Practice Bench & Metronome Card */}
          <div className="rounded-2xl border border-[#E6DFD3] bg-[#F5F0E6]/85 p-5">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-serif text-lg font-semibold text-[#1B1F2A]">
                  Practice Bench
                </h2>
                <p className="text-xs text-[#5B6272]">
                  {weeklyPracticeMinutes} minutes logged this week
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  openMetronome({
                    bpm: 88,
                    label: "Warmup Practice Session",
                  })
                }
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#1B1F2A] px-3 py-2 text-xs font-semibold text-white transition hover:bg-[#26418F]"
              >
                <Music2 className="h-3.5 w-3.5 text-[#DFAA50]" />
                Metronome
              </button>
            </div>

            <div className="mt-4 space-y-2">
              {recentLogs.length === 0 ? (
                <p className="text-xs text-[#5B6272]">
                  Open the Web Audio Metronome to time and log your first session.
                </p>
              ) : (
                recentLogs.slice(0, 4).map((log) => (
                  <div
                    key={log.id}
                    className="flex items-start justify-between gap-2 rounded-xl border border-[#E6DFD3] bg-white px-3 py-2.5"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-[#1B1F2A]">
                        {log.notes || "Studio Practice Session"}
                      </p>
                      <p className="text-[11px] text-[#5B6272]">
                        {formatRelativeTime(log.loggedAt)}
                        {log.bpm ? ` · ${log.bpm} BPM` : ""}
                      </p>
                    </div>
                    <span className="shrink-0 rounded-lg bg-[#FAF6EE] px-2 py-0.5 font-mono text-xs font-semibold text-[#245347] tabular-nums">
                      {log.durationMinutes}m
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </aside>
      </div>

      <CreateClassModal open={createOpen} onClose={() => setCreateOpen(false)} />
      <JoinClassModal
        open={joinOpen}
        onClose={() => setJoinOpen(false)}
        suggestedCodes={discoverableClasses}
      />
    </div>
  );
}
