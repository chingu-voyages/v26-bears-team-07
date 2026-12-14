import bcrypt from "bcryptjs";
import { getDb } from "./index";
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
  type QuizQuestion,
} from "./schema";

try {
  process.loadEnvFile(".env.local");
} catch {
  // Environment already loaded externally
}

function relativeDate(daysOffset: number, hours = 17, minutes = 0): Date {
  const d = new Date();
  d.setDate(d.getDate() + daysOffset);
  d.setHours(hours, minutes, 0, 0);
  return d;
}

const HARMONIC_MINOR_QUIZ: QuizQuestion[] = [
  {
    id: "q1",
    prompt:
      "Which scale degree is raised by a semitone in the E harmonic minor scale compared to E natural minor?",
    options: [
      "The 6th degree (C♯)",
      "The 7th degree (D♯)",
      "Both the 6th and 7th degrees (C♯ and D♯)",
      "The 4th degree (A♯)",
    ],
    correctIndex: 1,
    explanation:
      "Harmonic minor raises only the 7th scale degree to create a strong leading tone (D♯ → E) for dominant V chords.",
  },
  {
    id: "q2",
    prompt:
      "In root-position voice leading, what cadence ends a phrase on the dominant (V) chord, creating an open, questioning feeling?",
    options: [
      "Perfect Authentic Cadence (PAC)",
      "Plagal Cadence (IV → I)",
      "Half Cadence (ending on V)",
      "Deceptive Cadence (V → vi)",
    ],
    correctIndex: 2,
    explanation:
      "A Half Cadence rests temporarily on the dominant (V), leaving harmonic tension to be resolved in the answering phrase.",
  },
  {
    id: "q3",
    prompt:
      "In Chopin's Prelude in E Minor (Op. 28 No. 4), what harmonic device drives the descending left-hand chord progression?",
    options: [
      "Parallel fifths in organum style",
      "Chromatic voice leading with suspended inner tones",
      "Twelve-tone serial rows",
      "Strict diatonic circle-of-fifths sequences",
    ],
    correctIndex: 1,
    explanation:
      "Chopin shifts one inner voice downward by a half-step at a time, creating poignant chromatic suspensions.",
  },
  {
    id: "q4",
    prompt:
      "What chord quality is built on the 7th degree of a harmonic minor scale (vii°)?",
    options: [
      "Major triad",
      "Minor triad",
      "Diminished triad",
      "Augmented triad",
    ],
    correctIndex: 2,
    explanation:
      "Raising the 7th scale degree produces a leading-tone diminished triad (e.g., D♯–F♯–A in E minor).",
  },
];

const INTERVALS_QUIZ: QuizQuestion[] = [
  {
    id: "iq1",
    prompt: "How many semitones span a Major 6th interval (e.g., C up to A)?",
    options: ["7 semitones", "8 semitones", "9 semitones", "10 semitones"],
    correctIndex: 2,
    explanation: "A Major 6th consists of 9 half-steps (e.g., C to A).",
  },
  {
    id: "iq2",
    prompt: "Which major key signature has exactly three flats (B♭, E♭, A♭)?",
    options: ["B♭ Major", "E♭ Major", "A♭ Major", "F Major"],
    correctIndex: 1,
    explanation:
      "E♭ Major carries three flats: B♭, E♭, and A♭ (relative minor: C minor).",
  },
  {
    id: "iq3",
    prompt: "What is the inversion of a Minor 3rd interval?",
    options: ["Major 6th", "Minor 6th", "Perfect 5th", "Augmented 6th"],
    correctIndex: 0,
    explanation:
      "Interval inversions sum to 9 and flip quality: Minor 3rd inverts to Major 6th.",
  },
];

