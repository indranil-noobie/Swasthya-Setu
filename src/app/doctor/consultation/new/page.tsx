'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AlertTriangle, FilePlus2, Save } from 'lucide-react';
import { Card, CardHeading, PageHeading, Status } from '@/components/ui';
import { ConsultationVoice, PrescriptionPreview } from '@/components/consultation-voice';
import type { Dictation, DictatedMedicine } from '@/lib/dictation';

type Patient = { id: string; name: string; canWrite: boolean };
type Context = { allergies: { substance: string; reaction: string | null; ingredients: string[]; source_status: string }[]; medications: { name: string; dosage: string | null; frequency: string | null; status: string; source_status: string }[]; diagnoses: { name: string; diagnosed_at: string | null; source_status: string }[]; visits: { reason: string | null; institution: string; occurred_at: string; source_status: string }[] };

export default function ConsultationPage() {
  const router = useRouter();
  const [patients, setPatients] = useState<Patient[]>([]);
  const [patientId, setPatientId] = useState('');
  const [context, setContext] = useState<Context | null>(null);
  const [loadingPatients, setLoadingPatients] = useState(true);
  const [loadingContext, setLoadingContext] = useState(false);
  const [reason, setReason] = useState('');
  const [diagnosis, setDiagnosis] = useState('');
  const [medicine, setMedicine] = useState('');
  const [dosage, setDosage] = useState('');
  const [frequency, setFrequency] = useState('');
  const [duration, setDuration] = useState('');
  const [ingredients, setIngredients] = useState('');
  const [investigation, setInvestigation] = useState('');
  const [followUp, setFollowUp] = useState('');
  const [allergyReviewed, setAllergyReviewed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [savedVisit, setSavedVisit] = useState('');
  const [generated, setGenerated] = useState(false);
  const [extraMedicines, setExtraMedicines] = useState<DictatedMedicine[]>([]);

  useEffect(() => { void loadPatients(); }, []);
  async function loadPatients() {
    setLoadingPatients(true); setError('');
    try {
      const response = await fetch('/api/doctor/patients', { cache: 'no-store' });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error || 'Could not load authorized patients.');
      setPatients(body.patients);
      const requested = typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('patientId') : null;
      if (requested && body.patients.some((item: Patient) => item.id === requested)) setPatientId(requested);
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Could not load authorized patients.'); }
    finally { setLoadingPatients(false); }
  }
  useEffect(() => {
    if (!patientId) { setContext(null); return; }
    let cancelled = false;
    setLoadingContext(true); setContext(null); setError('');
    fetch(`/api/doctor/patients/${patientId}`, { cache: 'no-store' }).then(async response => {
      const body = await response.json(); if (!response.ok) throw new Error(body.error || 'Could not load patient context.'); return body;
    }).then(body => { if (!cancelled) setContext(body); }).catch(cause => { if (!cancelled) setError(cause instanceof Error ? cause.message : 'Could not load patient context.'); }).finally(() => { if (!cancelled) setLoadingContext(false); });
    return () => { cancelled = true; };
  }, [patientId]);
  const patient = patients.find(item => item.id === patientId);
  const allergyConflict = (context?.allergies ?? []).filter(item => item.source_status === 'clinician_confirmed').some(allergy => (allergy.ingredients ?? []).some(known => ingredients.split(',').map(value => value.trim().toLowerCase()).includes(known.trim().toLowerCase())));

  // Fill the form from the dictation. The first medicine goes into the form; any others are written into the follow-up note so they are saved too.
  function applyDictation(parsed: Dictation) {
    if (parsed.reason) setReason(parsed.reason);
    if (parsed.diagnosis) setDiagnosis(parsed.diagnosis);
    const first = parsed.medicines[0];
    if (first) { setMedicine(first.name); setDosage(first.dose); setFrequency(first.frequency); setDuration(first.duration); }
    const others = parsed.medicines.slice(1);
    setExtraMedicines(others);
    if (parsed.investigation) setInvestigation(parsed.investigation);
    const extraText = others.length ? `Other medicines advised: ${others.map(item => [item.name, item.dose, item.frequency, item.duration && `for ${item.duration}`].filter(Boolean).join(' ')).join('; ')}.` : '';
    const combined = [parsed.followUp, extraText].filter(Boolean).join(' ');
    if (combined) setFollowUp(combined.slice(0, 1000));
    setAllergyReviewed(false);
    setGenerated(true);
  }
  const previewMedicines: DictatedMedicine[] = [...(medicine.trim() ? [{ name: medicine, dose: dosage, frequency, duration }] : []), ...extraMedicines];

  async function save(event: React.FormEvent) {
    event.preventDefault(); setError('');
    if (!patientId) { setError('Select a patient who has authorized access.'); return; }
    if (allergyConflict && !allergyReviewed) { setError('Review the potential allergy conflict and confirm you verified the active ingredients.'); return; }
    setBusy(true);
    try {
      const response = await fetch('/api/doctor/consultations', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ patientId, reason, diagnosis, medicine, dosage, frequency, duration, ingredients: ingredients.split(',').map(value => value.trim()).filter(Boolean), investigation, followUp, allergyReviewed }) });
      const body = await response.json(); if (!response.ok) throw new Error(body.error || 'Visit could not be saved.');
      setSavedVisit(body.visitId);
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Visit could not be saved. Please retry.'); }
    finally { setBusy(false); }
  }

  return <div className="page">
    <PageHeading eyebrow="Authorized clinical record" title="Create consultation" subtitle="Save a visit and its clinical details to the selected patient’s health record." action={patientId ? <Link className="btn btn-secondary" href={`/doctor/patients/${patientId}`}>View patient record</Link> : undefined} />
    {error && <div className="alert" role="alert"><span>{error}</span>{!patients.length && <button className="btn btn-secondary" onClick={() => void loadPatients()}>Retry</button>}</div>}
    <ConsultationVoice patientId={patientId} onGenerate={applyDictation} />
    <div className="grid grid-2">
      <Card className="section-card"><CardHeading title="Consultation details" action={<Status tone={patient?.canWrite ? 'green' : 'warn'}>{patient?.canWrite ? 'Write access granted' : 'Write access required'}</Status>} />
        <form onSubmit={save} style={{ display: 'grid', gap: 13 }}>
          <div className="field"><label htmlFor="consult-patient">Authorized patient *</label><select id="consult-patient" required value={patientId} onChange={event => { setPatientId(event.target.value); setAllergyReviewed(false); }} disabled={loadingPatients}><option value="">{loadingPatients ? 'Loading patients…' : 'Select a patient'}</option>{patients.map(item => <option key={item.id} value={item.id}>{item.name}{item.canWrite ? ' · can add records' : ' · read only'}</option>)}</select><span className="row-sub">The patient must allow clinical write access in a sharing pass.</span></div>
          <div className="field"><label htmlFor="consult-reason">Reason for consultation *</label><textarea id="consult-reason" required minLength={3} maxLength={1000} value={reason} onChange={event => setReason(event.target.value)} placeholder="Reason for today’s visit" /></div>
          <div className="field"><label htmlFor="consult-diagnosis">Diagnosis</label><input id="consult-diagnosis" maxLength={300} value={diagnosis} onChange={event => setDiagnosis(event.target.value)} placeholder="Clinical diagnosis, if established" /></div>
          <div className="form-grid"><div className="field"><label htmlFor="consult-medicine">Medicine</label><input id="consult-medicine" maxLength={160} value={medicine} onChange={event => setMedicine(event.target.value)} placeholder="Prescribed medicine" /></div><div className="field"><label htmlFor="consult-dosage">Dose</label><input id="consult-dosage" maxLength={120} value={dosage} onChange={event => setDosage(event.target.value)} placeholder="e.g. 5 mg" required={Boolean(medicine.trim())} /></div></div>
          {medicine.trim() && <><div className="form-grid"><div className="field"><label htmlFor="consult-frequency">Frequency *</label><input id="consult-frequency" required maxLength={120} value={frequency} onChange={event => setFrequency(event.target.value)} placeholder="e.g. once daily" /></div><div className="field"><label htmlFor="consult-duration">Duration</label><input id="consult-duration" maxLength={80} value={duration} onChange={event => setDuration(event.target.value)} placeholder="e.g. 7 days" /></div></div><div className="field"><label htmlFor="consult-ingredients">Verified active ingredients</label><input id="consult-ingredients" value={ingredients} onChange={event => { setIngredients(event.target.value); setAllergyReviewed(false); }} placeholder="Comma-separated; leave blank if unverified"/><span className="row-sub">Allergy checks use only active ingredients you have verified.</span></div></>}
          <div className="field"><label htmlFor="consult-investigation">Investigation</label><input id="consult-investigation" maxLength={200} value={investigation} onChange={event => setInvestigation(event.target.value)} placeholder="Test requested, if any" /></div>
          <div className="field"><label htmlFor="consult-followup">Follow-up instructions</label><textarea id="consult-followup" maxLength={1000} value={followUp} onChange={event => setFollowUp(event.target.value)} placeholder="Follow-up plan, if applicable" /></div>
          {allergyConflict && <label className="check-row"><input type="checkbox" checked={allergyReviewed} onChange={event => setAllergyReviewed(event.target.checked)} /><span>I reviewed the confirmed allergy and verified this medicine’s active ingredients.</span></label>}
          <button className="btn btn-primary" disabled={busy || loadingPatients || loadingContext || !patient?.canWrite || !patientId}><Save size={15} />{busy ? 'Saving visit…' : 'Save visit to patient record'}</button>
        </form>
      </Card>
      <Card className="section-card"><CardHeading title="Authorized patient context" action={patient ? <Status tone="blue">Source records</Status> : undefined} />
        {!patientId ? <div className="record-preview"><p>Select a patient to review their accessible history before documenting the visit.</p></div> : loadingContext ? <div className="record-preview" role="status">Loading authorized history…</div> : context ? <div className="grid" style={{ gap: 12 }}>
          <section><h3 className="row-title">Confirmed allergies</h3>{context.allergies.filter(item => item.source_status === 'clinician_confirmed').length ? context.allergies.filter(item => item.source_status === 'clinician_confirmed').map((item, i) => <div className="record-preview" key={`${item.substance}-${i}`} style={{ marginTop: 8 }}><strong>{item.substance}</strong><p>{item.reaction || 'Reaction not recorded'} · clinician confirmed</p></div>) : <p className="small muted">No clinician-confirmed allergies in accessible records.</p>}</section>
          <section><h3 className="row-title">Current medicines</h3>{context.medications.filter(item => item.status === 'active').length ? context.medications.filter(item => item.status === 'active').map((item, i) => <div className="record-preview" key={`${item.name}-${i}`} style={{ marginTop: 8 }}><strong>{item.name}</strong><p>{[item.dosage, item.frequency, item.source_status].filter(Boolean).join(' · ')}</p></div>) : <p className="small muted">No active medicines recorded.</p>}</section>
          <section><h3 className="row-title">Recent diagnoses</h3>{context.diagnoses.slice(0, 5).map((item, i) => <p className="small muted" key={`${item.name}-${i}`} style={{ marginTop: 7 }}>{item.name} · {item.source_status}</p>)}{!context.diagnoses.length && <p className="small muted">No diagnoses recorded.</p>}</section>
          <section><h3 className="row-title">Recent visits</h3>{context.visits.slice(0, 3).map((item, i) => <p className="small muted" key={`${item.occurred_at}-${i}`} style={{ marginTop: 7 }}>{new Date(item.occurred_at).toLocaleDateString()} · {item.institution} · {item.reason || 'Visit'}</p>)}{!context.visits.length && <p className="small muted">No previous visits recorded.</p>}</section>
          {!patient?.canWrite && <div className="offline-banner"><FilePlus2 size={15}/> This patient has granted read access only. Ask them to create a pass with “Allow doctor to add visit records” enabled.</div>}
        </div> : null}
        {allergyConflict && <div className="alert" role="alert" style={{ marginTop: 12 }}><AlertTriangle size={17}/><span>One or more verified ingredients match a clinician-confirmed allergy. Review before saving.</span></div>}
      </Card>
    </div>
    {generated && <PrescriptionPreview patientName={patient?.name ?? ''} reason={reason} diagnosis={diagnosis} medicines={previewMedicines} investigation={investigation} followUp={followUp} />}
    {savedVisit && <div className="modal-backdrop" role="presentation"><Card className="section-card" role="dialog" aria-modal={true} aria-labelledby="visit-saved-title" style={{ width: 'min(440px, 100%)', margin: 'auto', textAlign: 'center' }}><CardHeading title="Visit saved"/><p className="small muted">The consultation and clinical details were added to the patient’s record.</p><div className="dialog-actions" style={{ justifyContent: 'center' }}><button className="btn btn-secondary" onClick={() => router.push(`/doctor/patients/${patientId}`)}>View patient record</button><button className="btn btn-primary" onClick={() => router.push(`/doctor/consultation/${savedVisit}`)}>View visit</button></div></Card></div>}
  </div>;
}
