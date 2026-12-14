import { and, asc, desc, eq, inArray, sql } from "drizzle-orm";
import { getDb } from "@/db";
import {
  users,
  classes,
  enrollments,
  announcements,
  announcementComments,
  assignments,
  submissions,
  assignmentComments,
  practiceLogs,
  type BannerTheme,
  type UserRole,
  type AssignmentType,
  type SubmissionStatus,
  type QuizQuestion,
} from "@/db/schema";

export interface DashboardClassItem {
  id: string;
  name: string;
  section: string;
  subject: string;
  room: string;
  description: string;
  inviteCode: string;
  bannerTheme: BannerTheme;
  archived: boolean;
  ownerId: string;
  ownerName: string;
  ownerColor: string;
  userRole: UserRole;
  studentCount: number;
  assignmentCount: number;
  pendingReviewCount: number;
  nextAssignment: {
    id: string;
    title: string;
    dueDate: string | null;
    targetBpm: number | null;
  } | null;
}

export interface UpcomingItem {
  assignmentId: string;
  classId: string;
  className: string;
  bannerTheme: BannerTheme;
  title: string;
  topic: string;
  type: AssignmentType;
  dueDate: string | null;
  points: number;
  targetBpm: number | null;
  pieceTitle: string | null;
  status: SubmissionStatus | "needs_review";
  grade: number | null;
  turnedInCount?: number;
}

