alter table public.profiles add column if not exists preferences jsonb not null default '{}'::jsonb;
alter table public.visits add column if not exists follow_up text;

drop policy if exists profiles_authorized_patient_read on public.profiles;
create policy profiles_authorized_patient_read on public.profiles for select
 using(exists(select 1 from public.patients p where p.profile_id=profiles.id and public.can_read_patient(p.id)));

create or replace function public.can_write_patient(target_patient uuid)
returns boolean language sql stable security definer set search_path=public
as $$
 select exists(select 1 from public.patients p where p.id=target_patient and p.profile_id=auth.uid())
 or exists(select 1 from public.caregiver_permissions cp where cp.patient_id=target_patient and cp.caregiver_profile_id=auth.uid() and cp.revoked_at is null and (cp.expires_at is null or cp.expires_at>now()) and coalesce((cp.permissions->>'write')::boolean,false))
 or exists(select 1 from public.consents c join public.doctors d on d.profile_id=c.grantee_profile_id where c.patient_id=target_patient and d.profile_id=auth.uid() and c.revoked_at is null and (c.expires_at is null or c.expires_at>now()) and coalesce((c.permissions->>'write')::boolean,false));
$$;

create or replace function public.can_write_patient_source(target_patient uuid, source public.record_source_status)
returns boolean language sql stable security definer set search_path=public
as $$
 select case
  when exists(select 1 from public.patients p where p.id=target_patient and p.profile_id=auth.uid())
    then source='patient_reported'
  when public.current_app_role()='caregiver'
    then public.can_write_patient(target_patient) and source='patient_reported'
  when public.current_app_role()='doctor'
    then public.can_write_patient(target_patient) and source='clinician_confirmed'
  else false
 end;
$$;

drop policy if exists profiles_self_update on public.profiles;
create policy profiles_self_update on public.profiles for update
 using(id=auth.uid()) with check(id=auth.uid() and role=public.current_app_role());
drop policy if exists visits_authorized_insert on public.visits;
create policy visits_authorized_insert on public.visits for insert
 with check(public.can_write_patient_source(patient_id,source_status));
drop policy if exists diagnoses_authorized_insert on public.diagnoses;
create policy diagnoses_authorized_insert on public.diagnoses for insert
 with check(public.can_write_patient_source(patient_id,source_status));
drop policy if exists medications_authorized_insert on public.medications;
create policy medications_authorized_insert on public.medications for insert
 with check(public.can_write_patient_source(patient_id,source_status));
drop policy if exists medications_authorized_update on public.medications;
create policy medications_authorized_update on public.medications for update
 using(public.can_write_patient(patient_id)) with check(public.can_write_patient(patient_id));
drop policy if exists allergies_authorized_insert on public.allergies;
create policy allergies_authorized_insert on public.allergies for insert
 with check(public.can_write_patient_source(patient_id,source_status));
drop policy if exists investigations_authorized_insert on public.investigations;
create policy investigations_authorized_insert on public.investigations for insert
 with check(public.can_write_patient_source(patient_id,source_status));
drop policy if exists documents_authorized_insert on public.medical_documents;
create policy documents_authorized_insert on public.medical_documents for insert
 with check(uploaded_by=auth.uid() and public.can_write_patient_source(patient_id,source_status));

create or replace function public.write_audit_event()
returns trigger language plpgsql security definer set search_path=public
as $$
declare
  row_data jsonb;
  target_patient uuid;
  resource uuid;
begin
  row_data=case when tg_op='DELETE' then to_jsonb(old) else to_jsonb(new) end;
  target_patient=nullif(row_data->>'patient_id','')::uuid;
  resource=nullif(row_data->>'id','')::uuid;
  insert into public.audit_logs(actor_profile_id,patient_id,action,resource_type,resource_id,details)
  values(auth.uid(),target_patient,lower(tg_op),tg_table_name,resource,jsonb_build_object('source_status',row_data->>'source_status'));
  if tg_op='DELETE' then return old; end if;
  return new;
end;
$$;

