-- CareBridge AI: memory safety layer (additive, safe to re-run).
-- Adds: stop reasons + correction history, brand->ingredient mapping, drug classes,
-- repeat-test windows, prescription safety check, and patient-initiated history deletion.
-- Reference data is a small demo seed. Clinical review is required before real use.

alter table public.medications add column if not exists stop_reason text;
alter table public.medications add column if not exists stop_category text;
alter table public.medications add column if not exists superseded_by uuid references public.medications(id) on delete set null;
alter table public.medications drop constraint if exists medications_stop_category_check;
alter table public.medications add constraint medications_stop_category_check
  check (stop_category is null or stop_category in ('side_effect','no_response','allergy','completed','dose_change','other'));

create table if not exists public.drug_brands (
  brand text primary key,
  ingredients text[] not null
);
create table if not exists public.drug_classes (
  ingredient text primary key,
  drug_class text not null
);
create table if not exists public.test_catalog (
  test_key text primary key,
  repeat_window_days int not null check (repeat_window_days > 0)
);
alter table public.drug_brands enable row level security;
alter table public.drug_classes enable row level security;
alter table public.test_catalog enable row level security;
drop policy if exists drug_brands_read on public.drug_brands;
create policy drug_brands_read on public.drug_brands for select to authenticated using (true);
drop policy if exists drug_classes_read on public.drug_classes;
create policy drug_classes_read on public.drug_classes for select to authenticated using (true);
drop policy if exists test_catalog_read on public.test_catalog;
create policy test_catalog_read on public.test_catalog for select to authenticated using (true);

insert into public.drug_brands(brand, ingredients) values
 ('augmentin', array['amoxicillin','clavulanic acid']),
 ('mox', array['amoxicillin']),
 ('novamox', array['amoxicillin']),
 ('azithral', array['azithromycin']),
 ('zithromax', array['azithromycin']),
 ('crocin', array['paracetamol']),
 ('dolo 650', array['paracetamol']),
 ('calpol', array['paracetamol']),
 ('brufen', array['ibuprofen']),
 ('combiflam', array['ibuprofen','paracetamol']),
 ('voveran', array['diclofenac']),
 ('ecosprin', array['aspirin']),
 ('glycomet', array['metformin']),
 ('amaryl', array['glimepiride']),
 ('telma', array['telmisartan']),
 ('amlokind', array['amlodipine']),
 ('storvas', array['atorvastatin']),
 ('pan 40', array['pantoprazole']),
 ('omez', array['omeprazole']),
 ('ciplox', array['ciprofloxacin']),
 ('taxim-o', array['cefixime']),
 ('monocef', array['ceftriaxone']),
 ('bactrim', array['sulfamethoxazole','trimethoprim']),
 ('septran', array['sulfamethoxazole','trimethoprim']),
 ('cardace', array['ramipril']),
 ('envas', array['enalapril'])
on conflict (brand) do nothing;

insert into public.drug_classes(ingredient, drug_class) values
 ('amoxicillin','penicillin'),('clavulanic acid','penicillin'),('ampicillin','penicillin'),('penicillin','penicillin'),
 ('cefixime','cephalosporin'),('ceftriaxone','cephalosporin'),('cefuroxime','cephalosporin'),
 ('ibuprofen','nsaid'),('diclofenac','nsaid'),('aspirin','nsaid'),('naproxen','nsaid'),
 ('sulfamethoxazole','sulfonamide'),('trimethoprim','sulfonamide'),
 ('ramipril','ace_inhibitor'),('enalapril','ace_inhibitor')
on conflict (ingredient) do nothing;

insert into public.test_catalog(test_key, repeat_window_days) values
 ('hba1c',90),('lipid',90),('tsh',60),('thyroid',60),('lft',30),('liver function',30),
 ('creatinine',14),('kidney function',14),('cbc',7),('complete blood count',7),
 ('hemoglobin',14),('urine routine',7),('ecg',7),('chest x-ray',14),('blood sugar',3)