export async function getDashboardData(userId: string) {
  const db = getDb();

  const userEnrollments = await db
    .select({
      classId: enrollments.classId,
      role: enrollments.role,
    })
    .from(enrollments)
    .where(eq(enrollments.userId, userId));

  const classIds = userEnrollments.map((e) => e.classId);
  const roleByClass = new Map<string, UserRole>(
    userEnrollments.map((e) => [e.classId, e.role])
  );

  let classItems: DashboardClassItem[] = [];
  let upcoming: UpcomingItem[] = [];

  if (classIds.length > 0) {
    const classRows = await db
      .select({
        id: classes.id,
        name: classes.name,
        section: classes.section,
        subject: classes.subject,
        room: classes.room,
        description: classes.description,
        inviteCode: classes.inviteCode,
        bannerTheme: classes.bannerTheme,
        archived: classes.archived,
        ownerId: classes.ownerId,
        createdAt: classes.createdAt,
        ownerName: users.name,
        ownerColor: users.avatarColor,
      })
      .from(classes)
      .innerJoin(users, eq(classes.ownerId, users.id))
      .where(inArray(classes.id, classIds))
      .orderBy(desc(classes.createdAt));

    const allClassEnrollments = await db
      .select({
        classId: enrollments.classId,
        role: enrollments.role,
      })
      .from(enrollments)
      .where(inArray(enrollments.classId, classIds));

    const classAssignments = await db
      .select()
      .from(assignments)
      .where(inArray(assignments.classId, classIds))
      .orderBy(asc(assignments.dueDate), desc(assignments.createdAt));

    const assignmentIds = classAssignments.map((a) => a.id);
    const allSubs =
      assignmentIds.length > 0
        ? await db
            .select()
            .from(submissions)
            .where(inArray(submissions.assignmentId, assignmentIds))
        : [];

    const studentCountByClass = new Map<string, number>();
    for (const enr of allClassEnrollments) {
      if (enr.role === "student") {
        studentCountByClass.set(
          enr.classId,
          (studentCountByClass.get(enr.classId) ?? 0) + 1
        );
      }
    }

    const subsByAssignment = new Map<string, typeof allSubs>();
    for (const s of allSubs) {
      const list = subsByAssignment.get(s.assignmentId) ?? [];
      list.push(s);
      subsByAssignment.set(s.assignmentId, list);
    }

    const classMap = new Map(classRows.map((c) => [c.id, c]));

    classItems = classRows.map((c) => {
      const role = roleByClass.get(c.id) ?? "student";
      const cAssignments = classAssignments.filter((a) => a.classId === c.id);
      const pendingReviewCount = cAssignments.reduce((acc, a) => {
        const subs = subsByAssignment.get(a.id) ?? [];
        return acc + subs.filter((s) => s.status === "turned_in").length;
      }, 0);

      const now = Date.now();
      const next =
        cAssignments.find(
          (a) => a.dueDate && a.dueDate.getTime() >= now - 86400000
        ) ?? cAssignments[0];

      return {
        id: c.id,
        name: c.name,
        section: c.section,
        subject: c.subject,
        room: c.room,
        description: c.description,
        inviteCode: c.inviteCode,
        bannerTheme: c.bannerTheme,
        archived: c.archived,
        ownerId: c.ownerId,
        ownerName: c.ownerName,
        ownerColor: c.ownerColor,
        userRole: role,
        studentCount: studentCountByClass.get(c.id) ?? 0,
        assignmentCount: cAssignments.length,
        pendingReviewCount,
        nextAssignment: next
          ? {
              id: next.id,
              title: next.title,
              dueDate: next.dueDate ? next.dueDate.toISOString() : null,
              targetBpm: next.targetBpm,
            }
          : null,
      };
    });

    upcoming = classAssignments
      .filter((a) => !classMap.get(a.classId)?.archived)
      .map((a) => {
        const cls = classMap.get(a.classId)!;
        const role = roleByClass.get(a.classId) ?? "student";
        const subs = subsByAssignment.get(a.id) ?? [];
        const mySub = subs.find((s) => s.studentId === userId);
        const turnedInCount = subs.filter((s) => s.status === "turned_in").length;

        return {
          assignmentId: a.id,
          classId: a.classId,
          className: cls.name,
          bannerTheme: cls.bannerTheme,
          title: a.title,
          topic: a.topic,
          type: a.type,
          dueDate: a.dueDate ? a.dueDate.toISOString() : null,
          points: a.points,
          targetBpm: a.targetBpm,
          pieceTitle: a.pieceTitle,
          status:
            role === "teacher" && turnedInCount > 0
              ? ("needs_review" as const)
              : (mySub?.status ?? ("assigned" as const)),
          grade: mySub?.grade ?? null,
          turnedInCount,
        };
      })
      .slice(0, 8);
  }

  // Weekly practice minutes for active user
  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
  const recentLogs = await db
    .select({
      id: practiceLogs.id,
      durationMinutes: practiceLogs.durationMinutes,
      bpm: practiceLogs.bpm,
      notes: practiceLogs.notes,
      loggedAt: practiceLogs.loggedAt,
      classId: practiceLogs.classId,
      assignmentId: practiceLogs.assignmentId,
    })
    .from(practiceLogs)
    .where(eq(practiceLogs.userId, userId))
    .orderBy(desc(practiceLogs.loggedAt))
    .limit(12);

  const weeklyPracticeMinutes = recentLogs
    .filter((l) => l.loggedAt.getTime() >= sevenDaysAgo.getTime())
    .reduce((sum, l) => sum + l.durationMinutes, 0);

  // Discoverable classes not yet joined (handy hint for invite-code testing!)
  const allActiveClasses = await db
    .select({
      id: classes.id,
      name: classes.name,
      inviteCode: classes.inviteCode,
      subject: classes.subject,
    })
    .from(classes)
    .where(eq(classes.archived, false));

  const discoverableClasses = allActiveClasses.filter(
    (c) => !classIds.includes(c.id)
  );

  return {
    classes: classItems,
    upcoming,
    weeklyPracticeMinutes,
    recentLogs: recentLogs.map((l) => ({
      ...l,
      loggedAt: l.loggedAt.toISOString(),
    })),
    discoverableClasses,
  };
}

export async function getClassContext(classId: string, userId: string) {
  const db = getDb();

  const rows = await db
    .select({
      id: classes.id,
      name: classes.name,
      section: classes.section,
      subject: classes.subject,
      room: classes.room,
      description: classes.description,
      inviteCode: classes.inviteCode,
      bannerTheme: classes.bannerTheme,
      archived: classes.archived,
      ownerId: classes.ownerId,
      ownerName: users.name,
    })
    .from(classes)
    .innerJoin(users, eq(classes.ownerId, users.id))
    .where(eq(classes.id, classId))
    .limit(1);

  const cls = rows[0];
  if (!cls) return null;

  const [enr] = await db
    .select({ role: enrollments.role })
    .from(enrollments)
    .where(and(eq(enrollments.classId, classId), eq(enrollments.userId, userId)))
    .limit(1);

  const countRes = await db
    .select({
      role: enrollments.role,
      count: sql<number>`count(*)::int`,
    })
    .from(enrollments)
    .where(eq(enrollments.classId, classId))
    .groupBy(enrollments.role);

  const studentCount =
    countRes.find((r) => r.role === "student")?.count ?? 0;
  const teacherCount =
    countRes.find((r) => r.role === "teacher")?.count ?? 0;

  return {
    ...cls,
    userRole: (enr?.role ?? (cls.ownerId === userId ? "teacher" : null)) as UserRole | null,
    isEnrolled: Boolean(enr),
    studentCount,
    teacherCount,
  };
}

