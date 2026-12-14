"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  MessageCircle,
  Music2,
  Pin,
  Send,
  Trash2,
} from "lucide-react";
import type { SessionUser } from "@/lib/auth";
import type { AssignmentType, UserRole } from "@/db/schema";
import { formatRelativeTime, formatShortDate } from "@/lib/utils";
import { Avatar } from "./avatar";
import { useMetronome } from "./metronome-context";

interface AnnouncementItem {
  id: string;
  body: string;
  pinned: boolean;
  createdAt: string;
  authorId: string;
  authorName: string;
  authorColor: string;
  authorRole: UserRole;
  comments: {
    id: string;
    body: string;
    createdAt: string;
    authorId: string;
    authorName: string;
    authorColor: string;
  }[];
}

interface StreamClientProps {
  classId: string;
  inviteCode: string;
  user: SessionUser;
  userRole: UserRole | null;
  announcements: AnnouncementItem[];
  upcomingAssignments: {
    id: string;
    title: string;
    topic: string;
    type: AssignmentType;
    points: number;
    dueDate: string | null;
    targetBpm: number | null;
    pieceTitle: string | null;
  }[];
}

export function StreamClient({
  classId,
  inviteCode,
  user,
  userRole,
  announcements,
  upcomingAssignments,
}: StreamClientProps) {
  const router = useRouter();
  const { openMetronome } = useMetronome();
  const isTeacher = userRole === "teacher";

  const [announcementBody, setAnnouncementBody] = useState("");
  const [pinned, setPinned] = useState(false);
  const [posting, setPosting] = useState(false);
  const [commentDrafts, setCommentDrafts] = useState<Record<string, string>>({});
  const [commentSubmitting, setCommentSubmitting] = useState<string | null>(null);

  const handleCreateAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!announcementBody.trim()) return;
    setPosting(true);
    try {
      const res = await fetch(`/api/classes/${classId}/announcements`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ body: announcementBody, pinned }),
      });
      if (res.ok) {
        setAnnouncementBody("");
        setPinned(false);
        router.refresh();
      }
    } finally {
      setPosting(false);
    }
  };

  const handleAddComment = async (e: React.FormEvent, announcementId: string) => {
    e.preventDefault();
    const body = (commentDrafts[announcementId] || "").trim();
    if (!body) return;
    setCommentSubmitting(announcementId);
    try {
      const res = await fetch(
        `/api/classes/${classId}/announcements/${announcementId}/comments`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ body }),
        }
      );
      if (res.ok) {
        setCommentDrafts((prev) => ({ ...prev, [announcementId]: "" }));
        router.refresh();
      }
    } finally {
      setCommentSubmitting(null);
    }
  };

  const handleTogglePin = async (ann: AnnouncementItem) => {
    await fetch(`/api/classes/${classId}/announcements/${ann.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ pinned: !ann.pinned }),
    });
    router.refresh();
  };

  const handleDeleteAnnouncement = async (announcementId: string) => {
    await fetch(`/api/classes/${classId}/announcements/${announcementId}`, {
      method: "DELETE",
    });
    router.refresh();
  };

  return (
    <div className="grid grid-cols-1 gap-7 lg:grid-cols-12">
      {/* Left Sidebar: Upcoming Assignments & Invite Card */}
      <aside className="space-y-4 lg:col-span-4">
        <div className="rounded-2xl border border-[#E6DFD3] bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <h2 className="font-serif text-lg font-semibold text-[#1B1F2A]">
              Upcoming Classwork
            </h2>
            <Link
              href={`/classes/${classId}/classwork`}
              className="text-xs font-semibold text-[#26418F] hover:underline"
            >
              View all
            </Link>
          </div>

          {upcomingAssignments.length === 0 ? (
            <p className="mt-3 text-xs text-[#5B6272]">
              No assignments scheduled yet.
            </p>
          ) : (
            <ul className="mt-3.5 space-y-2.5">
              {upcomingAssignments.map((asg) => (
                <li
                  key={asg.id}
                  className="rounded-xl border border-[#EFE9DD] bg-[#FDFBF7] p-3"
                >
                  <Link
                    href={`/classes/${classId}/assignments/${asg.id}`}
                    className="block text-sm font-semibold text-[#1B1F2A] hover:text-[#26418F]"
                  >
                    {asg.title}
                  </Link>
                  <div className="mt-1.5 flex items-center justify-between gap-2 text-xs text-[#5B6272]">
                    <span>Due {formatShortDate(asg.dueDate)}</span>
                    {asg.targetBpm && (
                      <button
                        type="button"
                        onClick={() =>
                          openMetronome({
                            bpm: asg.targetBpm!,
                            label: asg.pieceTitle || asg.title,
                            classId,
                            assignmentId: asg.id,
                          })
                        }
                        className="inline-flex items-center gap-1 rounded-md bg-[#C98A2C]/15 px-2 py-0.5 font-mono text-[11px] font-semibold text-[#8A5B14] hover:bg-[#C98A2C]/25"
                      >
                        <Music2 className="h-3 w-3" />
                        {asg.targetBpm} BPM
                      </button>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="rounded-2xl border border-[#E6DFD3] bg-[#F5F0E6]/75 p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#5B6272]">
            Studio Invite Code
          </p>
          <p className="mt-1 font-mono text-2xl font-semibold tracking-[0.2em] text-[#26418F]">
            {inviteCode}
          </p>
          <p className="mt-1 text-xs text-[#5B6272]">
            Share this code or visit <span className="font-mono">/join/{inviteCode}</span> to enroll students.
          </p>
        </div>
      </aside>

      {/* Main Stream Feed */}
      <section className="space-y-5 lg:col-span-8">
        {/* Announcement Composer */}
        <form
          onSubmit={handleCreateAnnouncement}
          className="rounded-2xl border border-[#E6DFD3] bg-white p-5 shadow-xs"
        >
          <div className="flex items-start gap-3">
            <Avatar name={user.name} color={user.avatarColor} size="md" />
            <div className="flex-1 space-y-3">
              <textarea
                rows={3}
                value={announcementBody}
                onChange={(e) => setAnnouncementBody(e.target.value)}
                placeholder="Announce recital times, practice tips, or fingering guidance to your studio..."
                aria-label="Share an announcement with the class"
                className="w-full resize-none rounded-xl border border-[#E6DFD3] bg-[#FDFBF7] px-3.5 py-2.5 text-sm text-[#1B1F2A] placeholder:text-[#8E95A4] focus:bg-white"
              />
              <div className="flex flex-wrap items-center justify-between gap-2">
                {isTeacher ? (
                  <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-[#5B6272]">
                    <input
                      type="checkbox"
                      checked={pinned}
                      onChange={(e) => setPinned(e.target.checked)}
                      className="rounded border-[#D4C9B8]"
                    />
                    Pin to top of stream
                  </label>
                ) : (
                  <span className="text-xs text-[#5B6272]">
                    Posting as {user.name}
                  </span>
                )}

                <button
                  type="submit"
                  disabled={posting || !announcementBody.trim()}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#26418F] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#1B2E66] disabled:opacity-50"
                >
                  <Send className="h-3.5 w-3.5" />
                  {posting ? "Posting..." : "Post Announcement"}
                </button>
              </div>
            </div>
          </div>
        </form>

        {/* Announcements List */}
        {announcements.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#D8CEBC] bg-white p-8 text-center text-sm text-[#5B6272]">
            No studio announcements yet. Share the first note above!
          </div>
        ) : (
          <div className="space-y-4">
            {announcements.map((ann) => (
              <article
                key={ann.id}
                className="overflow-hidden rounded-2xl border border-[#E6DFD3] bg-white shadow-xs"
              >
                <div className="p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <Avatar
                        name={ann.authorName}
                        color={ann.authorColor}
                        size="md"
                      />
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-semibold text-[#1B1F2A]">
                            {ann.authorName}
                          </span>
                          {ann.pinned && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-[#C98A2C]/15 px-2 py-0.5 text-[11px] font-semibold text-[#8A5B14]">
                              <Pin className="h-3 w-3" />
                              Pinned
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-[#5B6272]">
                          {formatRelativeTime(ann.createdAt)}
                        </p>
                      </div>
                    </div>

                    {(isTeacher || ann.authorId === user.id) && (
                      <div className="flex items-center gap-1">
                        {isTeacher && (
                          <button
                            type="button"
                            onClick={() => handleTogglePin(ann)}
                            title={ann.pinned ? "Unpin" : "Pin to top"}
                            className="rounded-lg p-1.5 text-[#5B6272] hover:bg-[#F5F0E6] hover:text-[#C98A2C]"
                          >
                            <Pin className="h-4 w-4" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleDeleteAnnouncement(ann.id)}
                          title="Delete announcement"
                          className="rounded-lg p-1.5 text-[#5B6272] hover:bg-[#8C2D3B]/10 hover:text-[#8C2D3B]"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    )}
                  </div>

                  <p className="mt-3.5 whitespace-pre-wrap text-sm leading-relaxed text-[#1B1F2A]">
                    {ann.body}
                  </p>
                </div>

                {/* Threaded Class Comments */}
                <div className="border-t border-[#EFE9DD] bg-[#FAF6EE]/70 px-5 py-3.5">
                  {ann.comments.length > 0 && (
                    <div className="mb-3 space-y-2.5">
                      <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#5B6272]">
                        <MessageCircle className="h-3 w-3" />
                        {ann.comments.length}{" "}
                        {ann.comments.length === 1 ? "class comment" : "class comments"}
                      </p>
                      {ann.comments.map((c) => (
                        <div key={c.id} className="flex items-start gap-2.5">
                          <Avatar
                            name={c.authorName}
                            color={c.authorColor}
                            size="sm"
                          />
                          <div className="flex-1 rounded-xl border border-[#ECE6DA] bg-white px-3 py-2">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-semibold text-[#1B1F2A]">
                                {c.authorName}
                              </span>
                              <span className="text-[10px] text-[#5B6272]">
                                {formatRelativeTime(c.createdAt)}
                              </span>
                            </div>
                            <p className="mt-0.5 text-xs leading-relaxed text-[#1B1F2A]">
                              {c.body}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  <form
                    onSubmit={(e) => handleAddComment(e, ann.id)}
                    className="flex items-center gap-2"
                  >
                    <Avatar name={user.name} color={user.avatarColor} size="sm" />
                    <input
                      type="text"
                      value={commentDrafts[ann.id] || ""}
                      onChange={(e) =>
                        setCommentDrafts((prev) => ({
                          ...prev,
                          [ann.id]: e.target.value,
                        }))
                      }
                      placeholder="Add a class comment..."
                      aria-label={`Add a comment to announcement by ${ann.authorName}`}
                      className="w-full rounded-full border border-[#E6DFD3] bg-white px-3.5 py-1.5 text-xs text-[#1B1F2A] placeholder:text-[#8E95A4]"
                    />
                    <button
                      type="submit"
                      disabled={
                        commentSubmitting === ann.id ||
                        !(commentDrafts[ann.id] || "").trim()
                      }
                      aria-label="Send comment"
                      className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#26418F] text-white transition hover:bg-[#1B2E66] disabled:opacity-40"
                    >
                      <Send className="h-3.5 w-3.5" />
                    </button>
                  </form>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