on conflict (test_key) do nothing;

-- Safety check for a proposed prescription. Accepts brand names or ingredients.
create or replace function public.check_prescription(target_patient uuid, drug_names text[])
returns table(alert_type text, severity text, drug text, detail text)
language plpgsql stable security definer set search_path=public
as $$
begin
  if not public.can_read_patient(target_patient) then raise exception 'Not authorized for this patient'; end if;
  return query
  with input as (
    select d.name as drug_name, coalesce(b.ingredients, array[lower(btrim(d.name))]) as ingredients
    from unnest(drug_names) as d(name)
    left join public.drug_brands b on b.brand = lower(btrim(d.name))
  ),
  cand as (
    select i.drug_name, lower(x.ing) as ing, dc.drug_class
    from input i
    cross join lateral unnest(i.ingredients) as x(ing)
    left join public.drug_classes dc on dc.ingredient = lower(x.ing)
  ),
  al as (
    select a.substance, a.source_status, lower(t.term) as term
    from public.allergies a
    cross join lateral unnest(a.ingredients || array[a.substance]) as t(term)
    where a.patient_id = target_patient
  ),
  al_class as (
    select al.substance, al.source_status, al.term, dc.drug_class
    from al
    left join public.drug_classes dc on dc.ingredient = al.term or dc.drug_class = al.term
  )
  select distinct 'allergy_exact'::text, 'high'::text, c.drug_name,
    ('Matches recorded allergy to ' || a.substance || ' (' || a.source_status || ')')::text
  from cand c join al a on a.term = c.ing
  union
  select distinct 'allergy_class'::text, 'medium'::text, c.drug_name,
    ('Same drug class (' || c.drug_class || ') as recorded allergy to ' || ac.substance || '. Clinician review needed.')::text
  from cand c
  join al_class ac on c.drug_class is not null and c.drug_class = ac.drug_class
  where not exists (select 1 from al where al.term = c.ing)
  union
  select distinct 'failed_before'::text, 'medium'::text, c.drug_name,
    ('Previously stopped (' || coalesce(m.stop_category,'unknown') || ')' || coalesce(': ' || m.stop_reason,'') || ' on ' || coalesce(m.stopped_at::text,'unknown date'))::text
  from cand c
  join public.medications m on m.patient_id = target_patient and m.status = 'stopped'
    and m.stop_category in ('side_effect','no_response','allergy')
    and c.ing = any (select lower(z) from unnest(m.ingredients) as z)
  union
  select distinct 'duplicate_therapy'::text, 'low'::text, c.drug_name,
    ('Already taking ' || m.name || ' with the same ingredient')::text
  from cand c
  join public.medications m on m.patient_id = target_patient and m.status = 'active'
    and c.ing = any (select lower(z) from unnest(m.ingredients) as z);
end;
$$;
revoke all on function public.check_prescription(uuid, text[]) from public;
grant execute on function public.check_prescription(uuid, text[]) to authenticated;

-- Was this test done recently? Windows are advisory defaults; default window is 7 days.
create or replace function public.check_repeat_test(target_patient uuid, test text)
returns table(is_recent boolean, last_performed timestamptz, days_since int, window_days int, hospital text)
language plpgsql stable security definer set search_path=public
as $$
declare
  win int;
begin
  if not public.can_read_patient(target_patient) then raise exception 'Not authorized for this patient'; end if;
  select tc.repeat_window_days into win from public.test_catalog tc
    where lower(test) like '%' || tc.test_key || '%'
    order by length(tc.test_key) desc limit 1;
  win := coalesce(win, 7);
  return query
  select (now() - i.performed_at) < make_interval(days => win),
         i.performed_at,
         extract(day from now() - i.performed_at)::int,
         win,
         v.institution
  from public.investigations i
  left join public.visits v on v.id = i.visit_id
  where i.patient_id = target_patient and lower(i.test_name) = lower(btrim(test))
  order by i.performed_at desc limit 1;