async function seed() {
  const db = getDb();
  const demoPasswordHash = await bcrypt.hash("conservatory2026", 10);

  console.log("Seeding Bear Class conservatory database...");

  // 1. Users
  await db
    .insert(users)
    .values([
      {
        id: "usr_clara",
        name: "Prof. Clara Chen",
        email: "clara@bearclass.edu",
        passwordHash: demoPasswordHash,
        roleDefault: "teacher",
        instrument: "Concert Piano",
        avatarColor: "#26418F",
        isDemo: true,
        createdAt: relativeDate(-60, 9, 0),
      },
      {
        id: "usr_marcus",
        name: "Marcus Rivera",
        email: "marcus@bearclass.edu",
        passwordHash: demoPasswordHash,
        roleDefault: "student",
        instrument: "Piano & Theory",
        avatarColor: "#245347",
        isDemo: true,
        createdAt: relativeDate(-55, 10, 0),
      },
      {
        id: "usr_elena",
        name: "Elena Rostova",
        email: "elena@bearclass.edu",
        passwordHash: demoPasswordHash,
        roleDefault: "student",
        instrument: "Classical Piano",
        avatarColor: "#8C2D3B",
        isDemo: false,
        createdAt: relativeDate(-54, 11, 0),
      },
      {
        id: "usr_devon",
        name: "Devon Brooks",
        email: "devon@bearclass.edu",
        passwordHash: demoPasswordHash,
        roleDefault: "student",
        instrument: "Jazz Piano & Guitar",
        avatarColor: "#C98A2C",
        isDemo: false,
        createdAt: relativeDate(-52, 14, 0),
      },
      {
        id: "usr_hana",
        name: "Hana Takahashi",
        email: "hana@bearclass.edu",
        passwordHash: demoPasswordHash,
        roleDefault: "student",
        instrument: "Cello & Piano",
        avatarColor: "#4F46E5",
        isDemo: false,
        createdAt: relativeDate(-50, 15, 0),
      },
      {
        id: "usr_julian",
        name: "Dr. Julian Vance",
        email: "julian@bearclass.edu",
        passwordHash: demoPasswordHash,
        roleDefault: "teacher",
        instrument: "Jazz Saxophone & Harmony",
        avatarColor: "#245347",
        isDemo: false,
        createdAt: relativeDate(-58, 9, 30),
      },
    ])
    .onConflictDoNothing();

  // 2. Classes
  await db
    .insert(classes)
    .values([
      {
        id: "cls_piano",
        name: "Intermediate Classical Piano",
        section: "Section A",
        subject: "Classical Piano",
        room: "Conservatory Room 204",
        description:
          "Romantic phrasing, pedaling architecture, etude velocity, and recital repertoire for developing concert pianists.",
        inviteCode: "CHOPIN",
        bannerTheme: "indigo",
        ownerId: "usr_clara",
        createdAt: relativeDate(-45, 9, 0),
      },
      {
        id: "cls_jazz",
        name: "Jazz Improvisation & Ear Training",
        section: "Evening Ensemble",
        subject: "Jazz Studies",
        room: "Studio B",
        description:
          "Rootless shell voicings, II–V–I harmonic navigation, active transcription, and modal ensemble interplay.",
        inviteCode: "JAZZ26",
        bannerTheme: "forest",
        ownerId: "usr_clara",
        createdAt: relativeDate(-42, 18, 0),
      },
      {
        id: "cls_theory",
        name: "Music Theory Fundamentals",
        section: "Cohort 2026",
        subject: "Music Theory",
        room: "Room 108",
        description:
          "Four-part Bach chorale voice leading, diatonic harmony, cadence analysis, and sight-singing fluency.",
        inviteCode: "BACH04",
        bannerTheme: "burgundy",
        ownerId: "usr_clara",
        createdAt: relativeDate(-40, 13, 0),
      },
    ])
    .onConflictDoNothing();

  // 3. Enrollments (Marcus is intentionally NOT enrolled in cls_theory so Join with BACH04 works live!)
  await db
    .insert(enrollments)
    .values([
      // Intermediate Classical Piano
      { id: "enr_p_clara", classId: "cls_piano", userId: "usr_clara", role: "teacher", joinedAt: relativeDate(-45) },
      { id: "enr_p_marcus", classId: "cls_piano", userId: "usr_marcus", role: "student", joinedAt: relativeDate(-44) },
      { id: "enr_p_elena", classId: "cls_piano", userId: "usr_elena", role: "student", joinedAt: relativeDate(-44) },
      { id: "enr_p_devon", classId: "cls_piano", userId: "usr_devon", role: "student", joinedAt: relativeDate(-43) },
      { id: "enr_p_hana", classId: "cls_piano", userId: "usr_hana", role: "student", joinedAt: relativeDate(-43) },

      // Jazz Improvisation & Ear Training
      { id: "enr_j_clara", classId: "cls_jazz", userId: "usr_clara", role: "teacher", joinedAt: relativeDate(-42) },
      { id: "enr_j_julian", classId: "cls_jazz", userId: "usr_julian", role: "teacher", joinedAt: relativeDate(-42) },
      { id: "enr_j_marcus", classId: "cls_jazz", userId: "usr_marcus", role: "student", joinedAt: relativeDate(-41) },
      { id: "enr_j_elena", classId: "cls_jazz", userId: "usr_elena", role: "student", joinedAt: relativeDate(-41) },
      { id: "enr_j_devon", classId: "cls_jazz", userId: "usr_devon", role: "student", joinedAt: relativeDate(-40) },
      { id: "enr_j_hana", classId: "cls_jazz", userId: "usr_hana", role: "student", joinedAt: relativeDate(-40) },

      // Music Theory Fundamentals (Marcus NOT enrolled initially)
      { id: "enr_t_clara", classId: "cls_theory", userId: "usr_clara", role: "teacher", joinedAt: relativeDate(-40) },
      { id: "enr_t_elena", classId: "cls_theory", userId: "usr_elena", role: "student", joinedAt: relativeDate(-39) },
      { id: "enr_t_devon", classId: "cls_theory", userId: "usr_devon", role: "student", joinedAt: relativeDate(-39) },
      { id: "enr_t_hana", classId: "cls_theory", userId: "usr_hana", role: "student", joinedAt: relativeDate(-38) },
    ])
    .onConflictDoNothing();

  // 4. Announcements
  await db
    .insert(announcements)
    .values([
      {
        id: "ann_p_1",
        classId: "cls_piano",
        authorId: "usr_clara",
        body: "Welcome to our spring recital term! Studio practice rooms 201–206 are now open until 10:00 PM nightly. Bring your marked urtext scores to Thursday's phrasing workshop so we can refine half-pedaling on the Chopin E Minor Prelude.",
        pinned: true,
        createdAt: relativeDate(-6, 10, 15),
      },
      {
        id: "ann_p_2",
        classId: "cls_piano",
        authorId: "usr_clara",
        body: "Tip for bars 13–18 of Op. 28 No. 4: keep the left-hand repeating eighth-note chords whisper-quiet (pp) and listen strictly for the single chromatic step moving downward each measure. Try practicing hands-separate at 64 BPM before nudging up to 76 BPM.",
        pinned: false,
        createdAt: relativeDate(-2, 16, 40),
      },
      {
        id: "ann_p_3",
        classId: "cls_piano",
        authorId: "usr_clara",
        body: "Midterm Jury Sign-Up Sheet is posted outside Room 204. Each performer gets 8 minutes on the Steinway B—let me know in the comments if you need an accompanist or page turner.",
        pinned: false,
        createdAt: relativeDate(-1, 11, 20),
      },
      {
        id: "ann_j_1",
        classId: "cls_jazz",
        authorId: "usr_clara",
        body: "This Thursday's evening ensemble focuses on Autumn Leaves in G minor. Lock in smooth 3rd-and-7th guide-tone voice leading through the relative major and minor II–V–I cycles before adding rhythmic comping syncopations.",
        pinned: true,
        createdAt: relativeDate(-5, 18, 0),
      },
      {
        id: "ann_j_2",
        classId: "cls_jazz",
        authorId: "usr_julian",
        body: "Listening recommendation for the weekend: compare Bill Evans' left-hand rootless voicings on 'So What' with Wynton Kelly's swing comping on 'Freddie Freeloader.' Notice how space creates groove!",
        pinned: false,
        createdAt: relativeDate(-1, 19, 10),
      },
      {
        id: "ann_t_1",
        classId: "cls_theory",
        authorId: "usr_clara",
        body: "Welcome to Cohort 2026! Remember our golden rule of four-part chorale writing: resolve the leading tone upward to tonic in outer voices, and always check soprano-bass pairs for hidden octaves or parallel fifths.",
        pinned: true,
        createdAt: relativeDate(-4, 13, 30),
      },
      {
        id: "ann_t_2",
        classId: "cls_theory",
        authorId: "usr_clara",
        body: "Office hours for interval ear-training drills will be held Tuesday 3:00–4:30 PM in Room 108. Bring manuscript paper!",
        pinned: false,
        createdAt: relativeDate(-1, 14, 0),
      },
    ])
    .onConflictDoNothing();

  // 5. Announcement Comments
  await db
    .insert(announcementComments)
    .values([
      {
        id: "ac_1",
        announcementId: "ann_p_1",
        authorId: "usr_marcus",
        body: "Booked Room 202 for Wednesday evening—excited to try the half-pedaling approach on measures 16–20!",
        createdAt: relativeDate(-5, 18, 22),
      },
      {
        id: "ac_2",
        announcementId: "ann_p_1",
        authorId: "usr_elena",
        body: "Does the Henle Urtext fingering in bar 17 work better than the Cortot edition?",
        createdAt: relativeDate(-5, 19, 5),
      },
      {
        id: "ac_3",
        announcementId: "ann_p_2",
        authorId: "usr_hana",
        body: "Slowing the metronome down to 64 BPM immediately cleared up the tension in my left wrist. Thank you Prof. Chen!",
        createdAt: relativeDate(-2, 18, 12),
      },
      {
        id: "ac_4",
        announcementId: "ann_p_3",
        authorId: "usr_devon",
        body: "I can help turn pages for anyone performing during the 4:00 PM block!",
        createdAt: relativeDate(-1, 13, 45),
      },
      {
        id: "ac_5",
        announcementId: "ann_j_1",
        authorId: "usr_marcus",
        body: "Using the metronome on beats 2 and 4 at 120 BPM really helped my swing pocket on the B section.",
        createdAt: relativeDate(-4, 20, 15),
      },
      {
        id: "ac_6",
        announcementId: "ann_t_1",
        authorId: "usr_elena",
        body: "Color-coding the soprano and bass lines first made spotting parallel fifths way faster.",
        createdAt: relativeDate(-3, 15, 30),
      },
    ])
    .onConflictDoNothing();

  // 6. Assignments
  await db
    .insert(assignments)
    .values([
      {
        id: "asg_chopin",
        classId: "cls_piano",
        creatorId: "usr_clara",
        title: "Chopin Prelude in E Minor, Op. 28 No. 4",
        instructions:
          "Prepare the complete 25-bar prelude with expressive cantabile voicing in the right hand and controlled chromatic balance in the left hand. Focus on the stretto climax in bars 16–18 and the lingering fermata silence before the final cadence. Log your practice session minutes, comfortable tempo BPM, and short phrasing reflection.",
        topic: "Repertoire",
        type: "PRACTICE_LOG",
        points: 100,
        dueDate: relativeDate(3, 18, 0),
        pieceTitle: "Prelude in E Minor, Op. 28 No. 4",
        targetBpm: 76,
        practiceGoalMins: 45,
        quizJson: null,
        createdAt: relativeDate(-10, 9, 0),
      },
      {
        id: "asg_hanon",
        classId: "cls_piano",
        creatorId: "usr_clara",
        title: "Hanon Velocity Etude #1–5 Practice Log",
        instructions:
          "Run Exercises 1 through 5 legato and staccato with relaxed wrists and even 4th/5th finger articulation. Start at 84 BPM and advance in +6 BPM increments toward our 108 BPM benchmark only when every sixteenth note stays crystal clear. Log your session minutes, peak clean BPM, and any finger independence notes.",
        topic: "Technique & Scales",
        type: "PRACTICE_LOG",
        points: 50,
        dueDate: relativeDate(6, 18, 0),
        pieceTitle: "Hanon: The Virtuoso Pianist, Nos. 1–5",
        targetBpm: 108,
        practiceGoalMins: 30,
        quizJson: null,
        createdAt: relativeDate(-7, 10, 0),
      },
      {
        id: "asg_cadences",
        classId: "cls_piano",
        creatorId: "usr_clara",
        title: "Harmonic Minor & Cadences Theory Quiz",
        instructions:
          "Complete all four conservatory theory questions covering harmonic minor alterations, cadence classification, and chromatic voice leading in Chopin's Op. 28 No. 4. Review your score immediately after turning in.",
        topic: "Music Theory",
        type: "THEORY_QUIZ",
        points: 100,
        dueDate: relativeDate(9, 20, 0),
        pieceTitle: "E Minor Harmonic Foundations",
        targetBpm: null,
        practiceGoalMins: 20,
        quizJson: HARMONIC_MINOR_QUIZ,
        createdAt: relativeDate(-4, 14, 0),
      },
      {
        id: "asg_autumn",
        classId: "cls_jazz",
        creatorId: "usr_clara",
        title: "Autumn Leaves II–V–I Comping Voicings",
        instructions:
          "Practice rootless A/B shell voicings through the complete 32-bar AABC form in G minor. Set the metronome to 120 BPM (feeling clicks on beats 2 & 4) and aim for smooth half-step guide-tone connections between 7ths and 3rds. Share your practice log and comping observations.",
        topic: "Repertoire",
        type: "PRACTICE_LOG",
        points: 100,
        dueDate: relativeDate(4, 19, 0),
        pieceTitle: "Autumn Leaves (G Minor Standard)",
        targetBpm: 120,
        practiceGoalMins: 40,
        quizJson: null,
        createdAt: relativeDate(-8, 17, 0),
      },
      {
        id: "asg_miles",
        classId: "cls_jazz",
        creatorId: "usr_julian",
        title: "Miles Davis 'Kind of Blue' Listening Essay",
        instructions:
          "Listen closely to 'So What' (1959) and write a 2–3 paragraph reflection analyzing how Miles Davis uses silence, Dorian mode color tones, and call-and-response interaction with Bill Evans' quartal piano voicings. Include timestamps of two phrases that inspired your own improvising.",
        topic: "Listening & History",
        type: "ESSAY",
        points: 100,
        dueDate: relativeDate(12, 21, 0),
        pieceTitle: "So What — Miles Davis Sextet (1959)",
        targetBpm: 136,
        practiceGoalMins: 25,
        quizJson: null,
        createdAt: relativeDate(-3, 18, 30),
      },
      {
        id: "asg_bach",
        classId: "cls_theory",
        creatorId: "usr_clara",
        title: "Bach Chorale Four-Part Voice Leading",
        instructions:
          "Harmonize measures 1–8 of BWV 269 in SATB texture using Roman numeral analysis. Explain your cadence choice at measure 4 and verify there are zero parallel fifths or octaves between outer voices.",
        topic: "Harmony & Counterpoint",
        type: "SHORT_ANSWER",
        points: 100,
        dueDate: relativeDate(5, 17, 0),
        pieceTitle: "BWV 269 — Aus meines Herzens Grunde",
        targetBpm: 72,
        practiceGoalMins: 35,
        quizJson: null,
        createdAt: relativeDate(-6, 13, 0),
      },
      {
        id: "asg_intervals",
        classId: "cls_theory",
        creatorId: "usr_clara",
        title: "Intervals & Key Signatures Diagnostic Quiz",
        instructions:
          "Test your fluency in major/minor intervals, key signatures, and interval inversions. Instant feedback will highlight any intervals to drill at the keyboard.",
        topic: "Music Theory",
        type: "THEORY_QUIZ",
        points: 50,
        dueDate: relativeDate(10, 17, 0),
        pieceTitle: "Diatonic Ear & Sight Fundamentals",
        targetBpm: null,
        practiceGoalMins: 15,
        quizJson: INTERVALS_QUIZ,
        createdAt: relativeDate(-2, 12, 0),
      },
    ])
    .onConflictDoNothing();

  // 7. Submissions (Mix of Graded, Turned In awaiting Teacher Speed-Grade, and open Assigned)
  await db
    .insert(submissions)
    .values([
      // asg_chopin: Marcus Graded (96/100), Elena Turned In (awaiting Clara), Devon Graded (91/100), Hana Turned In
      {
        id: "sub_chopin_marcus",
        assignmentId: "asg_chopin",
        studentId: "usr_marcus",
        responseText:
          "Practiced bars 1–25 focusing on singing tone on the right-hand B–C half-step sighing motif. Kept left-hand chords lighter through bars 9–12 and shaped the crescendo into the bar 17 peak without rushing the triplets.",
        quizAnswersJson: null,
        practiceMinutes: 50,
        achievedBpm: 76,
        status: "graded",
        grade: 96,
        teacherFeedback:
          "Exquisite cantabile line in the opening 8 bars, Marcus! Your voice-leading clarity in bars 10–12 is notably calmer. In bar 17, let the top B breathe a fraction longer before releasing into the diminuendo.",
        submittedAt: relativeDate(-2, 19, 30),
        gradedAt: relativeDate(-1, 10, 15),
      },
      {
        id: "sub_chopin_elena",
        assignmentId: "asg_chopin",
        studentId: "usr_elena",
        responseText:
          "Worked through the left-hand chromatic voice leading slowly at 66 BPM, then ran full playthroughs at 74 BPM with fresh flutter-pedaling on each bass shift. Still refining the soft landing in measures 23–25.",
        quizAnswersJson: null,
        practiceMinutes: 48,
        achievedBpm: 74,
        status: "turned_in",
        grade: null,
        teacherFeedback: null,
        submittedAt: relativeDate(-1, 20, 10),
        gradedAt: null,
      },
      {
        id: "sub_chopin_devon",
        assignmentId: "asg_chopin",
        studentId: "usr_devon",
        responseText:
          "Solid phrasing on the opening melody and dramatic build in the middle section. Practiced hands separate on bars 16–19 to stabilize the right-hand turn ornament.",
        quizAnswersJson: null,
        practiceMinutes: 40,
        achievedBpm: 72,
        status: "graded",
        grade: 91,
        teacherFeedback:
          "Warm tone color and poised rhythm! Watch the left-hand thumb weight on repeated chords—keep the pinky slightly more present so the inner voice sings.",
        submittedAt: relativeDate(-2, 16, 0),
        gradedAt: relativeDate(-1, 11, 0),
      },
      {
        id: "sub_chopin_hana",
        assignmentId: "asg_chopin",
        studentId: "usr_hana",
        responseText:
          "Spent 45 minutes focusing on long-phrase breath across bars 1–12 and matching cello-like legato articulation in the soprano melody.",
        quizAnswersJson: null,
        practiceMinutes: 45,
        achievedBpm: 76,
        status: "turned_in",
        grade: null,
        teacherFeedback: null,
        submittedAt: relativeDate(-1, 21, 5),
        gradedAt: null,
      },

      // asg_hanon: Marcus has NO turned-in submission (open Assigned for E2E submission!), Elena Turned In
      {
        id: "sub_hanon_elena",
        assignmentId: "asg_hanon",
        studentId: "usr_elena",
        responseText:
          "Completed Hanon #1–5 cleanly up to 104 BPM with staccato and dotted-rhythm variations. Fourth finger symmetry improved significantly on #3.",
        quizAnswersJson: null,
        practiceMinutes: 35,
        achievedBpm: 104,
        status: "turned_in",
        grade: null,
        teacherFeedback: null,
        submittedAt: relativeDate(-1, 17, 40),
        gradedAt: null,
      },
      {
        id: "sub_hanon_devon",
        assignmentId: "asg_hanon",
        studentId: "usr_devon",
        responseText:
          "Reached 108 BPM on #1 and #2, held 98 BPM on #4–5 to prevent forearm tension.",
        quizAnswersJson: null,
        practiceMinutes: 30,
        achievedBpm: 102,
        status: "graded",
        grade: 47,
        teacherFeedback:
          "Smart tempo discipline on #4–5—zero tension always beats forced speed!",
        submittedAt: relativeDate(-2, 14, 20),
        gradedAt: relativeDate(-1, 9, 45),
      },

      // asg_cadences: Devon & Hana Graded, Marcus open Assigned (so student can take interactive quiz!)
      {
        id: "sub_cadences_devon",
        assignmentId: "asg_cadences",
        studentId: "usr_devon",
        responseText: "Completed Harmonic Minor & Cadences Quiz (4/4 correct).",
        quizAnswersJson: { q1: 1, q2: 2, q3: 1, q4: 2 },
        practiceMinutes: 18,
        achievedBpm: null,
        status: "graded",
        grade: 100,
        teacherFeedback: "Flawless harmonic analysis, Devon!",
        submittedAt: relativeDate(-2, 15, 0),
        gradedAt: relativeDate(-2, 15, 5),
      },
      {
        id: "sub_cadences_hana",
        assignmentId: "asg_cadences",
        studentId: "usr_hana",
        responseText: "Completed Harmonic Minor & Cadences Quiz (3/4 correct).",
        quizAnswersJson: { q1: 1, q2: 2, q3: 1, q4: 1 },
        practiceMinutes: 20,
        achievedBpm: null,
        status: "graded",
        grade: 75,
        teacherFeedback:
          "Strong work on cadences and chromatic voice leading! Double-check the diminished triad on the raised 7th scale degree.",
        submittedAt: relativeDate(-1, 16, 0),
        gradedAt: relativeDate(-1, 16, 15),
      },

      // asg_autumn: Marcus Turned In (ready for Teacher speed-grading!), Devon Graded
      {
        id: "sub_autumn_marcus",
        assignmentId: "asg_autumn",
        studentId: "usr_marcus",
        responseText:
          "Drilled rootless A-form and B-form voicings through the B♭ major and G minor II–V–I progressions at 118 BPM. Added Charleston comping rhythms over the bridge while locking into beats 2 and 4.",
        quizAnswersJson: null,
        practiceMinutes: 42,
        achievedBpm: 118,
        status: "turned_in",
        grade: null,
        teacherFeedback: null,
        submittedAt: relativeDate(-1, 21, 15),
        gradedAt: null,
      },
      {
        id: "sub_autumn_devon",
        assignmentId: "asg_autumn",
        studentId: "usr_devon",
        responseText:
          "Comping smoothly at 124 BPM with upper-structure 9ths and 13ths on the D7alt turnarounds.",
        quizAnswersJson: null,
        practiceMinutes: 45,
        achievedBpm: 124,
        status: "graded",
        grade: 95,
        teacherFeedback:
          "Crisp pocket and tasteful altered tensions on the D7→Gm7 resolution!",
        submittedAt: relativeDate(-2, 20, 0),
        gradedAt: relativeDate(-1, 12, 30),
      },

      // asg_miles: Hana Turned In
      {
        id: "sub_miles_hana",
        assignmentId: "asg_miles",
        studentId: "usr_hana",
        responseText:
          "In 'So What,' Miles enters at 1:35 with unhurried two-note statements that let Paul Chambers' bass motif anchor the D Dorian harmony. Around 2:24, his brief chromatic pivot into E♭ Dorian demonstrates how restraint makes a single half-step shift feel monumental.",
        quizAnswersJson: null,
        practiceMinutes: 30,
        achievedBpm: null,
        status: "turned_in",
        grade: null,
        teacherFeedback: null,
        submittedAt: relativeDate(-1, 18, 45),
        gradedAt: null,
      },

      // asg_bach: Elena Graded
      {
        id: "sub_bach_elena",
        assignmentId: "asg_bach",
        studentId: "usr_elena",
        responseText:
          "Harmonized bars 1–4 ending on a clear Half Cadence (I–vi–ii6–V) in G major, keeping contrary motion between soprano and bass throughout measures 2–4 and resolving F♯ upward to G in bar 6.",
        quizAnswersJson: null,
        practiceMinutes: 38,
        achievedBpm: 72,
        status: "graded",
        grade: 94,
        teacherFeedback:
          "Clean contrary motion and textbook preparation of the ii6 chord before the half cadence!",
        submittedAt: relativeDate(-2, 17, 15),
        gradedAt: relativeDate(-1, 14, 10),
      },
    ])
    .onConflictDoNothing();

  // 8. Assignment Comments
  await db
    .insert(assignmentComments)
    .values([
      {
        id: "asgc_1",
        assignmentId: "asg_chopin",
        authorId: "usr_marcus",
        body: "Should we observe a subtle breath before the bar 24 fermata chord?",
        createdAt: relativeDate(-3, 16, 15),
      },
      {
        id: "asgc_2",
        assignmentId: "asg_chopin",
        authorId: "usr_clara",
        body: "Yes—let the silence ring for a full slow beat before placing the final three chords gently into the keybed.",
        createdAt: relativeDate(-3, 16, 48),
      },
      {
        id: "asgc_3",
        assignmentId: "asg_hanon",
        authorId: "usr_elena",
        body: "Using dotted-eighth + sixteenth rhythm drills at 88 BPM really helped even out Exercise #4.",
        createdAt: relativeDate(-2, 11, 20),
      },
    ])
    .onConflictDoNothing();

  // 9. Practice Logs (gives vibrant weekly practice totals immediately)
  await db
    .insert(practiceLogs)
    .values([
      {
        id: "pl_1",
        userId: "usr_marcus",
        classId: "cls_piano",
        assignmentId: "asg_chopin",
        durationMinutes: 50,
        bpm: 76,
        notes: "Chopin Prelude phrasing & pedaling run-through",
        loggedAt: relativeDate(-2, 19, 25),
      },
      {
        id: "pl_2",
        userId: "usr_marcus",
        classId: "cls_jazz",
        assignmentId: "asg_autumn",
        durationMinutes: 42,
        bpm: 118,
        notes: "Autumn Leaves rootless shell voicings on 2 & 4",
        loggedAt: relativeDate(-1, 21, 10),
      },
      {
        id: "pl_3",
        userId: "usr_marcus",
        classId: "cls_piano",
        assignmentId: "asg_hanon",
        durationMinutes: 25,
        bpm: 96,
        notes: "Warmup scales + Hanon #1–3 legato",
        loggedAt: relativeDate(0, 9, 30),
      },
      {
        id: "pl_4",
        userId: "usr_clara",
        classId: "cls_piano",
        assignmentId: "asg_chopin",
        durationMinutes: 35,
        bpm: 76,
        notes: "Recital demonstration phrasing prep",
        loggedAt: relativeDate(-1, 14, 0),
      },
      {
        id: "pl_5",
        userId: "usr_clara",
        classId: "cls_jazz",
        assignmentId: "asg_autumn",
        durationMinutes: 30,
        bpm: 120,
        notes: "Ensemble comping chart arrangement",
        loggedAt: relativeDate(0, 10, 15),
      },
      {
        id: "pl_6",
        userId: "usr_elena",
        classId: "cls_piano",
        assignmentId: "asg_chopin",
        durationMinutes: 48,
        bpm: 74,
        notes: "Left-hand chromatic voicing balance",
        loggedAt: relativeDate(-1, 20, 0),
      },
      {
        id: "pl_7",
        userId: "usr_devon",
        classId: "cls_jazz",
        assignmentId: "asg_autumn",
        durationMinutes: 45,
        bpm: 124,
        notes: "Altered dominant turnarounds in G minor",
        loggedAt: relativeDate(-2, 19, 50),
      },
      {
        id: "pl_8",
        userId: "usr_hana",
        classId: "cls_piano",
        assignmentId: "asg_chopin",
        durationMinutes: 45,
        bpm: 76,
        notes: "Cantabile breath work across bars 1–12",
        loggedAt: relativeDate(-1, 21, 0),
      },
    ])
    .onConflictDoNothing();

  console.log("Seed completed successfully!");
}

seed()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error("Seed failed:", err);
    process.exit(1);
  });