export async function getClassStreamData(classId: string) {
  const db = getDb();

  const annRows = await db
    .select({
      id: announcements.id,
      body: announcements.body,
      pinned: announcements.pinned,
      createdAt: announcements.createdAt,
      authorId: users.id,
      authorName: users.name,
      authorColor: users.avatarColor,
      authorRole: users.roleDefault,
    })
    .from(announcements)
    .innerJoin(users, eq(announcements.authorId, users.id))
    .where(eq(announcements.classId, classId))
    .orderBy(desc(announcements.pinned), desc(announcements.createdAt));

  const annIds = annRows.map((a) => a.id);
  const commentRows =
    annIds.length > 0
      ? await db
          .select({
            id: announcementComments.id,
            announcementId: announcementComments.announcementId,
            body: announcementComments.body,
            createdAt: announcementComments.createdAt,
            authorId: users.id,
            authorName: users.name,
            authorColor: users.avatarColor,
          })
          .from(announcementComments)
          .innerJoin(users, eq(announcementComments.authorId, users.id))
          .where(inArray(announcementComments.announcementId, annIds))
          .orderBy(asc(announcementComments.createdAt))
      : [];

  const commentsByAnn = new Map<string, typeof commentRows>();
  for (const c of commentRows) {
    const arr = commentsByAnn.get(c.announcementId) ?? [];
    arr.push(c);
    commentsByAnn.set(c.announcementId, arr);
  }

  const upcomingAssignments = await db
    .select()
    .from(assignments)
    .where(eq(assignments.classId, classId))
    .orderBy(asc(assignments.dueDate), desc(assignments.createdAt))
    .limit(5);

  return {
    announcements: annRows.map((a) => ({
      ...a,
      createdAt: a.createdAt.toISOString(),
      comments: (commentsByAnn.get(a.id) ?? []).map((c) => ({
        ...c,
        createdAt: c.createdAt.toISOString(),
      })),
    })),
    upcomingAssignments: upcomingAssignments.map((a) => ({
      id: a.id,
      title: a.title,
      topic: a.topic,
      type: a.type,
      points: a.points,
      dueDate: a.dueDate ? a.dueDate.toISOString() : null,
      targetBpm: a.targetBpm,
      pieceTitle: a.pieceTitle,
    })),
  };
}

export async function getClassworkData(classId: string, userId: string) {
  const db = getDb();

  const asgRows = await db
    .select()
    .from(assignments)
    .where(eq(assignments.classId, classId))
    .orderBy(asc(assignments.dueDate), desc(assignments.createdAt));

  const asgIds = asgRows.map((a) => a.id);
  const subRows =
    asgIds.length > 0
      ? await db
          .select()
          .from(submissions)
          .where(inArray(submissions.assignmentId, asgIds))
      : [];

  const studentEnr = await db
    .select({ userId: enrollments.userId })
    .from(enrollments)
    .where(and(eq(enrollments.classId, classId), eq(enrollments.role, "student")));

  const totalStudents = studentEnr.length;

  return asgRows.map((a) => {
    const subs = subRows.filter((s) => s.assignmentId === a.id);
    const mySub = subs.find((s) => s.studentId === userId);
    const turnedInCount = subs.filter(
      (s) => s.status === "turned_in" || s.status === "graded"
    ).length;
    const gradedCount = subs.filter((s) => s.status === "graded").length;
    const needsReviewCount = subs.filter((s) => s.status === "turned_in").length;

    return {
      id: a.id,
      classId: a.classId,
      title: a.title,
      instructions: a.instructions,
      topic: a.topic,
      type: a.type,
      points: a.points,
      dueDate: a.dueDate ? a.dueDate.toISOString() : null,
      pieceTitle: a.pieceTitle,
      targetBpm: a.targetBpm,
      practiceGoalMins: a.practiceGoalMins,
      createdAt: a.createdAt.toISOString(),
      totalStudents,
      turnedInCount,
      gradedCount,
      needsReviewCount,
      mySubmission: mySub
        ? {
            status: mySub.status,
            grade: mySub.grade,
            practiceMinutes: mySub.practiceMinutes,
            achievedBpm: mySub.achievedBpm,
          }
        : null,
    };
  });
}

