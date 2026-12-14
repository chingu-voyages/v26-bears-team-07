"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BookOpen,
  Calendar,
  GraduationCap,
  KeyRound,
  Music2,
  Plus,
  UserCircle2,
  Users,
} from "lucide-react";
import type { SessionUser } from "@/lib/auth";
import { MaestroBear } from "./maestro-bear";
import { Avatar } from "./avatar";
import { useMetronome } from "./metronome-context";
import { CreateClassModal, JoinClassModal } from "./class-modals";
import { AuthModal } from "./auth-modal";

interface TopNavProps {
  user: SessionUser;
}

export function TopNav({ user }: TopNavProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { isOpen, isPlaying, bpm, setIsOpen } = useMetronome();

  const [switching, setSwitching] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [joinOpen, setJoinOpen] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);

  const isTeacherDemo = user.id === "usr_clara";
  const isStudentDemo = user.id === "usr_marcus";

  const switchPersona = async (persona: "teacher" | "student") => {
    setSwitching(true);
    try {
      const res = await fetch("/api/auth/switch-persona", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ persona }),
      });
      if (res.ok) {
        router.refresh();
      }
    } finally {
      setSwitching(false);
    }
  };

  return (
    <>
      <header className="sticky top-0 z-30 border-b border-[#E6DFD3] bg-[#FDFBF7]/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
          {/* Left: Maestro Bear Brand + Primary Nav */}
          <div className="flex items-center gap-5">
            <Link
              href="/"
              className="group flex items-center gap-2.5 focus-visible:rounded-xl"
            >
              <MaestroBear
                size={38}
                className="transition-transform duration-200 group-hover:scale-105"
              />
              <div className="leading-tight">
                <span className="block font-serif text-xl font-semibold tracking-tight text-[#1B1F2A]">
                  Bear Class
                </span>
                <span className="hidden text-[10px] font-semibold uppercase tracking-[0.18em] text-[#C98A2C] sm:block">
                  Music Atelier
                </span>
              </div>
            </Link>

            <nav
              aria-label="Primary Conservatory Navigation"
              className="hidden items-center gap-1 md:flex"
            >
              <Link
                href="/"
                className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-medium transition ${
                  pathname === "/" || pathname.startsWith("/classes")
                    ? "bg-[#26418F]/10 text-[#26418F]"
                    : "text-[#5B6272] hover:bg-[#F5F0E6] hover:text-[#1B1F2A]"
                }`}
              >
                <BookOpen className="h-4 w-4" />
                Classes
              </Link>
              <Link
                href="/calendar"
                className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-medium transition ${
                  pathname === "/calendar"
                    ? "bg-[#26418F]/10 text-[#26418F]"
                    : "text-[#5B6272] hover:bg-[#F5F0E6] hover:text-[#1B1F2A]"
                }`}
              >
                <Calendar className="h-4 w-4" />
                Calendar
              </Link>
              <button
                type="button"
                onClick={() => setIsOpen(!isOpen)}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-medium transition ${
                  isOpen || isPlaying
                    ? "bg-[#C98A2C]/15 text-[#8A5B14]"
                    : "text-[#5B6272] hover:bg-[#F5F0E6] hover:text-[#1B1F2A]"
                }`}
              >
                <Music2 className="h-4 w-4" />
                <span>Metronome</span>
                <span className="rounded-md bg-white/80 px-1.5 py-0.5 font-mono text-[11px] text-[#1B1F2A] tabular-nums">
                  {bpm}
                </span>
              </button>
            </nav>
          </div>

          {/* Right: 1-Click Teacher <-> Student Switcher + Quick Actions + Account */}
          <div className="flex items-center gap-2">
            {/* Desktop Role Switcher Pill */}
            <div
              role="group"
              aria-label="Switch Conservatory Role"
              className="hidden items-center rounded-full border border-[#E6DFD3] bg-[#F5F0E6] p-1 lg:flex"
            >
              <button
                type="button"
                disabled={switching}
                onClick={() => switchPersona("teacher")}
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold transition ${
                  isTeacherDemo
                    ? "bg-[#26418F] text-white shadow-xs"
                    : "text-[#5B6272] hover:text-[#1B1F2A]"
                }`}
              >
                <GraduationCap className="h-3.5 w-3.5" />
                Teacher: Prof. Clara Chen
              </button>
              <button
                type="button"
                disabled={switching}
                onClick={() => switchPersona("student")}
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold transition ${
                  isStudentDemo
                    ? "bg-[#245347] text-white shadow-xs"
                    : "text-[#5B6272] hover:text-[#1B1F2A]"
                }`}
              >
                <Users className="h-3.5 w-3.5" />
                Student: Marcus Rivera
              </button>
            </div>

            {/* Quick Join / Create Icon Buttons */}
            <button
              type="button"
              onClick={() => setJoinOpen(true)}
              title="Join Class with Invite Code"
              className="hidden items-center gap-1 rounded-xl border border-[#E6DFD3] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#1B1F2A] transition hover:border-[#245347] hover:text-[#245347] sm:inline-flex"
            >
              <KeyRound className="h-3.5 w-3.5" />
              <span>Join</span>
            </button>

            {user.roleDefault === "teacher" && (
              <button
                type="button"
                onClick={() => setCreateOpen(true)}
                title="Create Studio Class"
                className="hidden items-center gap-1 rounded-xl bg-[#26418F] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#1B2E66] sm:inline-flex"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Class</span>
              </button>
            )}

            {/* Account Trigger */}
            <button
              type="button"
              onClick={() => setAuthOpen(true)}
              aria-label="Open Account Settings and Sign In"
              className="flex items-center gap-2 rounded-full border border-[#E6DFD3] bg-white py-1 pl-1 pr-2.5 text-xs font-medium text-[#1B1F2A] transition hover:border-[#26418F]"
            >
              <Avatar name={user.name} color={user.avatarColor} size="sm" />
              <span className="hidden max-w-[110px] truncate xl:inline">
                {user.isDemo ? "Account" : user.name}
              </span>
              <UserCircle2 className="h-3.5 w-3.5 text-[#5B6272] xl:hidden" />
            </button>
          </div>
        </div>

        {/* Compact Mobile / Tablet Bar: Role Switcher + Calendar + Metronome */}
        <div className="flex items-center justify-between gap-2 border-t border-[#ECE6DA] bg-[#F8F4EC] px-4 py-1.5 lg:hidden">
          <div
            role="group"
            aria-label="Switch Role Mobile"
            className="flex items-center rounded-full border border-[#E6DFD3] bg-white p-0.5"
          >
            <button
              type="button"
              disabled={switching}
              onClick={() => switchPersona("teacher")}
              className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition ${
                isTeacherDemo
                  ? "bg-[#26418F] text-white"
                  : "text-[#5B6272]"
              }`}
            >
              Clara (Teacher)
            </button>
            <button
              type="button"
              disabled={switching}
              onClick={() => switchPersona("student")}
              className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition ${
                isStudentDemo
                  ? "bg-[#245347] text-white"
                  : "text-[#5B6272]"
              }`}
            >
              Marcus (Student)
            </button>
          </div>

          <div className="flex items-center gap-1.5 md:hidden">
            <Link
              href="/calendar"
              className={`rounded-lg px-2 py-1 text-xs font-medium ${
                pathname === "/calendar"
                  ? "bg-[#26418F]/10 text-[#26418F]"
                  : "text-[#5B6272]"
              }`}
            >
              Calendar
            </Link>
            <button
              type="button"
              onClick={() => setIsOpen(!isOpen)}
              className="rounded-lg bg-[#C98A2C]/15 px-2 py-1 font-mono text-[11px] font-semibold text-[#8A5B14]"
            >
              {bpm} BPM
            </button>
          </div>
        </div>
      </header>

      <CreateClassModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
      />
      <JoinClassModal open={joinOpen} onClose={() => setJoinOpen(false)} />
      <AuthModal
        open={authOpen}
        onClose={() => setAuthOpen(false)}
        currentUser={user}
      />
    </>
  );
}