drop trigger if exists audit_visits on public.visits;
create trigger audit_visits after insert or update or delete on public.visits for each row execute function public.write_audit_event();
drop trigger if exists audit_diagnoses on public.diagnoses;
create trigger audit_diagnoses after insert or update or delete on public.diagnoses for each row execute function public.write_audit_event();
drop trigger if exists audit_medications on public.medications;
create trigger audit_medications after insert or update or delete on public.medications for each row execute function public.write_audit_event();
drop trigger if exists audit_allergies on public.allergies;
create trigger audit_allergies after insert or update or delete on public.allergies for each row execute function public.write_audit_event();
drop trigger if exists audit_investigations on public.investigations;
create trigger audit_investigations after insert or update or delete on public.investigations for each row execute function public.write_audit_event();
drop trigger if exists audit_medical_documents on public.medical_documents;
create trigger audit_medical_documents after insert or update or delete on public.medical_documents for each row execute function public.write_audit_event();

create or replace function public.create_patient_share_token(valid_for interval default interval '24 hours',allow_clinical_write boolean default false)
returns table(share_token text, token_id uuid, expires_at timestamptz)
language plpgsql security definer set search_path=public
as $$
declare
  target_patient uuid;
  token_value text;
  consent_value uuid;
  token_identifier uuid;
  expiry timestamptz;
begin
  select id into target_patient from public.patients where profile_id=auth.uid();
  if target_patient is null then raise exception 'Patient profile not found'; end if;
  if valid_for<=interval '0 seconds' or valid_for>interval '7 days' then raise exception 'Expiry must be within seven days'; end if;
  expiry=now()+valid_for;
  insert into public.consents(patient_id,purpose,permissions,expires_at)
  values(target_patient,'Temporary patient initiated share',jsonb_build_object('read',true,'write',coalesce(allow_clinical_write,false)),expiry)
  returning id into consent_value;
  token_value=encode(gen_random_bytes(32),'hex');
  insert into public.temporary_share_tokens(patient_id,token_hash,consent_id,expires_at)
  values(target_patient,encode(digest(token_value,'sha256'),'hex'),consent_value,expiry)
  returning id into token_identifier;
  insert into public.audit_logs(actor_profile_id,patient_id,action,resource_type,resource_id,details)
  values(auth.uid(),target_patient,'create','temporary_share_token',consent_value,jsonb_build_object('expires_at',expiry,'permissions',case when allow_clinical_write then 'read and add visit records' else 'read-only' end));
  return query select token_value,token_identifier,expiry;
end;
$$;
revoke all on function public.create_patient_share_token(interval,boolean) from public;
grant execute on function public.create_patient_share_token(interval,boolean) to authenticated;

create or replace function public.revoke_patient_share_token(token_identifier uuid)
returns boolean language plpgsql security definer set search_path=public
as $$
declare token_row public.temporary_share_tokens%rowtype;
begin
  select * into token_row from public.temporary_share_tokens
   where id=token_identifier and revoked_at is null;
  if token_row.id is null or not exists(select 1 from public.patients where id=token_row.patient_id and profile_id=auth.uid()) then return false; end if;
  update public.temporary_share_tokens set revoked_at=now() where id=token_row.id;
  update public.consents set revoked_at=now() where id=token_row.consent_id;
  insert into public.audit_logs(actor_profile_id,patient_id,action,resource_type,resource_id)
  values(auth.uid(),token_row.patient_id,'revoke','temporary_share_token',token_row.id);
  return true;
end;
$$;
revoke all on function public.revoke_patient_share_token(uuid) from public;
grant execute on function public.revoke_patient_share_token(uuid) to authenticated;

create or replace function public.redeem_patient_share_token(raw_token text)
returns uuid language plpgsql security definer set search_path=public
as $$
declare
  doctor_profile uuid;
  token_row public.temporary_share_tokens%rowtype;