export async function getAssignmentDetailData(
  classId: string,
  assignmentId: string,
  userId: string
) {
  const db = getDb();

  const [asg] = await db
    .select({
      id: assignments.id,
      classId: assignments.classId,
      title: assignments.title,
      instructions: assignments.instructions,
      topic: assignments.topic,
      type: assignments.type,
      points: assignments.points,
      dueDate: assignments.dueDate,
      pieceTitle: assignments.pieceTitle,
      targetBpm: assignments.targetBpm,
      practiceGoalMins: assignments.practiceGoalMins,
      quizJson: assignments.quizJson,
      createdAt: assignments.createdAt,
      creatorName: users.name,
    })
    .from(assignments)
    .innerJoin(users, eq(assignments.creatorId, users.id))
    .where(and(eq(assignments.id, assignmentId), eq(assignments.classId, classId)))
    .limit(1);

  if (!asg) return null;

  const enrolledStudents = await db
    .select({
      id: users.id,
      name: users.name,
      email: users.email,
      instrument: users.instrument,
      avatarColor: users.avatarColor,
    })
    .from(enrollments)
    .innerJoin(users, eq(enrollments.userId, users.id))
    .where(and(eq(enrollments.classId, classId), eq(enrollments.role, "student")))
    .orderBy(asc(users.name));

  const subRows = await db
    .select()
    .from(submissions)
    .where(eq(submissions.assignmentId, assignmentId));

  const subByStudent = new Map(subRows.map((s) => [s.studentId, s]));

  const studentRosterSubmissions = enrolledStudents.map((stu) => {
    const sub = subByStudent.get(stu.id);
    return {
      student: stu,
      submission: sub
        ? {
            id: sub.id,
            responseText: sub.responseText,
            quizAnswersJson: sub.quizAnswersJson,
            practiceMinutes: sub.practiceMinutes,
            achievedBpm: sub.achievedBpm,
            status: sub.status,
            grade: sub.grade,
            teacherFeedback: sub.teacherFeedback,
            submittedAt: sub.submittedAt ? sub.submittedAt.toISOString() : null,
            gradedAt: sub.gradedAt ? sub.gradedAt.toISOString() : null,
          }
        : null,
    };
  });

  const mySub = subByStudent.get(userId) ?? null;

  const comments = await db
    .select({
      id: assignmentComments.id,
      body: assignmentComments.body,
      createdAt: assignmentComments.createdAt,
      authorId: users.id,
      authorName: users.name,
      authorColor: users.avatarColor,
      authorRole: users.roleDefault,
    })
    .from(assignmentComments)
    .innerJoin(users, eq(assignmentComments.authorId, users.id))
    .where(eq(assignmentComments.assignmentId, assignmentId))
    .orderBy(asc(assignmentComments.createdAt));

  return {
    assignment: {
      ...asg,
      dueDate: asg.dueDate ? asg.dueDate.toISOString() : null,
      createdAt: asg.createdAt.toISOString(),
      quizJson: (asg.quizJson ?? null) as QuizQuestion[] | null,
    },
    mySubmission: mySub
      ? {
          id: mySub.id,
          responseText: mySub.responseText,
          quizAnswersJson: mySub.quizAnswersJson,
          practiceMinutes: mySub.practiceMinutes,
          achievedBpm: mySub.achievedBpm,
          status: mySub.status,
          grade: mySub.grade,
          teacherFeedback: mySub.teacherFeedback,
          submittedAt: mySub.submittedAt ? mySub.submittedAt.toISOString() : null,
          gradedAt: mySub.gradedAt ? mySub.gradedAt.toISOString() : null,
        }
      : null,
    studentRosterSubmissions,
    comments: comments.map((c) => ({
      ...c,
      createdAt: c.createdAt.toISOString(),
    })),
  };
}

