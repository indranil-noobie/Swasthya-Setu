-- CareBridge AI initial PostgreSQL schema.
-- Apply with: supabase db push. Application writes must go through an
-- authenticated server and must create audit events in the same transaction.
create extension if not exists pgcrypto;

create type public.app_role as enum ('patient','doctor','caregiver');
create type public.record_source_status as enum ('patient_reported','clinician_confirmed','ai_extracted');
create type public.medication_status as enum ('active','stopped');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role public.app_role not null,
  full_name text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table public.patients (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null unique references public.profiles(id) on delete cascade,
  date_of_birth date,
  blood_group text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table public.doctors (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null unique references public.profiles(id) on delete cascade,
  specialty text,
  institution text,
  license_identifier text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table public.caregiver_permissions (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.patients(id) on delete cascade,
  caregiver_profile_id uuid not null references public.profiles(id) on delete cascade,
  granted_by uuid not null references public.profiles(id),
  permissions jsonb not null default '{"read":true,"write":false}'::jsonb,
  expires_at timestamptz,
  revoked_at timestamptz,
  created_at timestamptz not null default now(),
  unique(patient_id, caregiver_profile_id)
);
create table public.visits (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.patients(id) on delete cascade,
  doctor_id uuid references public.doctors(id) on delete set null,
  institution text not null,
  reason text,
  occurred_at timestamptz not null,
  source_status public.record_source_status not null default 'clinician_confirmed',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table public.diagnoses (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.patients(id) on delete cascade,
  visit_id uuid references public.visits(id) on delete set null,
  name text not null,
  code_system text,
  code text,
  source_status public.record_source_status not null,
  source_document_id uuid,
  diagnosed_at timestamptz,
  created_at timestamptz not null default now()
);
create table public.medications (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.patients(id) on delete cascade,
  visit_id uuid references public.visits(id) on delete set null,
  name text not null,
  ingredients text[] not null default '{}',
  strength text,
  dosage text,
  frequency text,
  duration text,
  status public.medication_status not null default 'active',
  prescribed_by uuid references public.doctors(id) on delete set null,
  started_at date,
  stopped_at date,
  source_status public.record_source_status not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check ((status = 'active' and stopped_at is null) or status = 'stopped')
);
create table public.allergies (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.patients(id) on delete cascade,
  substance text not null,
  ingredients text[] not null default '{}',
  reaction text,
  severity text,
  source_status public.record_source_status not null,
  source_document_id uuid,
  verified_by uuid references public.doctors(id) on delete set null,
  verified_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table public.investigations (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.patients(id) on delete cascade,
  visit_id uuid references public.visits(id) on delete set null,
  test_name text not null,
  result jsonb not null default '{}'::jsonb,
  performed_at timestamptz not null,
  source_status public.record_source_status not null,
  source_document_id uuid,
  created_at timestamptz not null default now()
);
create table public.medical_documents (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.patients(id) on delete cascade,
  uploaded_by uuid not null references public.profiles(id),
  visit_id uuid references public.visits(id) on delete set null,
  bucket_name text not null default 'medical-records',
  object_path text not null unique,
  media_type text not null,
  display_name text not null,
  extracted_text text,
  source_status public.record_source_status not null default 'patient_reported',
  document_date date,
  created_at timestamptz not null default now()
);
alter table public.diagnoses add constraint diagnoses_source_document_fk foreign key(source_document_id) references public.medical_documents(id) on delete set null;
alter table public.allergies add constraint allergies_source_document_fk foreign key(source_document_id) references public.medical_documents(id) on delete set null;
alter table public.investigations add constraint investigations_source_document_fk foreign key(source_document_id) references public.medical_documents(id) on delete set null;
create table public.consents (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.patients(id) on delete cascade,
  grantee_profile_id uuid references public.profiles(id) on delete cascade,
  purpose text not null,
  permissions jsonb not null default '{"read":true,"write":false}'::jsonb,
  granted_at timestamptz not null default now(),
  expires_at timestamptz,
  revoked_at timestamptz,
  created_at timestamptz not null default now()
);
create table public.temporary_share_tokens (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.patients(id) on delete cascade,
  token_hash text not null unique,
  consent_id uuid not null references public.consents(id) on delete cascade,
  expires_at timestamptz not null,
  revoked_at timestamptz,
  created_at timestamptz not null default now()
);
create table public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_profile_id uuid references public.profiles(id) on delete set null,
  patient_id uuid references public.patients(id) on delete set null,
  action text not null,
  resource_type text not null,
  resource_id uuid,
  request_id text,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index visits_patient_date_idx on public.visits(patient_id,occurred_at desc);
create index diagnoses_patient_date_idx on public.diagnoses(patient_id,diagnosed_at desc);
create index medications_patient_status_idx on public.medications(patient_id,status);
create index allergies_patient_idx on public.allergies(patient_id);
create index investigations_patient_test_date_idx on public.investigations(patient_id,test_name,performed_at desc);
create index documents_patient_date_idx on public.medical_documents(patient_id,document_date desc);
create index consents_patient_expiry_idx on public.consents(patient_id,expires_at) where revoked_at is null;
create index tokens_expiry_idx on public.temporary_share_tokens(expires_at) where revoked_at is null;
create index audit_patient_created_idx on public.audit_logs(patient_id,created_at desc);

create or replace function public.current_app_role()
returns public.app_role language sql stable security definer set search_path=public
as $$ select role from public.profiles where id=auth.uid() $$;
create or replace function public.can_read_patient(target_patient uuid)
returns boolean language sql stable security definer set search_path=public
as $$
 select exists(select 1 from public.patients p where p.id=target_patient and p.profile_id=auth.uid())
 or exists(select 1 from public.caregiver_permissions cp where cp.patient_id=target_patient and cp.caregiver_profile_id=auth.uid() and cp.revoked_at is null and (cp.expires_at is null or cp.expires_at>now()) and coalesce((cp.permissions->>'read')::boolean,false))
 or exists(select 1 from public.consents c join public.doctors d on d.profile_id=c.grantee_profile_id where c.patient_id=target_patient and d.profile_id=auth.uid() and c.revoked_at is null and (c.expires_at is null or c.expires_at>now()) and coalesce((c.permissions->>'read')::boolean,false));
$$;
alter table public.profiles enable row level security;
alter table public.patients enable row level security;
alter table public.doctors enable row level security;
alter table public.caregiver_permissions enable row level security;
alter table public.visits enable row level security;
alter table public.diagnoses enable row level security;
alter table public.medications enable row level security;
alter table public.allergies enable row level security;
alter table public.investigations enable row level security;
alter table public.medical_documents enable row level security;
alter table public.consents enable row level security;
alter table public.temporary_share_tokens enable row level security;
alter table public.audit_logs enable row level security;
create policy profiles_self_read on public.profiles for select using(id=auth.uid());
create policy patients_authorized_read on public.patients for select using(public.can_read_patient(id));
create policy doctors_self_read on public.doctors for select using(profile_id=auth.uid());
create policy caregiver_permission_owner_read on public.caregiver_permissions for select using(exists(select 1 from public.patients p where p.id=patient_id and p.profile_id=auth.uid()) or caregiver_profile_id=auth.uid());
create policy visits_authorized_read on public.visits for select using(public.can_read_patient(patient_id));
create policy diagnoses_authorized_read on public.diagnoses for select using(public.can_read_patient(patient_id));
create policy medications_authorized_read on public.medications for select using(public.can_read_patient(patient_id));
create policy allergies_authorized_read on public.allergies for select using(public.can_read_patient(patient_id));
create policy investigations_authorized_read on public.investigations for select using(public.can_read_patient(patient_id));
create policy documents_authorized_read on public.medical_documents for select using(public.can_read_patient(patient_id));
create policy consents_owner_read on public.consents for select using(exists(select 1 from public.patients p where p.id=patient_id and p.profile_id=auth.uid()) or grantee_profile_id=auth.uid());
create policy tokens_owner_read on public.temporary_share_tokens for select using(exists(select 1 from public.patients p where p.id=patient_id and p.profile_id=auth.uid()));
create policy audit_actor_read on public.audit_logs for select using(actor_profile_id=auth.uid());
-- No client write policies are granted. Mutations must use server routes that
-- check consent, validate clinical inputs, and append audit records atomically.
-- Never expose SUPABASE_SERVICE_ROLE_KEY in NEXT_PUBLIC_* variables.
