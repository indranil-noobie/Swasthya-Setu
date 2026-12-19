<p align="center">
  <img src="https://www.buildathon.studio1hq.com/brand-kit/readme-banner.jpg" alt="Buildathon 2026 by Studio1" width="100%" />
</p>

<p align="center">
  <img src="public/icon.svg" alt="Swasthya Setu logo" width="110" />
</p>

<h1 align="center">Swasthya Setu</h1>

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
| Video (3 minutes) | https://youtu.be/6xb_X4GpCxY?si=AX5oDlIbpy2V8EaM |
| Live app | [https://swasthya-setu-khaki-rho.vercel.app/](https://swasthya-setu-khaki-rho.vercel.app/) |
| Slides | [Google Slides deck](https://docs.google.com/presentation/d/1uoUyLHIcPUNgIXYNeEAZJ7aev0w-Hy06/edit?usp=sharing) |
| Problem statement | PS-01 · Continuity of Care Across Hospitals ([all statements](https://www.buildathon.studio1hq.com/problem-statements)) |

### Judge access

These are test accounts with fake data only. Use them on the live app to see the full flow with Geniffy memory. The sample demo buttons on the home page use fixed data and do not call Geniffy.

| Role | Email | Password |
| --- | --- | --- |
| Patient | patienttest731@gmail.com | patient123 |
| Doctor | doctortest1234567@gmail.com | doc1234 |

Suggested path: log in as the patient, add a record and create a sharing pass. Then log in as the doctor (Doctor log in), enter the pass, and read the memory briefing.

## The problem

Patients from the districts carry paper files between Kolkata hospitals, and their history is lost on the way. A new doctor often does not know the allergies, the medicines that already failed, or the tests done last week, so tests are repeated and mistakes become possible.

## What we built

Swasthya Setu gives each patient one record they control. Patients add prescriptions and reports by text, voice or photo, choose which doctor can see them with a short-lived QR or code, and can delete everything. A doctor who is given access gets a source-linked briefing with allergy, same-drug-family, previously-failed-medicine and repeated-test alerts.

- **Patient:** add a prescription or report in one step (type it, speak it, attach a file, or take several photos that are saved as one PDF), manage medicines (with stop reasons and dose changes), search reports by name or on a calendar, share with a doctor, and use "Forget me".
- **Doctor:** scan the patient's QR code with the camera or enter the code, read the memory briefing and the record briefing, search and preview reports, and dictate a consultation in Bengali or English to generate a prescription draft that is saved to the patient's record.
- **Language:** a button in the top corner switches the pages between English and Bengali, and the patient can save the choice in their profile.
- **Safety:** alerts come from database rules, not from a model. Geniffy supplies narrative memory.

## How Geniffy is used

| Step | What happens | Code |
| --- | --- | --- |
| Save | When a patient adds a record, report, medicine or dose change, or a doctor saves a consultation, a short note is saved to that patient's own Geniffy space. | [src/memory/index.ts](src/memory/index.ts), [records](src/app/api/patient/records/route.ts), [medicines](src/app/api/patient/medicines/route.ts), [documents](src/app/api/patient/documents/route.ts), [consultations](src/app/api/doctor/consultations/route.ts) |
| Return | Later, in a new session and on a different account (the doctor), the same patient's memory is still there. | [src/memory/index.ts](src/memory/index.ts) |
| Retrieve | As soon as the doctor opens a patient who has shared access, the app calls `briefing({cue})` for that patient's space, before the doctor reads the rest of the record. | [doctor memory route](src/app/api/doctor/patients/%5Bid%5D/memory/route.ts) |
| Continue | The doctor starts the visit with the patient's own notes and history instead of an empty file, and sees safety alerts from the record. | [visit-memory.tsx](src/components/visit-memory.tsx), [briefing route](src/app/api/doctor/briefing/route.ts) |
| Correct and forget | A patient can list, correct or delete single memories, or erase the whole space with "Forget me". | [patient memory route](src/app/api/patient/memory/route.ts), [history route](src/app/api/patient/history/route.ts) |

- **Spaces:** one per patient (`patient_<user id>`). A doctor can read a patient's space only while that patient's sharing pass is active.
- **Data:** synthetic or consented test data only. Each patient's memory is kept separate, and "Forget me" erases the Geniffy space, the database rows and the stored files.
- **All Geniffy code** lives in [src/memory/](src/memory/). `GENIFFY_API_KEY` is read on the server only.
- **Demo mode:** the built-in sample demo (Rina Das) uses fixed sample data and does not call Geniffy. The Geniffy flow above runs only with real patient and doctor accounts.

## Impact

Goal: a doctor opens an unfamiliar patient and sees allergies, failed medicines and recent tests in one briefing, aiming for under 30 seconds of reading, instead of asking the patient to remember or repeating tests. We have not yet measured this with real clinicians.

## How it works

![Architecture](docs/architecture.png)

The browser talks only to Next.js API routes. The routes check the user's role and consent in Supabase (row-level security) and save and read patient memory through `src/memory/`. Voice dictation, the photo-to-PDF step and the QR reader run in the browser.

## Project structure

```
.
├── README.md             # this file
├── .env.example          # every key the app needs, no values
├── .gitignore            # includes .env
├── docs/
│   ├── slides.pdf        # the Buildathon presentation template, filled in
│   ├── architecture.png  # one diagram of how it works
│   └── geniffy-*.png     # proof that the coding agent was connected to Geniffy
├── supabase/migrations/  # database schema, row-level security, safety rules
└── src/
    ├── memory/           # the only code that talks to Geniffy
    ├── app/              # UI pages, plus the server code in app/api/ (API routes)
    ├── components/       # UI components
    └── lib/              # Supabase clients, ingredient lookup, dictation and PDF helpers
```

There is no separate `src/server/` folder. In Next.js the server code (API routes, role and consent checks, database and memory calls) has to live in `src/app/api/`, so that folder plays the part of `server/`. Each route there is one API endpoint.

## Run it locally

```bash
git clone https://github.com/indranil-noobie/Swasthya-Setu.git
cd Swasthya-Setu
cp .env.example .env.local   # add your Supabase keys and GENIFFY_API_KEY
npm install && npm run dev
```

Open `http://localhost:3000`. Never commit `.env.local`. Keep `GENIFFY_API_KEY` in server code only.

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
| AI model | None in the interface for reports. Safety alerts are rule-based. |
| Memory | Geniffy |

## Built with Geniffy (coding agent)

The coding agent used while building was **GitHub Copilot (Agent mode) in VS Code**, connected to Geniffy over MCP (`https://api.geniffy.com/mcp`). In the session the agent called `geniffy-briefing` to recall project memory and `geniffy-remember` to save project decisions.

Proof:

| Screenshot | What it shows |
| --- | --- |
| [VS Code chat](docs/geniffy-vscode-chat.png) | Copilot in Agent mode calling `geniffy-briefing` and `geniffy-remember` |
| [Geniffy recent calls](docs/geniffy-recent-calls.png) | `MCP /mcp briefing` and `MCP /mcp remember` calls received by Geniffy, plus the app's own reads of a patient's space |
| [Geniffy home](docs/geniffy-home.png) | Connected app: Visual Studio Code, with calls and memories counted |

## Known limits

- Demo data only. Not clinically validated, and not for real patients.
- Alerts support a doctor's decision and do not replace it. No alert does not mean a prescription is safe.
- Voice dictation turns speech into a draft using simple rules. The doctor must check every field before saving.
- Voice input, the camera and the QR scanner need Chrome or Edge on `localhost` or `https`.
- Bengali covers most screens, but some text, names and medicine brands stay in English.
- Geniffy memory reads can occasionally be slow. If a read fails, the doctor sees a retry message and the rest of the record still loads.

## Team

| Name | Role | GitHub |
| --- | --- | --- |
| Indranil Saha | Developer: backend and API routes, database and security, Geniffy memory integration, voice, QR and photo features, testing | [@indranil-noobie](https://github.com/indranil-noobie) |
| Sudip Seth | Idea and problem research, frontend and design feedback, deployment, demo | [@sudipseth416-cmyk](https://github.com/sudipseth416-cmyk) |

## Submission checklist

- [ ] The demo shows save, return, retrieve and continue
- [ ] Geniffy is used in the core flow, with links to the files above
- [ ] The 3-minute video and the slides (PDF) are linked
- [ ] `.env.example` is included and no keys are committed
- [ ] The developer feedback form is submitted

---

<p align="center">Built at <a href="https://www.buildathon.studio1hq.com">Buildathon 2026</a> by Studio1 · Memory by <a href="https://geniffy.com">Geniffy</a></p>
