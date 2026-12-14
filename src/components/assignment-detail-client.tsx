"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Award,
  Check,
  CheckCircle2,
  Clock,
  MessageCircle,
  Music2,
  Send,
  Sparkles,
} from "lucide-react";
import type { SessionUser } from "@/lib/auth";
import type {
  AssignmentType,
  QuizQuestion,
  SubmissionStatus,
  UserRole,
} from "@/db/schema";
import {
  ASSIGNMENT_TYPE_LABELS,
  formatFullDate,
  formatRelativeTime,
} from "@/lib/utils";
import { Avatar } from "./avatar";
import { useMetronome } from "./metronome-context";

interface SubmissionView {
  id: string;
  responseText: string;
  quizAnswersJson: Record<string, number> | null;
  practiceMinutes: number;
  achievedBpm: number | null;
  status: SubmissionStatus;
  grade: number | null;
  teacherFeedback: string | null;
  submittedAt: string | null;
  gradedAt: string | null;
}

interface RosterSubmissionItem {
  student: {
    id: string;
    name: string;
    email: string;
    instrument: string;
    avatarColor: string;
  };
  submission: SubmissionView | null;
}

interface AssignmentDetailClientProps {
  classId: string;
  user: SessionUser;
  userRole: UserRole | null;
  assignment: {
    id: string;
    title: string;
    instructions: string;
    topic: string;
    type: AssignmentType;
    points: number;
    dueDate: string | null;
    pieceTitle: string | null;
    targetBpm: number | null;
    practiceGoalMins: number | null;
    quizJson: QuizQuestion[] | null;
    createdAt: string;
    creatorName: string;
  };
  mySubmission: SubmissionView | null;
  studentRosterSubmissions: RosterSubmissionItem[];
  comments: {
    id: string;
    body: string;
    createdAt: string;
    authorId: string;
    authorName: string;
    authorColor: string;
    authorRole: UserRole;
  }[];
}

const RUBRIC_CHIPS = [
  "Expressive cantabile tone and balanced phrasing.",
  "Steady tempo pocket and crisp rhythmic control.",
  "Lovely rubato and refined pedal clarity.",
  "Clean voice leading — check inner-voice articulation.",
];