begin
  select id into doctor_profile from public.profiles where id=auth.uid() and role='doctor';
  if doctor_profile is null then raise exception 'A doctor account is required to redeem a patient share'; end if;
  select * into token_row from public.temporary_share_tokens
   where token_hash=encode(digest(raw_token,'sha256'),'hex')
     and revoked_at is null and expires_at>now()
   for update;
  if token_row.id is null then raise exception 'This sharing pass is invalid, expired, or already used'; end if;
  update public.consents set grantee_profile_id=doctor_profile where id=token_row.consent_id and revoked_at is null and expires_at>now();
  if not found then raise exception 'This sharing pass is no longer active'; end if;
  update public.temporary_share_tokens set revoked_at=now() where id=token_row.id;
  insert into public.audit_logs(actor_profile_id,patient_id,action,resource_type,resource_id,details)
  values(doctor_profile,token_row.patient_id,'redeem','temporary_share_token',token_row.id,jsonb_build_object('consent_id',token_row.consent_id));
  return token_row.patient_id;
end;
$$;
revoke all on function public.redeem_patient_share_token(text) from public;
grant execute on function public.redeem_patient_share_token(text) to authenticated;

create or replace function public.create_doctor_consultation(
  target_patient uuid,
  visit_reason text,
  diagnosis_name text default null,
  medicine_name text default null,
  medicine_dosage text default null,
  medicine_frequency text default null,
  medicine_duration text default null,
  medicine_ingredients text[] default '{}',
  investigation_name text default null,
  follow_up_instructions text default null,
  allergy_reviewed boolean default false
)
returns table(visit_id uuid,allergy_conflict boolean)
language plpgsql security definer set search_path=public
as $$
declare
  doctor_id uuid;
  detected_conflict boolean=false;
begin
  select id into doctor_id from public.doctors where profile_id=auth.uid();
  if doctor_id is null or public.current_app_role()<>'doctor' then raise exception 'Authorized doctor account required'; end if;
  if not public.can_write_patient_source(target_patient,'clinician_confirmed') then raise exception 'Patient has not authorized adding clinical records'; end if;
  if length(trim(coalesce(visit_reason,'')))<3 then raise exception 'Consultation reason is required'; end if;
  if medicine_name is not null and btrim(medicine_name)<>'' then
    select exists(
      select 1 from public.allergies allergy
      where allergy.patient_id=target_patient and allergy.source_status='clinician_confirmed'
        and exists(
          select 1
          from unnest(coalesce(medicine_ingredients,'{}')) as candidate(ingredient)
          cross join unnest(allergy.ingredients) as known(ingredient)
          where lower(candidate.ingredient)=lower(known.ingredient)
        )
    ) into detected_conflict;
  end if;
  if detected_conflict and not allergy_reviewed then raise exception 'Potential allergy conflict: verify the active ingredients and confirm review before saving'; end if;
  insert into public.visits(patient_id,doctor_id,institution,reason,occurred_at,source_status,follow_up)
  values(target_patient,doctor_id,coalesce((select institution from public.doctors where id=doctor_id),'CareBridge'),trim(visit_reason),now(),'clinician_confirmed',nullif(trim(coalesce(follow_up_instructions,'')),''))
  returning id into visit_id;
  if nullif(trim(coalesce(diagnosis_name,'')),'') is not null then
    insert into public.diagnoses(patient_id,visit_id,name,source_status,diagnosed_at)
    values(target_patient,visit_id,trim(diagnosis_name),'clinician_confirmed',now());
  end if;
  if nullif(trim(coalesce(medicine_name,'')),'') is not null then
    insert into public.medications(patient_id,visit_id,name,ingredients,dosage,frequency,duration,status,prescribed_by,started_at,source_status)
    values(target_patient,visit_id,trim(medicine_name),coalesce(medicine_ingredients,'{}'),nullif(trim(medicine_dosage),''),nullif(trim(medicine_frequency),''),nullif(trim(medicine_duration),''),'active',doctor_id,current_date,'clinician_confirmed');
  end if;
  if nullif(trim(coalesce(investigation_name,'')),'') is not null then
    insert into public.investigations(patient_id,visit_id,test_name,result,performed_at,source_status)
    values(target_patient,visit_id,trim(investigation_name),'{}'::jsonb,now(),'clinician_confirmed');
  end if;
  return query select visit_id,detected_conflict;
end;
$$;
revoke all on function public.create_doctor_consultation(uuid,text,text,text,text,text,text,text[],text,text,boolean) from public;
grant execute on function public.create_doctor_consultation(uuid,text,text,text,text,text,text,text[],text,text,boolean) to authenticated;
