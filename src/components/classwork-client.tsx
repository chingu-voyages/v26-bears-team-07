"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock,
  FileText,
  HelpCircle,
  Music2,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import type {
  AssignmentType,
  QuizQuestion,
  SubmissionStatus,
  UserRole,
} from "@/db/schema";
import { ASSIGNMENT_TYPE_LABELS, formatShortDate } from "@/lib/utils";
import { useMetronome } from "./metronome-context";

interface ClassworkItem {
  id: string;
  classId: string;
  title: string;
  instructions: string;
  topic: string;
  type: AssignmentType;
  points: number;
  dueDate: string | null;
  pieceTitle: string | null;
  targetBpm: number | null;
  practiceGoalMins: number | null;
  createdAt: string;
  totalStudents: number;
  turnedInCount: number;
  gradedCount: number;
  needsReviewCount: number;
  mySubmission: {
    status: SubmissionStatus;
    grade: number | null;
    practiceMinutes: number;
    achievedBpm: number | null;
  } | null;
}

interface ClassworkClientProps {
  classId: string;
  userRole: UserRole | null;
  assignments: ClassworkItem[];
}

const DEFAULT_TOPICS = [
  "Repertoire",
  "Technique & Scales",
  "Music Theory",
  "Listening & History",
  "Harmony & Counterpoint",
];

function TypeIcon({ type }: { type: AssignmentType }) {
  switch (type) {
    case "PRACTICE_LOG":
      return <Music2 className="h-4 w-4 text-[#26418F]" />;
    case "THEORY_QUIZ":
      return <HelpCircle className="h-4 w-4 text-[#C98A2C]" />;
    case "ESSAY":
      return <BookOpen className="h-4 w-4 text-[#245347]" />;
    default:
      return <FileText className="h-4 w-4 text-[#8C2D3B]" />;
  }
}

