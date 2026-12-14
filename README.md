# 🎼 Bear Class

> **A Warm Conservatory Music Classroom & Practice Studio LMS** — originally created during Chingu Voyage-26 (`v26-bears-team-07`) and rebuilt from the ground up with Next.js 16, React 19, Tailwind CSS v4, Drizzle ORM, and Neon Serverless Postgres.

**[See it live at bear-class.vercel.app →](https://bear-class.vercel.app)**

---

## ✨ What's Inside

Bear Class brings the focus of a private music conservatory studio to classroom management—completing every item from the original Voyage-26 roadmap and adding music-first practice tools:

- **Zero Login Wall & Instant Role Switching:** Land directly in a populated conservatory studio and toggle 1-click between **Teacher (`Prof. Clara Chen`)** and **Student (`Marcus Rivera`)** right in the header, or create/sign in to a real Postgres account (`bcryptjs` + signed `jose` HttpOnly cookies).
- **Studio Classes & Invite Codes:** Create classes with custom conservatory musical-staff themes, copy 6-character invite codes (`CHOPIN`, `JAZZ26`, `BACH04`), or share direct `/join/[inviteCode]` links.
- **Stream Announcements & Threaded Comments:** Pin recital announcements, share measure-specific tips, and discuss in threaded class comments.
- **Music-Aware Classwork:** Assign repertoire pieces with **Target BPM**, **Practice Goal Minutes**, **Practice Logs**, **Listening Essays**, **Harmony Studies**, and auto-scored interactive **Music Theory Quizzes**.
- **Built-In Web Audio API Metronome & Practice Timer:** Pure browser-synthesized accented downbeat & beat clicks, BPM slider, Tap Tempo, `2/4` / `3/4` / `4/4` / `6/8` time signatures, visual beat pulses, and a practice stopwatch that logs sessions directly to Postgres.
- **Student Submissions, Teacher Speed-Grading & Gradebook Matrix:** Students log practice minutes, achieved BPM, and reflections; teachers review submissions side-by-side, score with quick conservatory rubric snippets, and return feedback synced live to both Student view and the Gradebook Matrix.
- **Studio Calendar, Roster & Studio Settings:** Monthly/agenda due-date calendar linking straight to assignments, faculty/student roster invitations, and class settings/archiving.

---

## 🛠 Modern Stack

- **Framework:** [Next.js 16](https://nextjs.org/) (App Router) + [React 19](https://react.dev/) + [TypeScript 7](https://www.typescriptlang.org/)
- **Styling:** [Tailwind CSS v4](https://tailwindcss.com/) (`Newsreader`, `DM Sans`, `JetBrains Mono`)
- **Database & ORM:** [Neon Serverless Postgres](https://neon.com/) + [Drizzle ORM](https://orm.drizzle.team/) (`drizzle-orm/neon-http`)
- **Validation & Auth:** [Zod v4](https://zod.dev/) + [`jose`](https://github.com/panva/jose) JWT HttpOnly Cookies + [`bcryptjs`](https://github.com/dcodeIO/bcrypt.js)
- **Hosting & CI/CD:** [Vercel](https://vercel.com/) + GitHub Actions (`.github/workflows/deploy.yml`)

---

## 🚀 Local Development & Deployment

### Prerequisites

- Node.js `24.x`
- `pnpm@12.29.0`
- A [Neon Postgres](https://neon.com/) database (`DATABASE_URL`)

### Quick Start

```bash
pnpm install

# Pull or configure environment variables in .env.local
# Required: DATABASE_URL, AUTH_SECRET
vercel env pull .env.local

# Push relational schema to Neon Postgres & run idempotent conservatory seed
pnpm db:push
pnpm db:seed

# Start development server
pnpm dev
```

### Verification Commands

```bash
pnpm typecheck
pnpm build
```

### Production Deployment (Vercel + Neon)

1. Connect a Neon Postgres database to your Vercel project (injecting `DATABASE_URL` and `AUTH_SECRET`).
2. Push schema and seed data once: `pnpm db:push && pnpm db:seed`.
3. Deploy via `vercel deploy --prod --yes` or configure `VERCEL_TOKEN`, `VERCEL_ORG_ID`, and `VERCEL_PROJECT_ID` repository secrets for automatic pushes to `main` via `.github/workflows/deploy.yml`.

---

## 🐻 Roadmap Completion

- [x] Sign up / Sign in / Sign out + 1-click Teacher ↔ Student demo switcher
- [x] Create & join classes (6-character invite codes & `/join/[code]` links)
- [x] View & invite people in class
- [x] Announcements, pinning & threaded comments
- [x] Create music assignments (piece, target BPM, practice goal, theory quizzes)
- [x] Studio Calendar
- [x] Student Submissions & Practice Logger
- [x] Teacher Speed-Grading & Review
- [x] Gradebook Matrix
- [x] Studio Settings & Archived Classes
- [x] Built-in Web Audio API Metronome & Tap Tempo

---

## Original Chingu Voyage-26 Team & Testimonials

Built with pride during [Chingu Voyage-26](https://chingu.io) by:

- **[Fang 🦁](https://github.com/armchair-traveller)**
- **[Olajide Olaniyan](https://github.com/jidemobell)**
- **[Tim Leonard](https://github.com/iamtimleonard)**
