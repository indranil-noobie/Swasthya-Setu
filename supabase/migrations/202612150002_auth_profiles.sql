-- Create a patient profile when a patient signs up. Doctor accounts are
-- provisioned separately by a trusted administrator; user metadata cannot
-- grant a doctor role.
create or replace function public.handle_new_patient_user()
returns trigger
language plpgsql
security definer
set search_path=public
as $$
declare
  created_patient_id uuid;
begin
  insert into public.profiles(id,role,full_name)
  values(new.id,'patient',coalesce(nullif(trim(new.raw_user_meta_data->>'full_name'),''),'Patient'))
  on conflict(id) do nothing;

  insert into public.patients(profile_id)
  values(new.id)
  on conflict(profile_id) do nothing
  returning id into created_patient_id;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created_patient on auth.users;
create trigger on_auth_user_created_patient
  after insert on auth.users
  for each row execute procedure public.handle_new_patient_user();

create policy profiles_self_update on public.profiles
  for update using(id=auth.uid()) with check(id=auth.uid() and role='patient');
create policy patients_owner_update on public.patients
  for update using(profile_id=auth.uid()) with check(profile_id=auth.uid());
create policy consents_owner_insert on public.consents
  for insert with check(exists(select 1 from public.patients p where p.id=patient_id and p.profile_id=auth.uid()));
create policy consents_owner_update on public.consents
  for update using(exists(select 1 from public.patients p where p.id=patient_id and p.profile_id=auth.uid()))
  with check(exists(select 1 from public.patients p where p.id=patient_id and p.profile_id=auth.uid()));
create policy caregiver_permissions_owner_insert on public.caregiver_permissions
  for insert with check(granted_by=auth.uid() and exists(select 1 from public.patients p where p.id=patient_id and p.profile_id=auth.uid()));
create policy caregiver_permissions_owner_update on public.caregiver_permissions
  for update using(exists(select 1 from public.patients p where p.id=patient_id and p.profile_id=auth.uid()))
  with check(exists(select 1 from public.patients p where p.id=patient_id and p.profile_id=auth.uid()));

-- The project uses a private bucket. Upload paths must begin with the owning
-- patient UUID, and database metadata is still required for application use.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('medical-records','medical-records',false,10485760,array['application/pdf','image/jpeg','image/png','image/webp'])
on conflict(id) do update set public=false,file_size_limit=10485760,allowed_mime_types=excluded.allowed_mime_types;

create policy medical_records_owner_upload on storage.objects
  for insert to authenticated with check(bucket_id='medical-records' and exists(
    select 1 from public.patients p where p.id::text=split_part(name,'/',1) and p.profile_id=auth.uid()
  ));
create policy medical_records_authorized_read on storage.objects
  for select to authenticated using(bucket_id='medical-records' and exists(
    select 1 from public.medical_documents d where d.bucket_name=bucket_id and d.object_path=name and public.can_read_patient(d.patient_id)
  ));
create policy medical_records_owner_delete on storage.objects
  for delete to authenticated using(bucket_id='medical-records' and exists(
    select 1 from public.patients p where p.id::text=split_part(name,'/',1) and p.profile_id=auth.uid()
  ));