export function ClassworkClient({
  classId,
  userRole,
  assignments,
}: ClassworkClientProps) {
  const router = useRouter();
  const { openMetronome } = useMetronome();
  const isTeacher = userRole === "teacher";

  const [selectedTopic, setSelectedTopic] = useState<string>("ALL");
  const [createOpen, setCreateOpen] = useState(false);

  // Create Assignment Form
  const [title, setTitle] = useState("");
  const [instructions, setInstructions] = useState("");
  const [topic, setTopic] = useState("Repertoire");
  const [type, setType] = useState<AssignmentType>("PRACTICE_LOG");
  const [points, setPoints] = useState("100");
  const [dueDate, setDueDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 7);
    return d.toISOString().slice(0, 10);
  });
  const [pieceTitle, setPieceTitle] = useState("");
  const [targetBpm, setTargetBpm] = useState("92");
  const [practiceGoalMins, setPracticeGoalMins] = useState("45");
  const [quizQuestions, setQuizQuestions] = useState<QuizQuestion[]>([
    {
      id: "q1",
      prompt: "Which chord resolves a dominant seventh (V7) in a Major key?",
      options: ["Tonic (I)", "Subdominant (IV)", "Supertonic (ii)", "Mediant (iii)"],
      correctIndex: 0,
      explanation: "V7 carries strong tritone tension resolving cleanly to Tonic (I).",
    },
  ]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const topics = useMemo(() => {
    const set = new Set<string>();
    assignments.forEach((a) => set.add(a.topic));
    return Array.from(set);
  }, [assignments]);

  const filtered = useMemo(() => {
    if (selectedTopic === "ALL") return assignments;
    return assignments.filter((a) => a.topic === selectedTopic);
  }, [assignments, selectedTopic]);

  const groupedByTopic = useMemo(() => {
    const map = new Map<string, ClassworkItem[]>();
    for (const item of filtered) {
      const list = map.get(item.topic) ?? [];
      list.push(item);
      map.set(item.topic, list);
    }
    return Array.from(map.entries());
  }, [filtered]);

  const handleCreateAssignment = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch(`/api/classes/${classId}/assignments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          instructions,
          topic,
          type,
          points: Number(points) || 100,
          dueDate: dueDate || null,
          pieceTitle: pieceTitle || null,
          targetBpm: targetBpm ? Number(targetBpm) : null,
          practiceGoalMins: practiceGoalMins ? Number(practiceGoalMins) : null,
          quizJson: type === "THEORY_QUIZ" ? quizQuestions : null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to create assignment.");
        return;
      }
      setTitle("");
      setInstructions("");
      setPieceTitle("");
      setCreateOpen(false);
      router.refresh();
    } catch {
      setError("Network error while creating assignment.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (assignmentId: string) => {
    await fetch(`/api/classes/${classId}/assignments/${assignmentId}`, {
      method: "DELETE",
    });
    router.refresh();
  };

  return (
    <div className="space-y-6">
      {/* Top Filter & Create Bar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSelectedTopic("ALL")}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
              selectedTopic === "ALL"
                ? "bg-[#26418F] text-white"
                : "border border-[#E6DFD3] bg-white text-[#5B6272] hover:text-[#1B1F2A]"
            }`}
          >
            All Topics ({assignments.length})
          </button>
          {topics.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setSelectedTopic(t)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                selectedTopic === t
                  ? "bg-[#26418F] text-white"
                  : "border border-[#E6DFD3] bg-white text-[#5B6272] hover:text-[#1B1F2A]"
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        {isTeacher && (
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[#26418F] px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-[#1B2E66]"
          >
            <Plus className="h-4 w-4" />
            Create Assignment
          </button>
        )}
      </div>

      {/* Topic-Grouped Assignments */}
      {groupedByTopic.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#D8CEBC] bg-white p-10 text-center">
          <p className="font-serif text-xl text-[#1B1F2A]">
            No assignments in this section yet.
          </p>
          {isTeacher && (
            <button
              type="button"
              onClick={() => setCreateOpen(true)}
              className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-[#26418F] px-4 py-2 text-sm font-semibold text-white"
            >
              <Plus className="h-4 w-4" />
              Create First Assignment
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-8">
          {groupedByTopic.map(([topicName, items]) => (
            <section key={topicName} className="space-y-3">
              <div className="flex items-center justify-between border-b border-[#E6DFD3] pb-2">
                <h2 className="font-serif text-2xl font-semibold text-[#1B1F2A]">
                  {topicName}
                </h2>
                <span className="font-mono text-xs text-[#5B6272]">
                  {items.length} {items.length === 1 ? "study" : "studies"}
                </span>
              </div>

              <div className="space-y-3">
                {items.map((asg) => (
                  <article
                    key={asg.id}
                    className="group rounded-2xl border border-[#E6DFD3] bg-white p-5 shadow-xs transition hover:border-[#C9BFA9] hover:shadow-sm"
                  >
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                      <div className="flex items-start gap-3.5 min-w-0">
                        <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#EFE9DD] bg-[#FAF6EE]">
                          <TypeIcon type={asg.type} />
                        </span>
                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="rounded-md bg-[#F5F0E6] px-2 py-0.5 text-[11px] font-semibold text-[#5B6272]">
                              {ASSIGNMENT_TYPE_LABELS[asg.type] || asg.type}
                            </span>
                            <span className="font-mono text-xs text-[#5B6272]">
                              {asg.points} pts
                            </span>
                            <span className="text-[#D4C9B8]">•</span>
                            <span className="text-xs font-medium text-[#5B6272]">
                              Due {formatShortDate(asg.dueDate)}
                            </span>
                          </div>

                          <Link
                            href={`/classes/${classId}/assignments/${asg.id}`}
                            className="block font-serif text-xl font-semibold text-[#1B1F2A] transition group-hover:text-[#26418F]"
                          >
                            {asg.title}
                          </Link>

                          {asg.pieceTitle && (
                            <p className="font-serif text-sm italic text-[#5B6272]">
                              Repertoire: {asg.pieceTitle}
                            </p>
                          )}

                          {/* Music-specific specs */}
                          <div className="flex flex-wrap items-center gap-2 pt-1">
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
                                className="inline-flex items-center gap-1.5 rounded-lg border border-[#E6DFD3] bg-[#FAF6EE] px-2.5 py-1 font-mono text-xs font-semibold text-[#8A5B14] transition hover:border-[#C98A2C] hover:bg-[#F5E9D3]"
                              >
                                <Music2 className="h-3.5 w-3.5 text-[#C98A2C]" />
                                Practice at {asg.targetBpm} BPM
                              </button>
                            )}
                            {asg.practiceGoalMins && (
                              <span className="inline-flex items-center gap-1 rounded-lg bg-[#FDFBF7] px-2.5 py-1 font-mono text-xs text-[#5B6272]">
                                <Clock className="h-3.5 w-3.5" />
                                Goal {asg.practiceGoalMins} min
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Right Status & Action */}
                      <div className="flex flex-wrap items-center justify-between gap-3 sm:flex-col sm:items-end">
                        {isTeacher ? (
                          <div className="flex items-center gap-2">
                            <span className="rounded-full bg-[#F5F0E6] px-3 py-1 font-mono text-xs font-semibold text-[#1B1F2A]">
                              {asg.turnedInCount}/{asg.totalStudents} turned in
                            </span>
                            {asg.needsReviewCount > 0 && (
                              <span className="rounded-full bg-[#C98A2C]/15 px-2.5 py-1 text-xs font-semibold text-[#8A5B14]">
                                {asg.needsReviewCount} to grade
                              </span>
                            )}
                          </div>
                        ) : asg.mySubmission?.status === "graded" ? (
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#245347]/12 px-3 py-1 font-mono text-xs font-semibold text-[#245347]">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Graded {asg.mySubmission.grade}/{asg.points}
                          </span>
                        ) : asg.mySubmission?.status === "turned_in" ? (
                          <span className="rounded-full bg-[#26418F]/12 px-3 py-1 text-xs font-semibold text-[#26418F]">
                            Turned In
                          </span>
                        ) : (
                          <span className="rounded-full bg-[#EFE9DD] px-3 py-1 text-xs font-semibold text-[#5B6272]">
                            Assigned
                          </span>
                        )}

                        <div className="flex items-center gap-2">
                          {isTeacher && (
                            <button
                              type="button"
                              onClick={() => handleDelete(asg.id)}
                              title="Delete assignment"
                              className="rounded-lg p-1.5 text-[#8E95A4] hover:bg-[#8C2D3B]/10 hover:text-[#8C2D3B]"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          )}
                          <Link
                            href={`/classes/${classId}/assignments/${asg.id}`}
                            className="inline-flex items-center gap-1 rounded-xl border border-[#E6DFD3] bg-[#FDFBF7] px-3.5 py-1.5 text-xs font-semibold text-[#26418F] transition hover:border-[#26418F] hover:bg-[#26418F] hover:text-white"
                          >
                            {isTeacher ? "Open & Grade" : "Open Assignment"}
                            <ArrowRight className="h-3.5 w-3.5" />
                          </Link>
                        </div>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}

      {/* Create Music Assignment Modal */}
      {createOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1B1F2A]/50 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="create-assignment-title"
        >
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[#E6DFD3] bg-[#FDFBF7] shadow-2xl">
            <div className="sticky top-0 flex items-center justify-between border-b border-[#E6DFD3] bg-white px-6 py-4">
              <div>
                <h2
                  id="create-assignment-title"
                  className="font-serif text-xl font-semibold text-[#1B1F2A]"
                >
                  Create Music Assignment
                </h2>
                <p className="text-xs text-[#5B6272]">
                  Attach repertoire tempo targets, practice minute goals, or a theory quiz.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                aria-label="Close modal"
                className="rounded-lg p-1.5 text-[#5B6272] hover:bg-[#F5F0E6]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleCreateAssignment} className="space-y-4 p-6">
              <div>
                <label
                  htmlFor="asg-title"
                  className="mb-1 block text-xs font-semibold uppercase tracking-wider text-[#5B6272]"
                >
                  Assignment Title *
                </label>
                <input
                  id="asg-title"
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Debussy Arabesque No. 1 — Bars 1–32"
                  className="w-full rounded-xl border border-[#E6DFD3] bg-white px-3.5 py-2.5 text-sm text-[#1B1F2A]"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label
                    htmlFor="asg-type"
                    className="mb-1 block text-xs font-semibold uppercase tracking-wider text-[#5B6272]"
                  >
                    Type
                  </label>
                  <select
                    id="asg-type"
                    value={type}
                    onChange={(e) => setType(e.target.value as AssignmentType)}
                    className="w-full rounded-xl border border-[#E6DFD3] bg-white px-3 py-2 text-sm text-[#1B1F2A]"
                  >
                    <option value="PRACTICE_LOG">Practice Log</option>
                    <option value="THEORY_QUIZ">Theory Quiz</option>
                    <option value="ESSAY">Listening Essay</option>
                    <option value="SHORT_ANSWER">Harmony Study</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="asg-topic"
                    className="mb-1 block text-xs font-semibold uppercase tracking-wider text-[#5B6272]"
                  >
                    Topic
                  </label>
                  <input
                    id="asg-topic"
                    list="conservatory-topics"
                    value={topic}
                    onChange={(e) => setTopic(e.target.value)}
                    className="w-full rounded-xl border border-[#E6DFD3] bg-white px-3 py-2 text-sm text-[#1B1F2A]"
                  />
                  <datalist id="conservatory-topics">
                    {DEFAULT_TOPICS.map((t) => (
                      <option key={t} value={t} />
                    ))}
                  </datalist>
                </div>

                <div>
                  <label
                    htmlFor="asg-points"
                    className="mb-1 block text-xs font-semibold uppercase tracking-wider text-[#5B6272]"
                  >
                    Points
                  </label>
                  <input
                    id="asg-points"
                    type="number"
                    min={1}
                    max={1000}
                    value={points}
                    onChange={(e) => setPoints(e.target.value)}
                    className="w-full rounded-xl border border-[#E6DFD3] bg-white px-3 py-2 font-mono text-sm text-[#1B1F2A]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label
                    htmlFor="asg-piece"
                    className="mb-1 block text-xs font-semibold uppercase tracking-wider text-[#5B6272]"
                  >
                    Repertoire Piece
                  </label>
                  <input
                    id="asg-piece"
                    type="text"
                    value={pieceTitle}
                    onChange={(e) => setPieceTitle(e.target.value)}
                    placeholder="e.g. Deux Arabesques, L. 66"
                    className="w-full rounded-xl border border-[#E6DFD3] bg-white px-3 py-2 text-sm text-[#1B1F2A]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="asg-bpm"
                    className="mb-1 block text-xs font-semibold uppercase tracking-wider text-[#5B6272]"
                  >
                    Target BPM
                  </label>
                  <input
                    id="asg-bpm"
                    type="number"
                    min={30}
                    max={240}
                    value={targetBpm}
                    onChange={(e) => setTargetBpm(e.target.value)}
                    placeholder="92"
                    className="w-full rounded-xl border border-[#E6DFD3] bg-white px-3 py-2 font-mono text-sm text-[#1B1F2A]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="asg-goal"
                    className="mb-1 block text-xs font-semibold uppercase tracking-wider text-[#5B6272]"
                  >
                    Practice Goal (min)
                  </label>
                  <input
                    id="asg-goal"
                    type="number"
                    min={5}
                    max={240}
                    value={practiceGoalMins}
                    onChange={(e) => setPracticeGoalMins(e.target.value)}
                    placeholder="45"
                    className="w-full rounded-xl border border-[#E6DFD3] bg-white px-3 py-2 font-mono text-sm text-[#1B1F2A]"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="asg-due"
                  className="mb-1 block text-xs font-semibold uppercase tracking-wider text-[#5B6272]"
                >
                  Due Date
                </label>
                <input
                  id="asg-due"
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className="w-full rounded-xl border border-[#E6DFD3] bg-white px-3.5 py-2 text-sm text-[#1B1F2A]"
                />
              </div>

              <div>
                <label
                  htmlFor="asg-instructions"
                  className="mb-1 block text-xs font-semibold uppercase tracking-wider text-[#5B6272]"
                >
                  Musical Directions & Practice Notes
                </label>
                <textarea
                  id="asg-instructions"
                  rows={3}
                  value={instructions}
                  onChange={(e) => setInstructions(e.target.value)}
                  placeholder="Describe phrasing focus, pedaling notes, tempo progression, and submission expectations..."
                  className="w-full rounded-xl border border-[#E6DFD3] bg-white px-3.5 py-2.5 text-sm text-[#1B1F2A]"
                />
              </div>

              {/* Optional Interactive Quiz Question Builder */}
              {type === "THEORY_QUIZ" && (
                <div className="space-y-3 rounded-xl border border-[#E6DFD3] bg-[#F5F0E6]/75 p-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold uppercase tracking-wider text-[#1B1F2A]">
                      Theory Quiz Questions ({quizQuestions.length})
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setQuizQuestions((prev) => [
                          ...prev,
                          {
                            id: `q${prev.length + 1}`,
                            prompt: "",
                            options: ["Option A", "Option B", "Option C", "Option D"],
                            correctIndex: 0,
                          },
                        ])
                      }
                      className="text-xs font-semibold text-[#26418F] hover:underline"
                    >
                      + Add Question
                    </button>
                  </div>

                  {quizQuestions.map((q, qIdx) => (
                    <div
                      key={q.id}
                      className="space-y-2 rounded-xl border border-[#E6DFD3] bg-white p-3"
                    >
                      <input
                        type="text"
                        required
                        value={q.prompt}
                        onChange={(e) =>
                          setQuizQuestions((prev) =>
                            prev.map((item, idx) =>
                              idx === qIdx ? { ...item, prompt: e.target.value } : item
                            )
                          )
                        }
                        placeholder={`Question ${qIdx + 1} prompt`}
                        className="w-full rounded-lg border border-[#E6DFD3] px-2.5 py-1.5 text-xs text-[#1B1F2A]"
                      />
                      <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                        {q.options.map((opt, oIdx) => (
                          <div key={oIdx} className="flex items-center gap-1.5">
                            <input
                              type="radio"
                              name={`correct-${q.id}`}
                              checked={q.correctIndex === oIdx}
                              onChange={() =>
                                setQuizQuestions((prev) =>
                                  prev.map((item, idx) =>
                                    idx === qIdx
                                      ? { ...item, correctIndex: oIdx }
                                      : item
                                  )
                                )
                              }
                            />
                            <input
                              type="text"
                              required
                              value={opt}
                              onChange={(e) =>
                                setQuizQuestions((prev) =>
                                  prev.map((item, idx) =>
                                    idx === qIdx
                                      ? {
                                          ...item,
                                          options: item.options.map((o, i) =>
                                            i === oIdx ? e.target.value : o
                                          ),
                                        }
                                      : item
                                  )
                                )
                              }
                              className="w-full rounded-lg border border-[#E6DFD3] px-2 py-1 text-xs"
                            />
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {error && (
                <p className="rounded-lg bg-[#8C2D3B]/10 px-3 py-2 text-xs font-medium text-[#8C2D3B]">
                  {error}
                </p>
              )}

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  className="rounded-xl border border-[#E6DFD3] bg-white px-4 py-2 text-sm font-medium text-[#5B6272]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-xl bg-[#26418F] px-5 py-2 text-sm font-semibold text-white hover:bg-[#1B2E66] disabled:opacity-60"
                >
                  {submitting ? "Publishing..." : "Publish Assignment"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
