# CareBridge AI

CareBridge AI connects a patient’s health history, reports, medicines, and visits with clinicians the patient authorizes.

## Run locally

Requirements: Node.js 20 or newer and npm.

```bash
npm install
npm run dev
```

Open `http://localhost:3000`. Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` in `.env.local`. Never put a Supabase secret/service-role key in browser variables or source control.

## Supabase setup

Run the SQL files in Supabase SQL Editor in this order:

1. `supabase/migrations/202612150001_initial_schema.sql`
2. `supabase/migrations/202612150002_auth_profiles.sql`
3. `supabase/migrations/202612150003_record_access.sql`

Migration 002 creates patient profiles at signup and provisions private document storage. Migration 003 adds permission-aware clinical writes, audit triggers, expiring sharing passes, and the transactional doctor consultation function. It is safe to re-run. Doctor accounts must be created by a trusted administrator; public signup only creates patient accounts.

## Connected routes

- Patient: dashboard, medical history, record entry, medicines, private reports, QR sharing, profile.
- Doctor: dashboard, authorized patient list and records, consultation briefing, consultation creation and detail, sharing pass redemption.
- Account: Supabase Auth login and patient registration.

Protected pages use the authenticated Supabase user and database role. Patient access is controlled by RLS and temporary consent. Patient document uploads use private Storage with signed links. The consultation summary is a deterministic server-generated summary of authorized records, not an LLM-generated clinical recommendation. Allergy matching only compares explicitly entered active ingredients with clinician-confirmed allergy ingredients; it is not a drug knowledge base.

## Known limits

- Patient record entry is marked patient-reported; uploaded documents are stored privately but are not OCR processed.
- Voice entry depends on browser speech recognition support.
- The profile language preference is stored, but full Bengali translation is not implemented.
- Caregiver invitation, account deletion, reminders, and encrypted offline health records are not implemented.
- Review database migrations and RLS policies against your deployment requirements before using real clinical data.
