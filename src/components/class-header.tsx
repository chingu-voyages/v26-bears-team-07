"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Archive,
  ArrowLeft,
  BookOpenCheck,
  Check,
  ClipboardList,
  Copy,
  Link2,
  MessageSquareText,
  Settings,
  Users,
  X,
} from "lucide-react";
import type { BannerTheme, UserRole } from "@/db/schema";
import { BANNER_THEME_STYLES } from "@/lib/utils";
import { ClassBannerArtwork } from "./class-banner-artwork";

interface ClassHeaderProps {
  classData: {
    id: string;
    name: string;
    section: string;
    subject: string;
    room: string;
    description: string;
    inviteCode: string;
    bannerTheme: BannerTheme;
    archived: boolean;
    ownerName: string;
    userRole: UserRole | null;
    studentCount: number;
    teacherCount: number;
  };
}

export function ClassHeader({ classData }: ClassHeaderProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);

  // Settings form state
  const [name, setName] = useState(classData.name);
  const [section, setSection] = useState(classData.section);
  const [room, setRoom] = useState(classData.room);
  const [bannerTheme, setBannerTheme] = useState<BannerTheme>(
    classData.bannerTheme
  );
  const [saving, setSaving] = useState(false);

  const isTeacher = classData.userRole === "teacher";

  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(classData.inviteCode);
    } catch {}
    setCopiedCode(true);
    window.setTimeout(() => setCopiedCode(false), 1800);
  };

  const copyInviteLink = async () => {
    const url =
      typeof window !== "undefined"
        ? `${window.location.origin}/join/${classData.inviteCode}`
        : `/join/${classData.inviteCode}`;
    try {
      await navigator.clipboard.writeText(url);
    } catch {}
    setCopiedLink(true);
    window.setTimeout(() => setCopiedLink(false), 1800);
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch(`/api/classes/${classData.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, section, room, bannerTheme }),
      });
      if (res.ok) {
        setSettingsOpen(false);
        router.refresh();
      }
    } finally {
      setSaving(false);
    }
  };

  const handleToggleArchive = async () => {
    setSaving(true);
    try {
      const res = await fetch(`/api/classes/${classData.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ archived: !classData.archived }),
      });
      if (res.ok) {
        setSettingsOpen(false);
        router.refresh();
      }
    } finally {
      setSaving(false);
    }
  };

  const base = `/classes/${classData.id}`;
  const tabs = [
    {
      label: "Stream",
      href: base,
      icon: MessageSquareText,
      active: pathname === base,
    },
    {
      label: "Classwork",
      href: `${base}/classwork`,
      icon: ClipboardList,
      active:
        pathname.startsWith(`${base}/classwork`) ||
        pathname.startsWith(`${base}/assignments`),
    },
    {
      label: "Grades & Review",
      href: `${base}/grades`,
      icon: BookOpenCheck,
      active: pathname.startsWith(`${base}/grades`),
    },
    {
      label: "People",
      href: `${base}/people`,
      icon: Users,
      active: pathname.startsWith(`${base}/people`),
    },
  ];

  return (
    <div className="mb-7 space-y-4">
      <div className="flex items-center justify-between">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#5B6272] transition hover:text-[#26418F]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          All Studio Classes
        </Link>

        {isTeacher && (
          <button
            type="button"
            onClick={() => setSettingsOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#E6DFD3] bg-white px-3 py-1.5 text-xs font-semibold text-[#5B6272] transition hover:border-[#26418F] hover:text-[#26418F]"
          >
            <Settings className="h-3.5 w-3.5" />
            Studio Settings
          </button>
        )}
      </div>

      {/* Hero Class Banner */}
      <div className="relative overflow-hidden rounded-3xl border border-[#E6DFD3] text-white shadow-sm">
        <ClassBannerArtwork theme={classData.bannerTheme} />
        <div className="relative flex flex-col justify-between gap-5 p-6 sm:flex-row sm:items-end sm:p-8">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="rounded-full bg-white/15 px-3 py-0.5 font-semibold backdrop-blur-xs">
                {classData.subject}
              </span>
              {classData.section && (
                <span className="text-white/85">{classData.section}</span>
              )}
              {classData.room && (
                <>
                  <span className="text-white/50">•</span>
                  <span className="text-white/85">{classData.room}</span>
                </>
              )}
              {classData.archived && (
                <span className="rounded-full bg-[#C98A2C] px-2.5 py-0.5 font-semibold text-[#1B1F2A]">
                  Archived
                </span>
              )}
            </div>
            <h1 className="font-serif text-3xl font-semibold tracking-tight sm:text-4xl">
              {classData.name}
            </h1>
            {classData.description && (
              <p className="max-w-2xl text-sm text-white/85">
                {classData.description}
              </p>
            )}
          </div>

          {/* Copyable Invite Code Badge */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={copyCode}
              className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-black/20 px-3.5 py-2 text-xs backdrop-blur-xs transition hover:bg-black/30"
            >
              <span className="text-white/75">Class Code</span>
              <span className="font-mono text-sm font-semibold tracking-wider text-white">
                {classData.inviteCode}
              </span>
              {copiedCode ? (
                <Check className="h-3.5 w-3.5 text-[#9EE8C8]" />
              ) : (
                <Copy className="h-3.5 w-3.5 text-white/80" />
              )}
            </button>
            <button
              type="button"
              onClick={copyInviteLink}
              title="Copy direct join URL"
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/25 bg-white/15 px-3 py-2 text-xs font-semibold text-white backdrop-blur-xs transition hover:bg-white/25"
            >
              {copiedLink ? (
                <>
                  <Check className="h-3.5 w-3.5 text-[#9EE8C8]" />
                  Link Copied
                </>
              ) : (
                <>
                  <Link2 className="h-3.5 w-3.5" />
                  Share Link
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* 4-Tab Bar */}
      <nav
        aria-label="Class Studio Sections"
        className="flex items-center gap-1 overflow-x-auto border-b border-[#E6DFD3] pb-px"
      >
        {tabs.map((tab) => {
          const Icon = tab.icon;
          return (
            <Link
              key={tab.href}
              href={tab.href}
              className={`inline-flex shrink-0 items-center gap-2 border-b-2 px-4 py-3 text-sm font-semibold transition ${
                tab.active
                  ? "border-[#26418F] text-[#26418F]"
                  : "border-transparent text-[#5B6272] hover:border-[#D7CEBE] hover:text-[#1B1F2A]"
              }`}
            >
              <Icon className="h-4 w-4" />
              {tab.label}
            </Link>
          );
        })}
      </nav>

      {/* Studio Settings Modal */}
      {settingsOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1B1F2A]/50 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md overflow-hidden rounded-2xl border border-[#E6DFD3] bg-[#FDFBF7] shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#E6DFD3] bg-white px-5 py-4">
              <h2 className="font-serif text-xl font-semibold text-[#1B1F2A]">
                Studio Settings
              </h2>
              <button
                type="button"
                onClick={() => setSettingsOpen(false)}
                className="rounded-lg p-1 text-[#5B6272] hover:bg-[#F5F0E6]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSaveSettings} className="space-y-4 p-5">
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-[#5B6272]">
                  Class Title
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full rounded-xl border border-[#E6DFD3] bg-white px-3 py-2 text-sm text-[#1B1F2A]"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-[#5B6272]">
                    Section
                  </label>
                  <input
                    type="text"
                    value={section}
                    onChange={(e) => setSection(e.target.value)}
                    className="w-full rounded-xl border border-[#E6DFD3] bg-white px-3 py-2 text-sm text-[#1B1F2A]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-[#5B6272]">
                    Room
                  </label>
                  <input
                    type="text"
                    value={room}
                    onChange={(e) => setRoom(e.target.value)}
                    className="w-full rounded-xl border border-[#E6DFD3] bg-white px-3 py-2 text-sm text-[#1B1F2A]"
                  />
                </div>
              </div>
              <div>
                <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#5B6272]">
                  Banner Theme
                </span>
                <div className="flex gap-2">
                  {(["indigo", "forest", "burgundy", "brass"] as const).map(
                    (tone) => (
                      <button
                        key={tone}
                        type="button"
                        onClick={() => setBannerTheme(tone)}
                        className={`h-8 w-8 rounded-full border-2 ${
                          bannerTheme === tone
                            ? "scale-110 border-[#1B1F2A]"
                            : "border-white"
                        }`}
                        style={{ backgroundColor: BANNER_THEME_STYLES[tone].bg }}
                      />
                    )
                  )}
                </div>
              </div>
              <div className="flex items-center justify-between border-t border-[#E6DFD3] pt-4">
                <button
                  type="button"
                  onClick={handleToggleArchive}
                  disabled={saving}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#E6DFD3] bg-white px-3 py-2 text-xs font-semibold text-[#8C2D3B] hover:bg-[#8C2D3B]/5"
                >
                  <Archive className="h-3.5 w-3.5" />
                  {classData.archived ? "Restore Class" : "Archive Class"}
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-[#26418F] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1B2E66]"
                >
                  {saving ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
