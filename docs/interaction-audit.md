# CareBridge interaction and backend audit

## Connected workflows

| Area | Implemented behavior | Limits |
| --- | --- | --- |
| Authentication | Supabase email/password login, role verification, patient registration, auth refresh, protected patient/doctor routes, sign out | Doctors are provisioned by a project administrator; no public doctor signup. |
| Patient dashboard and timeline | Profile and normalized medical records load from authenticated APIs with loading, empty, retry, and error states | AI-extracted records are not generated. |
| Record upload | Patient-entered records persist to PostgreSQL; selected PDFs/images upload to a private bucket with metadata and compensation on metadata failure | No OCR or automated extraction. |
| Medicines | Patient can add a patient-reported medicine and stop an active medicine; changes persist remotely | No reminders or medication knowledge service. |
| Reports | Actual private documents are listed and opened using short-lived signed URLs | The signed URL expires; reopen from the reports page to get another. |
| Sharing | Patient creates one-time expiring token/QR, selects optional clinical write permission, copies link/code, lists and revokes active passes | A patient must deliver the pass to the intended doctor. |
| Doctor patient access | RLS-backed list, patient detail and temporary signed document access | Only patients who granted active consent appear. |
| Doctor briefing | Requires explicit authorized patient and reason; server summarizes source-linked records and compares only explicitly supplied ingredients | Deterministic record summary, not an LLM or drug interaction database. |
| Doctor consultation | Context-aware form saves visit, diagnosis, medicine, investigation, and follow-up through a transactional RPC; write permission and ingredient conflict are validated | No editing/deleting an existing consultation. |
| Profile | Patient profile changes persist to the account and patient row | Language preference is stored; full translated interface is not implemented. |
| Mobile navigation | Responsive bottom navigation, touch-sized controls, no desktop sidebar at mobile widths | Review on target devices before release. |

## Data and authorization notes

- Do not rely on client-side route hiding as security; server APIs and RLS enforce identity, role, consent, and patient ownership.
- Medical records are not seeded with fictional patient data. The old `src/lib/data.ts` demo constants are not used by authenticated record screens.
- A patient share token is stored hashed. Its raw value is returned once at creation and redeemed once by a signed-in doctor.
- Doctor clinical writes require the patient’s active consent with `permissions.write=true`; patient-reported records remain explicitly labeled.
- Audit triggers record clinical table mutations. Summary generation does not make diagnoses or treatment recommendations.
- No Supabase secret/service-role key is used by the app. The browser uses the publishable key and authenticated server requests.

## Manual verification checklist

1. Register a patient, confirm email if required, sign in, and verify their profile and empty states.
2. Add a patient-reported record, medicine, and private document; reload and confirm persistence.
3. Create a read-only share pass; redeem it as a provisioned doctor and confirm patient records are visible while consultation save is blocked.
4. Create another pass with clinical write permission; redeem it as a doctor and confirm consultation save and detail view work.
5. Revoke an unused pass and confirm it cannot be redeemed.
6. Confirm failed network requests show an error and Retry reloads data.
