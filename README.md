<p align="center">
  <img src="https://www.buildathon.studio1hq.com/brand-kit/readme-banner.jpg" alt="Buildathon 2026 by Studio1" width="100%" />
</p>

<h1 align="center">CareBridge AI</h1>

<p align="center">A patient-owned medical memory that travels between hospitals, so every doctor starts a visit with the full history.</p>

<p align="center">
  <img src="https://img.shields.io/badge/Buildathon-2026-2f8cff?style=flat-square" alt="Buildathon 2026" />
  <img src="https://img.shields.io/badge/Problem%20statement-PS--01-f26a1b?style=flat-square" alt="Problem statement PS-01" />
  <img src="https://img.shields.io/badge/Memory-Geniffy-17b26a?style=flat-square" alt="Built with Geniffy" />
</p>

<p align="center">
  <a href="#demo">Demo</a> ·
  <a href="#the-problem">Problem</a> ·
  <a href="#how-geniffy-is-used">Geniffy</a> ·
  <a href="#run-it-locally">Run it</a> ·
  <a href="#team">Team</a>
</p>

---

## Demo

| | |
| --- | --- |
| Video (3 minutes) | <link> |
| Live app | <link> |
| Slides (PDF) | [docs/slides.pdf](docs/slides.pdf) |
| Problem statement | PS-01 · Continuity of Care Across Hospitals ([all statements](https://www.buildathon.studio1hq.com/problem-statements)) |

## The problem

Patients from the districts carry paper files between Kolkata hospitals, and their history is lost on the way. A new doctor often does not know the allergies, the medicines that already failed, or the tests done last week, so tests are repeated and mistakes become possible.

## What we built

CareBridge AI gives each patient one record they control. Patients add prescriptions and reports by text, voice or photo, choose which doctor can see them with a short-lived QR or code, and can delete everything. A doctor who is given access gets a source-linked briefing with allergy, same-drug-family, previously-failed-medicine and repeated-test alerts.

- **Patient:** add a prescription or report in one step, manage medicines (with stop reasons and dose changes), share with a doctor, and use "Forget me".
- **Doctor:** redeem a sharing pass, read the memory briefing and the record briefing, and get an optional AI gist of an uploaded report.
- **Safety:** alerts come from database rules, not from a model. Geniffy supplies narrative memory.

## How Geniffy is used

| Step | What happens | Code |
| --- | --- | --- |
| Save | When a patient adds a record, report, medicine or dose change, a short note is saved to that patient's own Geniffy space. | [src/memory/index.ts](src/memory/index.ts), [records](src/app/api/patient/records/route.ts), [medicines](src/app/api/patient/medicines/route.ts), [documents](src/app/api/patient/documents/route.ts) |
| Return | Later, in a new session and on a different account (the doctor), the same patient's memory is still there. | [src/memory/index.ts](src/memory/index.ts) |
| Retrieve | Before the doctor sees anything, the app calls `briefing({cue})` for that patient's space. | [doctor memory route](src/app/api/doctor/patients/%5Bid%5D/memory/route.ts) |
| Continue | The doctor starts the visit with the patient's own notes and history instead of an empty file, and sees safety alerts from the record. | [visit-memory.tsx](src/components/visit-memory.tsx), [briefing route](src/app/api/doctor/briefing/route.ts) |
| Correct and forget | A patient can list, correct or delete single memories, or erase the whole space with "Forget me". | [patient memory route](src/app/api/patient/memory/route.ts), [history route](src/app/api/patient/history/route.ts) |

- **Spaces:** one per patient (`patient_<user id>`). A doctor can read a patient's space only while that patient's sharing pass is active.
- **Data:** synthetic or consented test data only. Each patient's memory is kept separate, and "Forget me" erases the Geniffy space, the database rows and the stored files.
- **All Geniffy code** lives in [src/memory/](src/memory/). `GENIFFY_API_KEY` is read on the server only.

## Impact

Goal: a doctor opens an unfamiliar patient and sees allergies, failed medicines and recent tests in one briefing, aiming for under 30 seconds of reading, instead of asking the patient to remember or repeating tests. We have not yet measured this with real clinicians.

## How it works

![Architecture](docs/architecture.png)

The browser talks only to Next.js API routes. The routes check the user's role and consent in Supabase (row-level security), save and read patient memory through `src/memory/`, and, only when a doctor asks and confirms, send one report to Google Gemini for a short gist.

## Project structure

```
.
├── README.md             # this file
├── .env.example          # every key the app needs, no values
├── .gitignore            # includes .env
├── docs/
│   ├── slides.pdf        # the Buildathon presentation template, filled in
│   └── architecture.png  # one diagram of how it works
├── supabase/migrations/  # database schema, row-level security, safety rules
└── src/
    ├── memory/           # the only code that talks to Geniffy
    ├── app/              # pages and API routes (src/app/api)
    ├── components/       # UI components
    └── lib/              # Supabase clients, ingredient lookup, AI report helper
```

## Run it locally

```bash
git clone https://github.com/sudipseth416-cmyk/CareBridge_AI.git
cd CareBridge_AI
git checkout change-1
cp .env.example .env.local   # add your Supabase keys, GENIFFY_API_KEY and optional Gemini keys
npm install && npm run dev
```

Open `http://localhost:3000`. Never commit `.env.local`. Keep `GENIFFY_API_KEY` and `GEMINI_API_KEY` in server code only.

Database: run these files in the Supabase SQL Editor, in order, on a **test** project:

1. `supabase/migrations/202612150001_initial_schema.sql`
2. `supabase/migrations/202612150002_auth_profiles.sql`
3. `supabase/migrations/202612150003_record_access.sql`
4. `supabase/migrations/202612170001_memory_safety.sql`

Doctor accounts are created by an administrator. Public sign-up creates patient accounts only.

## Tech stack

| Layer | Choice |
| --- | --- |
| Frontend | Next.js, React, TypeScript |
| Backend | Next.js API routes, Supabase (Postgres, Auth, private Storage, row-level security) |
| AI model | Google Gemini, only for the optional report gist. Safety alerts are rule-based. |
| Memory | Geniffy |

## Built with Geniffy (coding agent)

Coding agent connected to Geniffy over MCP while building: <agent name>. Proof: <screenshot or clip link>.

## Known limits

- Demo data only. Not clinically validated, and not for real patients.
- Alerts support a doctor's decision and do not replace it. No alert does not mean a prescription is safe.
- The AI report gist can contain mistakes. It is labelled unverified and a doctor must check the original.
- Voice input needs Chrome or Edge, and works on `localhost` or `https`.
- Bengali is partly supported. The voice input and the report gist can use Bengali, but not every screen is translated yet.

## Team

| Name | Role | GitHub |
| --- | --- | --- |
| | | |
| | | |

## Submission checklist

- [ ] The demo shows save, return, retrieve and continue
- [ ] Geniffy is used in the core flow, with links to the files above
- [ ] The 3-minute video and the slides (PDF) are linked
- [ ] `.env.example` is included and no keys are committed
- [ ] The developer feedback form is submitted

---

<p align="center">Built at <a href="https://www.buildathon.studio1hq.com">Buildathon 2026</a> by Studio1 · Memory by <a href="https://geniffy.com">Geniffy</a></p>