export function AssignmentDetailClient({
  classId,
  user,
  userRole,
  assignment,
  mySubmission,
  studentRosterSubmissions,
  comments,
}: AssignmentDetailClientProps) {
  const router = useRouter();
  const { openMetronome } = useMetronome();
  const isTeacher = userRole === "teacher";

  // Student Submission State
  const [practiceMinutes, setPracticeMinutes] = useState(
    String(mySubmission?.practiceMinutes || assignment.practiceGoalMins || 30)
  );
  const [achievedBpm, setAchievedBpm] = useState(
    mySubmission?.achievedBpm
      ? String(mySubmission.achievedBpm)
      : assignment.targetBpm
      ? String(assignment.targetBpm)
      : ""
  );
  const [responseText, setResponseText] = useState(
    mySubmission?.responseText || ""
  );
  const [quizAnswers, setQuizAnswers] = useState<Record<string, number>>(
    mySubmission?.quizAnswersJson || {}
  );
  const [submittingWork, setSubmittingWork] = useState(false);
  const [submitNotice, setSubmitNotice] = useState<string | null>(null);

  // Teacher Speed-Grader State (default to first turned_in student if any, else first student)
  const initialStudentId = useMemo(() => {
    const waiting = studentRosterSubmissions.find(
      (r) => r.submission?.status === "turned_in"
    );
    return (
      waiting?.student.id || studentRosterSubmissions[0]?.student.id || ""
    );
  }, [studentRosterSubmissions]);

  const [selectedStudentId, setSelectedStudentId] = useState(initialStudentId);
  const [rosterFilter, setRosterFilter] = useState<
    "all" | "turned_in" | "graded" | "assigned"
  >("all");

  const selectedEntry = useMemo(
    () =>
      studentRosterSubmissions.find(
        (r) => r.student.id === selectedStudentId
      ) ?? studentRosterSubmissions[0],
    [studentRosterSubmissions, selectedStudentId]
  );

  const [gradeDrafts, setGradeDrafts] = useState<Record<string, string>>(() => {
    const init: Record<string, string> = {};
    for (const r of studentRosterSubmissions) {
      if (r.submission?.grade !== null && r.submission?.grade !== undefined) {
        init[r.student.id] = String(r.submission.grade);
      }
    }
    return init;
  });

  const [feedbackDrafts, setFeedbackDrafts] = useState<Record<string, string>>(
    () => {
      const init: Record<string, string> = {};
      for (const r of studentRosterSubmissions) {
        if (r.submission?.teacherFeedback) {
          init[r.student.id] = r.submission.teacherFeedback;
        }
      }
      return init;
    }
  );

  const [savingGrade, setSavingGrade] = useState(false);
  const [gradeNotice, setGradeNotice] = useState<string | null>(null);

  // Assignment Comments
  const [commentBody, setCommentBody] = useState("");
  const [postingComment, setPostingComment] = useState(false);

  const filteredRoster = useMemo(() => {
    if (rosterFilter === "all") return studentRosterSubmissions;
    return studentRosterSubmissions.filter((r) => {
      const st = r.submission?.status ?? "assigned";
      return st === rosterFilter;
    });
  }, [studentRosterSubmissions, rosterFilter]);

  const handleTurnIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmittingWork(true);
    setSubmitNotice(null);
    try {
      const res = await fetch(
        `/api/classes/${classId}/assignments/${assignment.id}/submit`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            responseText,
            practiceMinutes: Number(practiceMinutes) || 0,
            achievedBpm: achievedBpm ? Number(achievedBpm) : null,
            quizAnswers:
              assignment.type === "THEORY_QUIZ" && assignment.quizJson?.length
                ? quizAnswers
                : null,
          }),
        }
      );
      if (res.ok) {
        const data = await res.json();
        setSubmitNotice(
          data.submission.status === "graded"
            ? `Quiz submitted & scored: ${data.submission.grade}/${assignment.points}`
            : "Assignment turned in and practice session logged!"
        );
        router.refresh();
      }
    } finally {
      setSubmittingWork(false);
    }
  };

  const handleSaveGrade = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedEntry) return;
    const stuId = selectedEntry.student.id;
    const rawGrade = gradeDrafts[stuId] ?? "";
    if (rawGrade === "") return;

    setSavingGrade(true);
    setGradeNotice(null);
    try {
      const res = await fetch(
        `/api/classes/${classId}/assignments/${assignment.id}/grade`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            studentId: stuId,
            grade: Number(rawGrade),
            teacherFeedback: feedbackDrafts[stuId] ?? "",
          }),
        }
      );
      if (res.ok) {
        setGradeNotice(
          `Saved ${rawGrade}/${assignment.points} for ${selectedEntry.student.name}`
        );
        router.refresh();
      }
    } finally {
      setSavingGrade(false);
    }
  };

  const handlePostComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentBody.trim()) return;
    setPostingComment(true);
    try {
      const res = await fetch(
        `/api/classes/${classId}/assignments/${assignment.id}/comments`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ body: commentBody }),
        }
      );
      if (res.ok) {
        setCommentBody("");
        router.refresh();
      }
    } finally {
      setPostingComment(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Breadcrumb */}
      <Link
        href={`/classes/${classId}/classwork`}
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#5B6272] hover:text-[#26418F]"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to Classwork
      </Link>

      {/* Assignment Header Card */}
      <section className="rounded-2xl border border-[#E6DFD3] bg-white p-6 shadow-xs">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="rounded-full bg-[#26418F]/10 px-2.5 py-0.5 font-semibold text-[#26418F]">
                {assignment.topic}
              </span>
              <span className="rounded-full bg-[#F5F0E6] px-2.5 py-0.5 font-medium text-[#5B6272]">
                {ASSIGNMENT_TYPE_LABELS[assignment.type] || assignment.type}
              </span>
              <span className="font-mono font-semibold text-[#1B1F2A]">
                {assignment.points} points
              </span>
              <span className="text-[#D4C9B8]">•</span>
              <span className="text-[#5B6272]">
                Due {formatFullDate(assignment.dueDate)}
              </span>
            </div>

            <h2 className="font-serif text-3xl font-semibold text-[#1B1F2A]">
              {assignment.title}
            </h2>

            {assignment.pieceTitle && (
              <p className="font-serif text-base italic text-[#5B6272]">
                Repertoire: {assignment.pieceTitle}
              </p>
            )}
          </div>

          {/* Direct Web Audio Metronome Launch */}
          <div className="flex flex-wrap items-center gap-2.5">
            {assignment.targetBpm ? (
              <button
                type="button"
                onClick={() =>
                  openMetronome({
                    bpm: assignment.targetBpm!,
                    label: assignment.pieceTitle || assignment.title,
                    classId,
                    assignmentId: assignment.id,
                  })
                }
                className="inline-flex items-center gap-2 rounded-xl bg-[#C98A2C] px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-[#AF7520]"
              >
                <Music2 className="h-4 w-4" />
                Practice at {assignment.targetBpm} BPM
              </button>
            ) : (
              <button
                type="button"
                onClick={() =>
                  openMetronome({
                    bpm: 84,
                    label: assignment.title,
                    classId,
                    assignmentId: assignment.id,
                  })
                }
                className="inline-flex items-center gap-2 rounded-xl border border-[#E6DFD3] bg-[#FAF6EE] px-4 py-2.5 text-sm font-semibold text-[#1B1F2A] hover:border-[#C98A2C]"
              >
                <Music2 className="h-4 w-4 text-[#C98A2C]" />
                Open Practice Metronome
              </button>
            )}

            {assignment.practiceGoalMins && (
              <span className="inline-flex items-center gap-1.5 rounded-xl border border-[#E6DFD3] bg-[#FDFBF7] px-3.5 py-2.5 font-mono text-xs font-semibold text-[#5B6272]">
                <Clock className="h-4 w-4 text-[#26418F]" />
                Goal: {assignment.practiceGoalMins} min
              </span>
            )}
          </div>
        </div>

        {assignment.instructions && (
          <div className="mt-5 border-t border-[#EFE9DD] pt-4">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#5B6272]">
              Conservatory Directions
            </h3>
            <p className="mt-1.5 whitespace-pre-wrap text-sm leading-relaxed text-[#1B1F2A]">
              {assignment.instructions}
            </p>
          </div>
        )}
      </section>

      {/* Role-Specific Workspace */}
      {isTeacher ? (
        /* TEACHER SPEED-GRADING SPLIT PANEL */
        <section className="overflow-hidden rounded-2xl border border-[#E6DFD3] bg-white shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E6DFD3] bg-[#FAF6EE] px-6 py-4">
            <div>
              <h3 className="font-serif text-xl font-semibold text-[#1B1F2A]">
                Teacher Speed-Grader
              </h3>
              <p className="text-xs text-[#5B6272]">
                Review practice telemetry, enter numeric scores, and return measure-by-measure feedback live.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  ["all", "All"],
                  ["turned_in", "Needs Review"],
                  ["graded", "Graded"],
                  ["assigned", "Assigned"],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setRosterFilter(key)}
                  className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                    rosterFilter === key
                      ? "bg-[#26418F] text-white"
                      : "border border-[#E6DFD3] bg-white text-[#5B6272]"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 divide-y divide-[#E6DFD3] lg:grid-cols-12 lg:divide-x lg:divide-y-0">
            {/* Left Student Queue */}
            <div className="max-h-[540px] overflow-y-auto lg:col-span-5">
              {filteredRoster.length === 0 ? (
                <p className="p-6 text-sm text-[#5B6272]">
                  No students match this filter.
                </p>
              ) : (
                <ul className="divide-y divide-[#F0EAE0]">
                  {filteredRoster.map(({ student, submission }) => {
                    const active = selectedEntry?.student.id === student.id;
                    const status = submission?.status ?? "assigned";
                    return (
                      <li key={student.id}>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedStudentId(student.id);
                            setGradeNotice(null);
                          }}
                          className={`flex w-full items-center justify-between gap-3 px-5 py-4 text-left transition ${
                            active
                              ? "bg-[#26418F]/8"
                              : "hover:bg-[#FAF6EE]/70"
                          }`}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <Avatar
                              name={student.name}
                              color={student.avatarColor}
                              size="md"
                            />
                            <div className="min-w-0">
                              <p className="truncate text-sm font-semibold text-[#1B1F2A]">
                                {student.name}
                              </p>
                              <p className="truncate text-xs text-[#5B6272]">
                                {submission?.practiceMinutes
                                  ? `${submission.practiceMinutes} min`
                                  : "No log yet"}
                                {submission?.achievedBpm
                                  ? ` · ${submission.achievedBpm} BPM`
                                  : ""}
                              </p>
                            </div>
                          </div>

                          <div className="shrink-0 text-right">
                            {status === "graded" &&
                            submission?.grade !== null &&
                            submission?.grade !== undefined ? (
                              <span className="rounded-full bg-[#245347]/12 px-2.5 py-1 font-mono text-xs font-semibold text-[#245347]">
                                {submission.grade}/{assignment.points}
                              </span>
                            ) : status === "turned_in" ? (
                              <span className="rounded-full bg-[#C98A2C]/15 px-2.5 py-1 text-xs font-semibold text-[#8A5B14]">
                                Turned In
                              </span>
                            ) : (
                              <span className="rounded-full bg-[#EFE9DD] px-2.5 py-1 text-xs font-medium text-[#5B6272]">
                                Assigned
                              </span>
                            )}
                          </div>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            {/* Right Selected Student Review & Grading Sheet */}
            <div className="p-6 lg:col-span-7">
              {selectedEntry ? (
                <div className="space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EFE9DD] pb-4">
                    <div className="flex items-center gap-3">
                      <Avatar
                        name={selectedEntry.student.name}
                        color={selectedEntry.student.avatarColor}
                        size="lg"
                      />
                      <div>
                        <h4 className="font-serif text-xl font-semibold text-[#1B1F2A]">
                          {selectedEntry.student.name}
                        </h4>
                        <p className="text-xs text-[#5B6272]">
                          {selectedEntry.student.instrument} ·{" "}
                          {selectedEntry.submission?.submittedAt
                            ? `Turned in ${formatRelativeTime(
                                selectedEntry.submission.submittedAt
                              )}`
                            : "Not yet turned in"}
                        </p>
                      </div>
                    </div>

                    {selectedEntry.submission?.status === "graded" && (
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-[#245347]/12 px-3 py-1 font-mono text-sm font-semibold text-[#245347]">
                        <Award className="h-4 w-4" />
                        {selectedEntry.submission.grade}/{assignment.points}
                      </span>
                    )}
                  </div>

                  {/* Student Practice Telemetry & Response */}
                  <div className="grid grid-cols-2 gap-3">
                    <div className="rounded-xl border border-[#EFE9DD] bg-[#FDFBF7] p-3.5">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-[#5B6272]">
                        Practice Time
                      </p>
                      <p className="mt-1 font-mono text-xl font-semibold text-[#1B1F2A] tabular-nums">
                        {selectedEntry.submission?.practiceMinutes ?? 0}{" "}
                        <span className="text-xs font-normal text-[#5B6272]">
                          / {assignment.practiceGoalMins ?? "—"} min
                        </span>
                      </p>
                    </div>
                    <div className="rounded-xl border border-[#EFE9DD] bg-[#FDFBF7] p-3.5">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-[#5B6272]">
                        Achieved Tempo
                      </p>
                      <p className="mt-1 font-mono text-xl font-semibold text-[#1B1F2A] tabular-nums">
                        {selectedEntry.submission?.achievedBpm ?? "—"}{" "}
                        <span className="text-xs font-normal text-[#5B6272]">
                          {assignment.targetBpm
                            ? `/ ${assignment.targetBpm} BPM`
                            : "BPM"}
                        </span>
                      </p>
                    </div>
                  </div>

                  <div className="rounded-xl border border-[#EFE9DD] bg-[#FAF6EE]/60 p-4">
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#5B6272]">
                      Student Submission & Reflection
                    </p>
                    <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-[#1B1F2A]">
                      {selectedEntry.submission?.responseText ||
                        "This student has not submitted written notes yet. You can still record an in-studio observation grade below."}
                    </p>
                  </div>

                  {/* Grading Form */}
                  <form onSubmit={handleSaveGrade} className="space-y-4">
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                      <div>
                        <label
                          htmlFor="teacher-grade-input"
                          className="mb-1 block text-xs font-semibold uppercase tracking-wider text-[#5B6272]"
                        >
                          Score (out of {assignment.points})
                        </label>
                        <input
                          id="teacher-grade-input"
                          type="number"
                          min={0}
                          max={assignment.points + 20}
                          required
                          value={gradeDrafts[selectedEntry.student.id] ?? ""}
                          onChange={(e) =>
                            setGradeDrafts((prev) => ({
                              ...prev,
                              [selectedEntry.student.id]: e.target.value,
                            }))
                          }
                          placeholder={String(assignment.points)}
                          className="w-full rounded-xl border border-[#E6DFD3] bg-white px-3.5 py-2.5 font-mono text-lg font-semibold text-[#1B1F2A]"
                        />
                      </div>

                      <div className="sm:col-span-2">
                        <span className="mb-1 block text-xs font-semibold uppercase tracking-wider text-[#5B6272]">
                          Quick Conservatory Rubric Snippets
                        </span>
                        <div className="flex flex-wrap gap-1.5">
                          {RUBRIC_CHIPS.map((chip) => (
                            <button
                              key={chip}
                              type="button"
                              onClick={() =>
                                setFeedbackDrafts((prev) => ({
                                  ...prev,
                                  [selectedEntry.student.id]: prev[
                                    selectedEntry.student.id
                                  ]
                                    ? `${prev[selectedEntry.student.id]} ${chip}`
                                    : chip,
                                }))
                              }
                              className="rounded-lg border border-[#E6DFD3] bg-[#FDFBF7] px-2 py-1 text-[11px] text-[#5B6272] transition hover:border-[#C98A2C] hover:text-[#1B1F2A]"
                            >
                              + {chip.slice(0, 28)}…
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="teacher-feedback-input"
                        className="mb-1 block text-xs font-semibold uppercase tracking-wider text-[#5B6272]"
                      >
                        Measure-by-Measure Instructor Feedback
                      </label>
                      <textarea
                        id="teacher-feedback-input"
                        rows={3}
                        value={feedbackDrafts[selectedEntry.student.id] ?? ""}
                        onChange={(e) =>
                          setFeedbackDrafts((prev) => ({
                            ...prev,
                            [selectedEntry.student.id]: e.target.value,
                          }))
                        }
                        placeholder="e.g. Lovely rubato in bars 12–16; keep the left-hand accompaniment translucent..."
                        className="w-full rounded-xl border border-[#E6DFD3] bg-white px-3.5 py-2.5 text-sm text-[#1B1F2A]"
                      />
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3">
                      {gradeNotice ? (
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#245347]">
                          <Check className="h-4 w-4" />
                          {gradeNotice}
                        </span>
                      ) : (
                        <span className="text-xs text-[#5B6272]">
                          Grades sync instantly to the Student view & Gradebook.
                        </span>
                      )}

                      <button
                        type="submit"
                        disabled={savingGrade}
                        className="inline-flex items-center gap-2 rounded-xl bg-[#26418F] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#1B2E66] disabled:opacity-60"
                      >
                        <CheckCircle2 className="h-4 w-4" />
                        {savingGrade ? "Saving..." : "Save Grade"}
                      </button>
                    </div>
                  </form>
                </div>
              ) : (
                <p className="text-sm text-[#5B6272]">
                  No students enrolled in this studio yet.
                </p>
              )}
            </div>
          </div>
        </section>
      ) : (
        /* STUDENT SUBMISSION & EVALUATION HUB */
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <form
            onSubmit={handleTurnIn}
            className="space-y-5 rounded-2xl border border-[#E6DFD3] bg-white p-6 shadow-xs lg:col-span-7"
          >
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-serif text-2xl font-semibold text-[#1B1F2A]">
                Your Studio Submission
              </h3>
              {mySubmission?.status === "graded" ? (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#245347]/12 px-3 py-1 font-mono text-xs font-semibold text-[#245347]">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Graded {mySubmission.grade}/{assignment.points}
                </span>
              ) : mySubmission?.status === "turned_in" ? (
                <span className="rounded-full bg-[#26418F]/12 px-3 py-1 text-xs font-semibold text-[#26418F]">
                  Turned In
                </span>
              ) : (
                <span className="rounded-full bg-[#EFE9DD] px-3 py-1 text-xs font-semibold text-[#5B6272]">
                  Assigned
                </span>
              )}
            </div>

            {/* Interactive Theory Quiz if present */}
            {assignment.type === "THEORY_QUIZ" &&
              assignment.quizJson &&
              assignment.quizJson.length > 0 && (
                <div className="space-y-4 rounded-2xl border border-[#E6DFD3] bg-[#FAF6EE]/70 p-4">
                  <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#26418F]">
                    <Sparkles className="h-3.5 w-3.5 text-[#C98A2C]" />
                    Interactive Music Theory Quiz ({assignment.quizJson.length} Questions)
                  </p>

                  {assignment.quizJson.map((q, idx) => {
                    const chosen = quizAnswers[q.id];
                    const showKey = mySubmission?.status === "graded";
                    return (
                      <div
                        key={q.id}
                        className="space-y-2.5 rounded-xl border border-[#E6DFD3] bg-white p-4"
                      >
                        <p className="text-sm font-semibold text-[#1B1F2A]">
                          {idx + 1}. {q.prompt}
                        </p>
                        <div className="space-y-1.5">
                          {q.options.map((opt, optIdx) => {
                            const selected = chosen === optIdx;
                            const isRight = optIdx === q.correctIndex;
                            return (
                              <label
                                key={optIdx}
                                className={`flex cursor-pointer items-center gap-2.5 rounded-xl border px-3 py-2 text-xs transition ${
                                  showKey && isRight
                                    ? "border-[#245347] bg-[#245347]/10 font-semibold text-[#245347]"
                                    : showKey && selected && !isRight
                                    ? "border-[#8C2D3B] bg-[#8C2D3B]/10 text-[#8C2D3B]"
                                    : selected
                                    ? "border-[#26418F] bg-[#26418F]/8 font-semibold text-[#26418F]"
                                    : "border-[#EFE9DD] bg-[#FDFBF7] text-[#1B1F2A] hover:border-[#C9BFA9]"
                                }`}
                              >
                                <input
                                  type="radio"
                                  name={`quiz-${q.id}`}
                                  checked={selected}
                                  onChange={() =>
                                    setQuizAnswers((prev) => ({
                                      ...prev,
                                      [q.id]: optIdx,
                                    }))
                                  }
                                />
                                <span>{opt}</span>
                              </label>
                            );
                          })}
                        </div>
                        {showKey && q.explanation && (
                          <p className="rounded-lg bg-[#FAF6EE] px-3 py-2 text-xs text-[#5B6272]">
                            <strong className="text-[#1B1F2A]">Note:</strong>{" "}
                            {q.explanation}
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

            {/* Practice Telemetry Inputs */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="student-practice-mins"
                  className="mb-1 block text-xs font-semibold uppercase tracking-wider text-[#5B6272]"
                >
                  Practice Minutes Logged
                </label>
                <input
                  id="student-practice-mins"
                  type="number"
                  min={0}
                  max={600}
                  value={practiceMinutes}
                  onChange={(e) => setPracticeMinutes(e.target.value)}
                  className="w-full rounded-xl border border-[#E6DFD3] bg-[#FDFBF7] px-3.5 py-2.5 font-mono text-base font-semibold text-[#1B1F2A]"
                />
              </div>

              <div>
                <label
                  htmlFor="student-achieved-bpm"
                  className="mb-1 block text-xs font-semibold uppercase tracking-wider text-[#5B6272]"
                >
                  Achieved Tempo (BPM)
                </label>
                <input
                  id="student-achieved-bpm"
                  type="number"
                  min={30}
                  max={240}
                  value={achievedBpm}
                  onChange={(e) => setAchievedBpm(e.target.value)}
                  placeholder={
                    assignment.targetBpm ? String(assignment.targetBpm) : "88"
                  }
                  className="w-full rounded-xl border border-[#E6DFD3] bg-[#FDFBF7] px-3.5 py-2.5 font-mono text-base font-semibold text-[#1B1F2A]"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="student-reflection"
                className="mb-1 block text-xs font-semibold uppercase tracking-wider text-[#5B6272]"
              >
                Practice Reflection / Written Response
              </label>
              <textarea
                id="student-reflection"
                rows={4}
                value={responseText}
                onChange={(e) => setResponseText(e.target.value)}
                placeholder="Share what passages improved, challenging measures, phrasing discoveries, or written analysis..."
                className="w-full rounded-xl border border-[#E6DFD3] bg-[#FDFBF7] px-3.5 py-2.5 text-sm text-[#1B1F2A] focus:bg-white"
              />
            </div>

            {submitNotice && (
              <p className="flex items-center gap-1.5 rounded-xl bg-[#245347]/10 px-3.5 py-2.5 text-xs font-semibold text-[#245347]">
                <CheckCircle2 className="h-4 w-4" />
                {submitNotice}
              </p>
            )}

            <div className="flex items-center justify-end">
              <button
                type="submit"
                disabled={submittingWork}
                className="inline-flex items-center gap-2 rounded-xl bg-[#245347] px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-[#1B3E35] disabled:opacity-60"
              >
                <Send className="h-4 w-4" />
                {submittingWork
                  ? "Submitting..."
                  : mySubmission
                  ? "Resubmit Work"
                  : "Turn In"}
              </button>
            </div>
          </form>

          {/* Instructor Evaluation Card */}
          <aside className="space-y-4 lg:col-span-5">
            <div className="rounded-2xl border border-[#E6DFD3] bg-[#F5F0E6]/80 p-6">
              <div className="flex items-center gap-2">
                <Award className="h-5 w-5 text-[#C98A2C]" />
                <h3 className="font-serif text-xl font-semibold text-[#1B1F2A]">
                  Instructor Evaluation
                </h3>
              </div>

              {mySubmission?.status === "graded" &&
              mySubmission.grade !== null ? (
                <div className="mt-4 space-y-4">
                  <div className="flex items-baseline gap-2">
                    <span className="font-mono text-4xl font-semibold text-[#245347] tabular-nums">
                      {mySubmission.grade}
                    </span>
                    <span className="font-mono text-base text-[#5B6272]">
                      / {assignment.points} pts
                    </span>
                  </div>

                  <div className="rounded-xl border border-[#E6DFD3] bg-white p-4">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#5B6272]">
                      Conservatory Feedback
                    </p>
                    <p className="mt-1.5 whitespace-pre-wrap text-sm leading-relaxed text-[#1B1F2A]">
                      {mySubmission.teacherFeedback ||
                        "Excellent work in the studio!"}
                    </p>
                  </div>
                </div>
              ) : mySubmission?.status === "turned_in" ? (
                <div className="mt-4 rounded-xl border border-[#E6DFD3] bg-white p-4 text-sm text-[#5B6272]">
                  Your work was turned in{" "}
                  {mySubmission.submittedAt
                    ? formatRelativeTime(mySubmission.submittedAt)
                    : "just now"}
                  . Switch to <strong className="text-[#26418F]">Teacher: Prof. Clara Chen</strong>{" "}
                  in the header to test grading it live!
                </div>
              ) : (
                <div className="mt-4 rounded-xl border border-[#E6DFD3] bg-white p-4 text-sm text-[#5B6272]">
                  Turn in your practice log or theory quiz to receive your instructor&apos;s numeric score and phrasing notes here.
                </div>
              )}
            </div>
          </aside>
        </div>
      )}

      {/* Assignment Class Comments */}
      <section className="rounded-2xl border border-[#E6DFD3] bg-white p-6 shadow-xs">
        <h3 className="flex items-center gap-2 font-serif text-lg font-semibold text-[#1B1F2A]">
          <MessageCircle className="h-4 w-4 text-[#26418F]" />
          Assignment Questions & Studio Notes ({comments.length})
        </h3>

        {comments.length > 0 && (
          <div className="mt-4 space-y-3">
            {comments.map((c) => (
              <div key={c.id} className="flex items-start gap-3">
                <Avatar name={c.authorName} color={c.authorColor} size="sm" />
                <div className="flex-1 rounded-xl border border-[#EFE9DD] bg-[#FDFBF7] px-3.5 py-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[#1B1F2A]">
                      {c.authorName}
                    </span>
                    <span className="text-[11px] text-[#5B6272]">
                      {formatRelativeTime(c.createdAt)}
                    </span>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-[#1B1F2A]">
                    {c.body}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}

        <form onSubmit={handlePostComment} className="mt-4 flex items-center gap-2.5">
          <Avatar name={user.name} color={user.avatarColor} size="sm" />
          <input
            type="text"
            value={commentBody}
            onChange={(e) => setCommentBody(e.target.value)}
            placeholder="Ask a question about tempo, fingering, or pedaling..."
            className="w-full rounded-full border border-[#E6DFD3] bg-[#FDFBF7] px-4 py-2 text-xs text-[#1B1F2A] focus:bg-white"
          />
          <button
            type="submit"
            disabled={postingComment || !commentBody.trim()}
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#26418F] text-white transition hover:bg-[#1B2E66] disabled:opacity-40"
          >
            <Send className="h-3.5 w-3.5" />
          </button>
        </form>
      </section>
    </div>
  );
}