end;
$$;
revoke all on function public.check_repeat_test(uuid, text) from public;
grant execute on function public.check_repeat_test(uuid, text) to authenticated;

-- Stop a medicine or change its dose/frequency, keeping history.
create or replace function public.correct_medication(
  med_id uuid,
  new_dosage text default null,
  new_frequency text default null,
  stop_now boolean default false,
  reason text default null,
  category text default null
)
returns uuid language plpgsql security definer set search_path=public
as $$
declare
  old_row public.medications%rowtype;
  new_id uuid;
  new_source public.record_source_status;
begin
  select * into old_row from public.medications where id = med_id for update;
  if old_row.id is null then raise exception 'Medication not found'; end if;
  if old_row.status = 'stopped' then raise exception 'Medication is already stopped'; end if;
  if not public.can_write_patient(old_row.patient_id) then raise exception 'Not authorized to change this record'; end if;
  if stop_now then
    update public.medications set status = 'stopped', stopped_at = current_date,
      stop_reason = nullif(btrim(reason), ''), stop_category = coalesce(category, 'other'), updated_at = now()
    where id = med_id;
    return med_id;
  end if;
  if new_dosage is null and new_frequency is null then raise exception 'Provide a new dosage, a new frequency, or stop the medicine'; end if;
  new_source := case when public.current_app_role() = 'doctor' then 'clinician_confirmed'::public.record_source_status else 'patient_reported'::public.record_source_status end;
  if not public.can_write_patient_source(old_row.patient_id, new_source) then raise exception 'Not authorized to write this record type'; end if;
  insert into public.medications(patient_id, visit_id, name, ingredients, strength, dosage, frequency, duration, status, prescribed_by, started_at, source_status)
  values(old_row.patient_id, old_row.visit_id, old_row.name, old_row.ingredients, old_row.strength,
    coalesce(new_dosage, old_row.dosage), coalesce(new_frequency, old_row.frequency), old_row.duration,
    'active', old_row.prescribed_by, current_date, new_source)
  returning id into new_id;
  update public.medications set status = 'stopped', stopped_at = current_date,
    stop_reason = coalesce(nullif(btrim(reason), ''), 'Dose or frequency changed'),
    stop_category = 'dose_change', superseded_by = new_id, updated_at = now()
  where id = med_id;
  return new_id;
end;
$$;
revoke all on function public.correct_medication(uuid, text, text, boolean, text, text) from public;
grant execute on function public.correct_medication(uuid, text, text, boolean, text, text) to authenticated;

-- Patient deletes their clinical history. Returns storage object paths; the server route
-- must remove those files from the 'medical-records' bucket afterwards.
create or replace function public.delete_my_history()
returns text[] language plpgsql security definer set search_path=public
as $$
declare
  pid uuid;
  paths text[];
begin
  select id into pid from public.patients where profile_id = auth.uid();
  if pid is null then raise exception 'Only a patient can delete their own history'; end if;
  select coalesce(array_agg(object_path), '{}') into paths from public.medical_documents where patient_id = pid;
  delete from public.investigations where patient_id = pid;
  delete from public.medications where patient_id = pid;
  delete from public.allergies where patient_id = pid;
  delete from public.diagnoses where patient_id = pid;
  delete from public.medical_documents where patient_id = pid;
  delete from public.visits where patient_id = pid;
  update public.consents set revoked_at = now() where patient_id = pid and revoked_at is null;
  update public.temporary_share_tokens set revoked_at = now() where patient_id = pid and revoked_at is null;
  insert into public.audit_logs(actor_profile_id, patient_id, action, resource_type, details)
  values(auth.uid(), pid, 'delete_history', 'patient', jsonb_build_object('documents_removed', coalesce(array_length(paths, 1), 0)));
  return paths;
end;
$$;
revoke all on function public.delete_my_history() from public;
grant execute on function public.delete_my_history() to authenticated;
