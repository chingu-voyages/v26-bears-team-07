import {
  pgTable,
  text,
  integer,
  boolean,
  timestamp,
  jsonb,
  uniqueIndex,
} from "drizzle-orm/pg-core";

export interface QuizQuestion {
  id: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation?: string;
}

export type BannerTheme = "indigo" | "forest" | "burgundy" | "brass";
export type UserRole = "teacher" | "student";
export type AssignmentType =
  | "PRACTICE_LOG"
  | "THEORY_QUIZ"
  | "ESSAY"
  | "SHORT_ANSWER";
export type SubmissionStatus = "assigned" | "turned_in" | "graded";

export const users = pgTable("users", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  roleDefault: text("role_default").$type<UserRole>().notNull().default("student"),
  instrument: text("instrument").notNull().default("Piano"),
  avatarColor: text("avatar_color").notNull().default("#26418F"),
  isDemo: boolean("is_demo").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const classes = pgTable("classes", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  section: text("section").notNull().default(""),
  subject: text("subject").notNull().default("Music"),
  room: text("room").notNull().default(""),
  description: text("description").notNull().default(""),
  inviteCode: text("invite_code").notNull().unique(),
  bannerTheme: text("banner_theme").$type<BannerTheme>().notNull().default("indigo"),
  archived: boolean("archived").notNull().default(false),
  ownerId: text("owner_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const enrollments = pgTable(
  "enrollments",
  {
    id: text("id").primaryKey(),
    classId: text("class_id")
      .notNull()
      .references(() => classes.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    role: text("role").$type<UserRole>().notNull().default("student"),
    joinedAt: timestamp("joined_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [uniqueIndex("enrollments_class_user_uidx").on(table.classId, table.userId)]
);

export const announcements = pgTable("announcements", {
  id: text("id").primaryKey(),
  classId: text("class_id")
    .notNull()
    .references(() => classes.id, { onDelete: "cascade" }),
  authorId: text("author_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  body: text("body").notNull(),
  pinned: boolean("pinned").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const announcementComments = pgTable("announcement_comments", {
  id: text("id").primaryKey(),
  announcementId: text("announcement_id")
    .notNull()
    .references(() => announcements.id, { onDelete: "cascade" }),
  authorId: text("author_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  body: text("body").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const assignments = pgTable("assignments", {
  id: text("id").primaryKey(),
  classId: text("class_id")
    .notNull()
    .references(() => classes.id, { onDelete: "cascade" }),
  creatorId: text("creator_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  instructions: text("instructions").notNull().default(""),
  topic: text("topic").notNull().default("Repertoire"),
  type: text("type").$type<AssignmentType>().notNull().default("PRACTICE_LOG"),
  points: integer("points").notNull().default(100),
  dueDate: timestamp("due_date", { withTimezone: true }),
  pieceTitle: text("piece_title"),
  targetBpm: integer("target_bpm"),
  practiceGoalMins: integer("practice_goal_mins"),
  quizJson: jsonb("quiz_json").$type<QuizQuestion[] | null>(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const submissions = pgTable(
  "submissions",
  {
    id: text("id").primaryKey(),
    assignmentId: text("assignment_id")
      .notNull()
      .references(() => assignments.id, { onDelete: "cascade" }),
    studentId: text("student_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    responseText: text("response_text").notNull().default(""),
    quizAnswersJson: jsonb("quiz_answers_json").$type<Record<string, number> | null>(),
    practiceMinutes: integer("practice_minutes").notNull().default(0),
    achievedBpm: integer("achieved_bpm"),
    status: text("status").$type<SubmissionStatus>().notNull().default("assigned"),
    grade: integer("grade"),
    teacherFeedback: text("teacher_feedback"),
    submittedAt: timestamp("submitted_at", { withTimezone: true }),
    gradedAt: timestamp("graded_at", { withTimezone: true }),
  },
  (table) => [
    uniqueIndex("submissions_assignment_student_uidx").on(
      table.assignmentId,
      table.studentId
    ),
  ]
);

export const assignmentComments = pgTable("assignment_comments", {
  id: text("id").primaryKey(),
  assignmentId: text("assignment_id")
    .notNull()
    .references(() => assignments.id, { onDelete: "cascade" }),
  authorId: text("author_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  body: text("body").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const practiceLogs = pgTable("practice_logs", {
  id: text("id").primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  classId: text("class_id").references(() => classes.id, { onDelete: "set null" }),
  assignmentId: text("assignment_id").references(() => assignments.id, {
    onDelete: "set null",
  }),
  durationMinutes: integer("duration_minutes").notNull(),
  bpm: integer("bpm"),
  notes: text("notes").notNull().default(""),
  loggedAt: timestamp("logged_at", { withTimezone: true }).notNull().defaultNow(),
});

export type UserRecord = typeof users.$inferSelect;
export type ClassRecord = typeof classes.$inferSelect;
export type EnrollmentRecord = typeof enrollments.$inferSelect;
export type AnnouncementRecord = typeof announcements.$inferSelect;
export type AnnouncementCommentRecord = typeof announcementComments.$inferSelect;
export type AssignmentRecord = typeof assignments.$inferSelect;
export type SubmissionRecord = typeof submissions.$inferSelect;
export type AssignmentCommentRecord = typeof assignmentComments.$inferSelect;
export type PracticeLogRecord = typeof practiceLogs.$inferSelect;
