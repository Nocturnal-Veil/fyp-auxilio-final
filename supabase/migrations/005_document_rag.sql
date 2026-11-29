create extension if not exists vector;

create type public.document_status as enum ('processing', 'ready', 'failed');

create table public.documents (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  original_name text not null,
  storage_path text not null unique,
  mime_type text not null default 'application/pdf',
  file_size bigint not null check (file_size > 0 and file_size <= 10485760),
  page_count integer,
  status public.document_status not null default 'processing',
  error_message text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.document_chunks (
  id uuid primary key default gen_random_uuid(),
  document_id uuid not null references public.documents(id) on delete cascade,
  page_number integer not null check (page_number > 0),
  chunk_index integer not null check (chunk_index >= 0),
  chunk_text text not null check (char_length(trim(chunk_text)) > 0),
  embedding vector(1536) not null,
  created_at timestamptz not null default now(),
  unique (document_id, chunk_index)
);

alter table public.questions add column if not exists document_id uuid references public.documents(id) on delete cascade;
alter table public.interview_sessions add column if not exists document_id uuid references public.documents(id) on delete set null;

create index documents_user_created_idx on public.documents(user_id, created_at desc);
create index document_chunks_document_idx on public.document_chunks(document_id, chunk_index);
create index document_chunks_embedding_idx on public.document_chunks using ivfflat (embedding vector_cosine_ops) with (lists = 100);
create index questions_document_idx on public.questions(document_id) where document_id is not null;
create index interview_sessions_document_idx on public.interview_sessions(document_id) where document_id is not null;

create or replace function public.set_document_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger documents_set_updated_at
before update on public.documents
for each row execute procedure public.set_document_updated_at();

create or replace function public.match_document_chunks(
  p_document_id uuid,
  p_user_id uuid,
  p_query_embedding vector(1536),
  p_match_count integer default 8
)
returns table (
  id uuid,
  page_number integer,
  chunk_index integer,
  chunk_text text,
  similarity real
)
language sql
stable
security definer
set search_path = public
as $$
  select
    chunks.id,
    chunks.page_number,
    chunks.chunk_index,
    chunks.chunk_text,
    1 - (chunks.embedding <=> p_query_embedding) as similarity
  from public.document_chunks chunks
  join public.documents documents on documents.id = chunks.document_id
  where chunks.document_id = p_document_id
    and documents.user_id = p_user_id
    and documents.status = 'ready'
  order by chunks.embedding <=> p_query_embedding
  limit greatest(1, least(p_match_count, 20));
$$;

alter table public.documents enable row level security;
alter table public.document_chunks enable row level security;

create policy "Users manage their own documents"
  on public.documents for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Users view chunks in their documents"
  on public.document_chunks for select to authenticated
  using (exists (
    select 1 from public.documents
    where documents.id = document_id and documents.user_id = (select auth.uid())
  ));

grant select, insert, update, delete on public.documents to authenticated;
grant select on public.document_chunks to authenticated;
grant select, insert, update, delete on public.documents to service_role;
grant select, insert, update, delete on public.document_chunks to service_role;
grant execute on function public.match_document_chunks(uuid, uuid, vector, integer) to service_role;

insert into storage.buckets (id, name, public)
values ('documents', 'documents', false)
on conflict (id) do update set public = excluded.public;
