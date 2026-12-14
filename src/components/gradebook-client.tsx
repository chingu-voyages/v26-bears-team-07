"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Award, Check, CheckCircle2, X } from "lucide-react";
import type { SessionUser } from "@/lib/auth";
import type { AssignmentType, SubmissionStatus, UserRole } from "@/db/schema";
import { formatShortDate } from "@/lib/utils";
import { Avatar } from "./avatar";

interface GradebookProps {
  classId: string;
  user: SessionUser;
  userRole: UserRole | null;
  students: {
    id: string;
    name: string;
    email: string;
    instrument: string;
    avatarColor: string;
  }[];
  assignments: {
    id: string;
    title: string;
    topic: string;
    type: AssignmentType;
    points: number;
    dueDate: string | null;
    targetBpm: number | null;
  }[];
  submissions: {
    id: string;
    assignmentId: string;
    studentId: string;
    responseText: string;
    practiceMinutes: number;
    achievedBpm: number | null;
    status: SubmissionStatus;
    grade: number | null;
    teacherFeedback: string | null;
    submittedAt: string | null;
    gradedAt: string | null;
  }[];
}

export function GradebookClient({
  classId,
  user,
  userRole,
  students,
  assignments,
  submissions,
}: GradebookProps) {
  const router = useRouter();
  const isTeacher = userRole === "teacher";

  const [drawerTarget, setDrawerTarget] = useState<{
    studentId: string;
    assignmentId: string;
  } | null>(null);
  const [gradeValue, setGradeValue] = useState("");
  const [feedbackValue, setFeedbackValue] = useState("");
  const [saving, setSaving] = useState(false);

  const subMap = useMemo(() => {
    const map = new Map<string, GradebookProps["submissions"][number]>();
    for (const s of submissions) {
      map.set(`${s.studentId}:${s.assignmentId}`, s);
    }
    return map;
  }, [submissions]);

  const visibleStudents = useMemo(() => {
    if (isTeacher) return students;
    const onlyMe = students.filter((s) => s.id === user.id);
    return onlyMe.length > 0 ? onlyMe : students;
  }, [isTeacher, students, user.id]);

  // KPI calculations
  const stats = useMemo(() => {
    let gradedRatioSum = 0;
    let gradedCount = 0;
    let turnedInOrGraded = 0;
    let needsReview = 0;

    const totalSlots = visibleStudents.length * assignments.length;

    for (const stu of visibleStudents) {
      for (const asg of assignments) {
        const sub = subMap.get(`${stu.id}:${asg.id}`);
        if (!sub) continue;
        if (sub.status === "turned_in") {
          turnedInOrGraded++;
          needsReview++;
        } else if (sub.status === "graded") {
          turnedInOrGraded++;
          if (sub.grade !== null && asg.points > 0) {
            gradedRatioSum += (sub.grade / asg.points) * 100;
            gradedCount++;
          }
        }
      }
    }

    return {
      averagePct:
        gradedCount > 0 ? Math.round(gradedRatioSum / gradedCount) : null,
      completionPct:
        totalSlots > 0 ? Math.round((turnedInOrGraded / totalSlots) * 100) : 0,
      needsReview,
    };
  }, [visibleStudents, assignments, subMap]);

  const openDrawer = (studentId: string, assignmentId: string) => {
    if (!isTeacher) return;
    const existing = subMap.get(`${studentId}:${assignmentId}`);
    setDrawerTarget({ studentId, assignmentId });
    setGradeValue(
      existing?.grade !== null && existing?.grade !== undefined
        ? String(existing.grade)
        : ""
    );
    setFeedbackValue(existing?.teacherFeedback || "");
  };

  const handleSaveQuickGrade = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!drawerTarget || gradeValue === "") return;
    setSaving(true);
    try {
      const res = await fetch(
        `/api/classes/${classId}/assignments/${drawerTarget.assignmentId}/grade`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            studentId: drawerTarget.studentId,
            grade: Number(gradeValue),
            teacherFeedback: feedbackValue,
          }),
        }
      );
      if (res.ok) {
        setDrawerTarget(null);
        router.refresh();
      }
    } finally {
      setSaving(false);
    }
  };

  const drawerStudent = drawerTarget
    ? students.find((s) => s.id === drawerTarget.studentId)
    : null;
  const drawerAssignment = drawerTarget
    ? assignments.find((a) => a.id === drawerTarget.assignmentId)
    : null;
  const drawerSubmission = drawerTarget
    ? subMap.get(`${drawerTarget.studentId}:${drawerTarget.assignmentId}`)
    : null;

  return (
    <div className="space-y-6">
      {/* KPI Summary Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-[#E6DFD3] bg-white p-5 shadow-xs">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#5B6272]">
            {isTeacher ? "Studio Class Average" : "Your Studio Average"}
          </p>
          <p className="mt-1 font-mono text-3xl font-semibold text-[#245347] tabular-nums">
            {stats.averagePct !== null ? `${stats.averagePct}%` : "—"}
          </p>
        </div>
        <div className="rounded-2xl border border-[#E6DFD3] bg-white p-5 shadow-xs">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#5B6272]">
            Completion Rate
          </p>
          <p className="mt-1 font-mono text-3xl font-semibold text-[#26418F] tabular-nums">
            {stats.completionPct}%
          </p>
        </div>
        <div className="rounded-2xl border border-[#E6DFD3] bg-white p-5 shadow-xs">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#5B6272]">
            Awaiting Review
          </p>
          <p className="mt-1 font-mono text-3xl font-semibold text-[#C98A2C] tabular-nums">
            {stats.needsReview}
          </p>
        </div>
      </div>

      {/* Gradebook Matrix Table */}
      <section className="overflow-hidden rounded-2xl border border-[#E6DFD3] bg-white shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E6DFD3] bg-[#FAF6EE] px-5 py-4">
          <div>
            <h2 className="font-serif text-xl font-semibold text-[#1B1F2A]">
              Gradebook Matrix
            </h2>
            <p className="text-xs text-[#5B6272]">
              {isTeacher
                ? "Click any score cell to open the quick-grading drawer."
                : "Click any assignment header to view feedback and practice notes."}
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5B6272]">
            <Award className="h-4 w-4 text-[#C98A2C]" />
            {assignments.length} graded studies
          </span>
        </div>

        {assignments.length === 0 || visibleStudents.length === 0 ? (
          <p className="p-8 text-center text-sm text-[#5B6272]">
            Add assignments and enroll students to populate the gradebook matrix.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] border-collapse text-left">
              <thead>
                <tr className="border-b border-[#E6DFD3] bg-[#FDFBF7] text-xs text-[#5B6272]">
                  <th className="sticky left-0 z-10 bg-[#FDFBF7] px-5 py-3.5 font-semibold">
                    Student
                  </th>
                  <th className="px-4 py-3.5 text-center font-semibold">
                    Avg
                  </th>
                  {assignments.map((asg) => (
                    <th key={asg.id} className="min-w-[160px] px-4 py-3.5 font-semibold">
                      <Link
                        href={`/classes/${classId}/assignments/${asg.id}`}
                        className="line-clamp-1 text-[#1B1F2A] hover:text-[#26418F] hover:underline"
                      >
                        {asg.title}
                      </Link>
                      <span className="mt-0.5 block font-mono text-[11px] font-normal text-[#5B6272]">
                        {asg.points} pts · {formatShortDate(asg.dueDate)}
                      </span>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F0EAE0] text-sm">
                {visibleStudents.map((stu) => {
                  let earned = 0;
                  let possible = 0;
                  for (const asg of assignments) {
                    const s = subMap.get(`${stu.id}:${asg.id}`);
                    if (s?.status === "graded" && s.grade !== null) {
                      earned += s.grade;
                      possible += asg.points;
                    }
                  }
                  const avg =
                    possible > 0 ? Math.round((earned / possible) * 100) : null;

                  return (
                    <tr key={stu.id} className="hover:bg-[#FAF6EE]/50">
                      <td className="sticky left-0 z-10 bg-white px-5 py-3.5">
                        <div className="flex items-center gap-2.5">
                          <Avatar
                            name={stu.name}
                            color={stu.avatarColor}
                            size="sm"
                          />
                          <div>
                            <p className="font-semibold text-[#1B1F2A]">
                              {stu.name}
                            </p>
                            <p className="text-[11px] text-[#5B6272]">
                              {stu.instrument}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="px-4 py-3.5 text-center font-mono text-xs font-semibold text-[#1B1F2A] tabular-nums">
                        {avg !== null ? `${avg}%` : "—"}
                      </td>

                      {assignments.map((asg) => {
                        const sub = subMap.get(`${stu.id}:${asg.id}`);
                        const status = sub?.status ?? "assigned";

                        return (
                          <td key={asg.id} className="px-4 py-3.5">
                            {isTeacher ? (
                              <button
                                type="button"
                                onClick={() => openDrawer(stu.id, asg.id)}
                                className="w-full rounded-xl border border-transparent px-2.5 py-2 text-left transition hover:border-[#26418F] hover:bg-[#FDFBF7]"
                              >
                                {status === "graded" && sub?.grade !== null ? (
                                  <div>
                                    <span className="font-mono text-sm font-semibold text-[#245347] tabular-nums">
                                      {sub?.grade}/{asg.points}
                                    </span>
                                    {sub?.teacherFeedback && (
                                      <p className="mt-0.5 line-clamp-1 text-[11px] text-[#5B6272]">
                                        {sub.teacherFeedback}
                                      </p>
                                    )}
                                  </div>
                                ) : status === "turned_in" ? (
                                  <span className="inline-flex rounded-full bg-[#C98A2C]/15 px-2.5 py-0.5 text-xs font-semibold text-[#8A5B14]">
                                    Needs Grade
                                  </span>
                                ) : (
                                  <span className="font-mono text-xs text-[#9AA0AE]">
                                    —
                                  </span>
                                )}
                              </button>
                            ) : (
                              <Link
                                href={`/classes/${classId}/assignments/${asg.id}`}
                                className="block rounded-xl px-2 py-1.5 hover:bg-[#FAF6EE]"
                              >
                                {status === "graded" && sub?.grade !== null ? (
                                  <div>
                                    <span className="font-mono text-sm font-semibold text-[#245347] tabular-nums">
                                      {sub?.grade}/{asg.points}
                                    </span>
                                    {sub?.teacherFeedback && (
                                      <p className="mt-0.5 line-clamp-1 text-[11px] text-[#5B6272]">
                                        {sub.teacherFeedback}
                                      </p>
                                    )}
                                  </div>
                                ) : status === "turned_in" ? (
                                  <span className="rounded-full bg-[#26418F]/10 px-2.5 py-0.5 text-xs font-semibold text-[#26418F]">
                                    Turned In
                                  </span>
                                ) : (
                                  <span className="text-xs text-[#8E95A4]">
                                    Assigned
                                  </span>
                                )}
                              </Link>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Slide-Over Quick-Grade Drawer (Teacher) */}
      {drawerTarget && drawerStudent && drawerAssignment && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-[#1B1F2A]/45 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
        >
          <div className="flex h-full w-full max-w-md flex-col border-l border-[#E6DFD3] bg-[#FDFBF7] shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#E6DFD3] bg-white px-6 py-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#C98A2C]">
                  Quick Grade Drawer
                </p>
                <h3 className="font-serif text-xl font-semibold text-[#1B1F2A]">
                  {drawerStudent.name}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setDrawerTarget(null)}
                aria-label="Close drawer"
                className="rounded-lg p-1.5 text-[#5B6272] hover:bg-[#F5F0E6]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form
              onSubmit={handleSaveQuickGrade}
              className="flex flex-1 flex-col justify-between overflow-y-auto p-6"
            >
              <div className="space-y-4">
                <div className="rounded-xl border border-[#E6DFD3] bg-white p-4">
                  <p className="text-xs font-semibold text-[#26418F]">
                    {drawerAssignment.title}
                  </p>
                  <p className="mt-1 font-mono text-xs text-[#5B6272]">
                    {drawerSubmission?.practiceMinutes ?? 0} min practiced
                    {drawerSubmission?.achievedBpm
                      ? ` · ${drawerSubmission.achievedBpm} BPM`
                      : ""}
                  </p>
                  <p className="mt-2.5 whitespace-pre-wrap text-xs leading-relaxed text-[#1B1F2A]">
                    {drawerSubmission?.responseText ||
                      "No written submission yet."}
                  </p>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-[#5B6272]">
                    Score (out of {drawerAssignment.points})
                  </label>
                  <input
                    type="number"
                    required
                    min={0}
                    max={drawerAssignment.points + 20}
                    value={gradeValue}
                    onChange={(e) => setGradeValue(e.target.value)}
                    className="w-full rounded-xl border border-[#E6DFD3] bg-white px-3.5 py-2.5 font-mono text-xl font-semibold text-[#1B1F2A]"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-[#5B6272]">
                    Feedback Note
                  </label>
                  <textarea
                    rows={4}
                    value={feedbackValue}
                    onChange={(e) => setFeedbackValue(e.target.value)}
                    placeholder="Phrasing, articulation, tempo feedback..."
                    className="w-full rounded-xl border border-[#E6DFD3] bg-white px-3.5 py-2.5 text-sm text-[#1B1F2A]"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2.5 border-t border-[#E6DFD3] pt-4">
                <button
                  type="button"
                  onClick={() => setDrawerTarget(null)}
                  className="rounded-xl border border-[#E6DFD3] bg-white px-4 py-2 text-sm font-medium text-[#5B6272]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#26418F] px-5 py-2 text-sm font-semibold text-white hover:bg-[#1B2E66]"
                >
                  {saving ? (
                    "Saving..."
                  ) : (
                    <>
                      <Check className="h-4 w-4" />
                      Save Grade
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