export async function getGradebookData(classId: string) {
  const db = getDb();

  const students = await db
    .select({
      id: users.id,
      name: users.name,
      email: users.email,
      instrument: users.instrument,
      avatarColor: users.avatarColor,
    })
    .from(enrollments)
    .innerJoin(users, eq(enrollments.userId, users.id))
    .where(and(eq(enrollments.classId, classId), eq(enrollments.role, "student")))
    .orderBy(asc(users.name));

  const asgs = await db
    .select()
    .from(assignments)
    .where(eq(assignments.classId, classId))
    .orderBy(asc(assignments.dueDate), asc(assignments.createdAt));

  const asgIds = asgs.map((a) => a.id);
  const subs =
    asgIds.length > 0
      ? await db
          .select()
          .from(submissions)
          .where(inArray(submissions.assignmentId, asgIds))
      : [];

  return {
    students,
    assignments: asgs.map((a) => ({
      id: a.id,
      title: a.title,
      topic: a.topic,
      type: a.type,
      points: a.points,
      dueDate: a.dueDate ? a.dueDate.toISOString() : null,
      targetBpm: a.targetBpm,
    })),
    submissions: subs.map((s) => ({
      id: s.id,
      assignmentId: s.assignmentId,
      studentId: s.studentId,
      responseText: s.responseText,
      practiceMinutes: s.practiceMinutes,
      achievedBpm: s.achievedBpm,
      status: s.status,
      grade: s.grade,
      teacherFeedback: s.teacherFeedback,
      submittedAt: s.submittedAt ? s.submittedAt.toISOString() : null,
      gradedAt: s.gradedAt ? s.gradedAt.toISOString() : null,
    })),
  };
}

export async function getPeopleData(classId: string) {
  const db = getDb();

  const roster = await db
    .select({
      enrollmentId: enrollments.id,
      role: enrollments.role,
      joinedAt: enrollments.joinedAt,
      userId: users.id,
      name: users.name,
      email: users.email,
      instrument: users.instrument,
      avatarColor: users.avatarColor,
    })
    .from(enrollments)
    .innerJoin(users, eq(enrollments.userId, users.id))
    .where(eq(enrollments.classId, classId))
    .orderBy(asc(users.name));

  return {
    teachers: roster
      .filter((r) => r.role === "teacher")
      .map((r) => ({ ...r, joinedAt: r.joinedAt.toISOString() })),
    students: roster
      .filter((r) => r.role === "student")
      .map((r) => ({ ...r, joinedAt: r.joinedAt.toISOString() })),
  };
}

export async function getCalendarData(userId: string) {
  const db = getDb();

  const userEnrollments = await db
    .select({ classId: enrollments.classId, role: enrollments.role })
    .from(enrollments)
    .where(eq(enrollments.userId, userId));

  const classIds = userEnrollments.map((e) => e.classId);
  if (classIds.length === 0) return { events: [], classes: [] };

  const classRows = await db
    .select({
      id: classes.id,
      name: classes.name,
      bannerTheme: classes.bannerTheme,
      room: classes.room,
    })
    .from(classes)
    .where(and(inArray(classes.id, classIds), eq(classes.archived, false)));

  const classMap = new Map(classRows.map((c) => [c.id, c]));

  const asgRows = await db
    .select()
    .from(assignments)
    .where(inArray(assignments.classId, classIds))
    .orderBy(asc(assignments.dueDate));

  const asgIds = asgRows.map((a) => a.id);
  const mySubs =
    asgIds.length > 0
      ? await db
          .select()
          .from(submissions)
          .where(
            and(
              inArray(submissions.assignmentId, asgIds),
              eq(submissions.studentId, userId)
            )
          )
      : [];

  const subByAsg = new Map(mySubs.map((s) => [s.assignmentId, s]));

  return {
    classes: classRows,
    events: asgRows
      .filter((a) => a.dueDate !== null && classMap.has(a.classId))
      .map((a) => {
        const cls = classMap.get(a.classId)!;
        const sub = subByAsg.get(a.id);
        return {
          id: a.id,
          classId: a.classId,
          className: cls.name,
          bannerTheme: cls.bannerTheme,
          room: cls.room,
          title: a.title,
          topic: a.topic,
          type: a.type,
          points: a.points,
          pieceTitle: a.pieceTitle,
          targetBpm: a.targetBpm,
          dueDate: a.dueDate!.toISOString(),
          status: sub?.status ?? "assigned",
          grade: sub?.grade ?? null,
        };
      }),
  };
}
