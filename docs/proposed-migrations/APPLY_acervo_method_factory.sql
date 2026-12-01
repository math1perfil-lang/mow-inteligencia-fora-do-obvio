-- ACERVO DE FONTES + GRAVAÇÃO DO RASCUNHO (para o banco REAL do app)
-- Cole no SQL Editor do projeto Supabase do site (cwnuvxmjvmvzqltohhlj) e execute.
--
-- Escrito a partir da estrutura real (schema method_factory). Só CRIA coisas novas:
--   tabelas: method_factory.catalog_sources, catalog_source_texts, method_drafts
--   funções (schema public): gki_upsert_sources_v1, gki_store_source_text_v1,
--     gki_get_source_text_v1, gki_search_source_catalog_v1, gki_record_method_draft_v1
-- Não altera knowledge_sources nem nenhuma função existente. Se algo já existir com
-- esses nomes, o script ABORTA sem mudar nada (tudo roda numa transação).

begin;

do $pre$
begin
  if to_regclass('method_factory.briefs') is null then
    raise exception 'ABORTADO: method_factory.briefs não existe.';
  end if;
  if to_regprocedure('public.mow_factory_is_active_operator()') is null then
    raise exception 'ABORTADO: public.mow_factory_is_active_operator() não existe.';
  end if;
  if to_regclass('method_factory.catalog_sources') is not null
     or to_regclass('method_factory.catalog_source_texts') is not null
     or to_regclass('method_factory.method_drafts') is not null then
    raise exception 'ABORTADO: uma das tabelas novas já existe; confira antes de aplicar.';
  end if;
  if exists (
    select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and p.proname in ('gki_upsert_sources_v1', 'gki_store_source_text_v1', 'gki_get_source_text_v1',
                        'gki_search_source_catalog_v1', 'gki_record_method_draft_v1')
  ) then
    raise exception 'ABORTADO: alguma das 5 funções já existe em public; confira antes de aplicar.';
  end if;
end
$pre$;

create table method_factory.catalog_sources (
  id uuid primary key default gen_random_uuid(),
  provider text not null check (char_length(provider) between 1 and 100),
  provider_record_id text not null check (char_length(provider_record_id) between 1 and 300),
  title text not null check (char_length(title) between 1 and 2000),
  source_type text not null default 'article' check (char_length(source_type) between 1 and 200),
  canonical_url text,
  domain text check (domain is null or char_length(domain) <= 200),
  doi text check (doi is null or char_length(doi) <= 500),
  publication_year integer check (publication_year is null or publication_year between 1400 and 3000),
  language text check (language is null or char_length(language) <= 64),
  authors text[] not null default '{}',
  abstract text check (abstract is null or char_length(abstract) <= 20000),
  open_access_url text,
  license text check (license is null or char_length(license) <= 500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (provider, provider_record_id)
);
create index catalog_sources_domain_idx on method_factory.catalog_sources (domain);
create index catalog_sources_fts_idx on method_factory.catalog_sources
  using gin (to_tsvector('simple', coalesce(title, '') || ' ' || coalesce(abstract, '')));

create table method_factory.catalog_source_texts (
  source_id uuid primary key references method_factory.catalog_sources (id) on delete cascade,
  text_content text not null check (char_length(text_content) between 1 and 2000000),
  text_format text not null default 'plain' check (text_format in ('plain', 'html_stripped', 'markdown')),
  license text check (license is null or char_length(license) <= 500),
  origin_url text,
  stored_by uuid not null references auth.users (id),
  fetched_at timestamptz not null default now()
);

create table method_factory.method_drafts (
  id uuid primary key default gen_random_uuid(),
  brief_id uuid not null references method_factory.briefs (id) on delete cascade,
  draft jsonb not null,
  evidence_manifest jsonb not null,
  model_id text not null check (char_length(model_id) between 1 and 200),
  prompt_version text not null check (char_length(prompt_version) between 1 and 200),
  created_by uuid not null references auth.users (id),
  created_at timestamptz not null default now()
);

alter table method_factory.catalog_sources enable row level security;
alter table method_factory.catalog_source_texts enable row level security;
alter table method_factory.method_drafts enable row level security;
revoke all on method_factory.catalog_sources, method_factory.catalog_source_texts,
  method_factory.method_drafts from public, anon, authenticated;

create function public.gki_upsert_sources_v1(p_domain text, p_items jsonb)
returns table (out_source_id uuid, out_record_id text, out_inserted boolean)
language plpgsql security definer set search_path = ''
as $$
declare v_item jsonb; v_id uuid; v_ins boolean;
begin
  if not public.mow_factory_is_active_operator() then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) not between 1 and 100 then
    raise exception 'invalid items' using errcode = '22023';
  end if;
  for v_item in select * from jsonb_array_elements(p_items) loop
    insert into method_factory.catalog_sources as s (
      provider, provider_record_id, title, source_type, canonical_url, domain, doi,
      publication_year, language, authors, abstract, open_access_url, license)
    values (
      coalesce(v_item->>'provider', 'openalex'), v_item->>'provider_record_id', v_item->>'title',
      coalesce(v_item->>'source_type', 'article'), v_item->>'canonical_url', nullif(p_domain, ''),
      v_item->>'doi', nullif(v_item->>'publication_year', '')::integer, v_item->>'language',
      coalesce(array(select jsonb_array_elements_text(v_item->'authors')), '{}'),
      v_item->>'abstract', v_item->>'open_access_url', v_item->>'license')
    on conflict (provider, provider_record_id) do update set
      title = excluded.title, canonical_url = excluded.canonical_url,
      domain = coalesce(s.domain, excluded.domain), doi = excluded.doi,
      publication_year = excluded.publication_year, language = excluded.language,
      authors = excluded.authors, abstract = coalesce(excluded.abstract, s.abstract),
      open_access_url = excluded.open_access_url, license = excluded.license, updated_at = now()
    returning s.id, (xmax = 0) into v_id, v_ins;
    out_source_id := v_id; out_record_id := v_item->>'provider_record_id'; out_inserted := v_ins;
    return next;
  end loop;
end;
$$;

create function public.gki_store_source_text_v1(
  p_source_id uuid, p_text text, p_format text default 'plain',
  p_license text default null, p_origin_url text default null
) returns boolean
language plpgsql security definer set search_path = ''
as $$
begin
  if not public.mow_factory_is_active_operator() then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  if not exists (select 1 from method_factory.catalog_sources s where s.id = p_source_id) then
    raise exception 'source not found' using errcode = 'P0002';
  end if;
  insert into method_factory.catalog_source_texts as t
    (source_id, text_content, text_format, license, origin_url, stored_by)
  values (p_source_id, p_text, p_format, p_license, p_origin_url, (select auth.uid()))
  on conflict (source_id) do update set text_content = excluded.text_content,
    text_format = excluded.text_format, license = excluded.license, origin_url = excluded.origin_url,
    stored_by = excluded.stored_by, fetched_at = now();
  return true;
end;
$$;

create function public.gki_get_source_text_v1(p_source_id uuid)
returns table (source_id uuid, title text, text_content text, text_format text,
               license text, origin_url text, fetched_at timestamptz)
language plpgsql stable security definer set search_path = ''
as $$
begin
  if not public.mow_factory_is_active_operator() then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  return query
    select s.id, s.title, t.text_content, t.text_format, t.license, t.origin_url, t.fetched_at
    from method_factory.catalog_sources s
    join method_factory.catalog_source_texts t on t.source_id = s.id
    where s.id = p_source_id;
end;
$$;

create function public.gki_search_source_catalog_v1(
  p_search text default '', p_domain text default null, p_limit integer default 25
) returns table (
  source_id uuid, title text, source_type text, domain text, authors text[], publication_year integer,
  doi text, abstract text, open_access_url text, license text, has_full_text boolean)
language plpgsql stable security definer set search_path = ''
as $$
begin
  if not public.mow_factory_is_active_operator() then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  return query
    select s.id, s.title, s.source_type, s.domain, s.authors, s.publication_year, s.doi, s.abstract,
           s.open_access_url, s.license,
           exists (select 1 from method_factory.catalog_source_texts t where t.source_id = s.id)
    from method_factory.catalog_sources s
    where (p_domain is null or s.domain = p_domain)
      and (coalesce(p_search, '') = ''
           or to_tsvector('simple', coalesce(s.title, '') || ' ' || coalesce(s.abstract, ''))
              @@ websearch_to_tsquery('simple', p_search)
           or s.title ilike '%' || replace(replace(replace(p_search, '\', '\\'), '%', '\%'), '_', '\_') || '%')
    order by
      case when coalesce(p_search, '') = '' then 0 else ts_rank(
        to_tsvector('simple', coalesce(s.title, '') || ' ' || coalesce(s.abstract, '')),
        websearch_to_tsquery('simple', p_search)) end desc,
      s.publication_year desc nulls last, s.title
    limit least(greatest(coalesce(p_limit, 25), 1), 50);
end;
$$;

create function public.gki_record_method_draft_v1(
  p_brief_id uuid, p_draft jsonb, p_evidence_manifest jsonb, p_model_id text, p_prompt_version text
) returns table (draft_id uuid, created_at timestamptz)
language plpgsql security definer set search_path = ''
as $$
begin
  if not public.mow_factory_is_active_operator() then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  if not exists (select 1 from method_factory.briefs b where b.id = p_brief_id) then
    raise exception 'brief not found' using errcode = 'P0002';
  end if;
  return query
    insert into method_factory.method_drafts as d
      (brief_id, draft, evidence_manifest, model_id, prompt_version, created_by)
    values (p_brief_id, p_draft, p_evidence_manifest, p_model_id, p_prompt_version, (select auth.uid()))
    returning d.id, d.created_at;
end;
$$;

revoke all on function
  public.gki_upsert_sources_v1(text, jsonb), public.gki_store_source_text_v1(uuid, text, text, text, text),
  public.gki_get_source_text_v1(uuid), public.gki_search_source_catalog_v1(text, text, integer),
  public.gki_record_method_draft_v1(uuid, jsonb, jsonb, text, text)
  from public, anon, authenticated;
grant execute on function
  public.gki_upsert_sources_v1(text, jsonb), public.gki_store_source_text_v1(uuid, text, text, text, text),
  public.gki_get_source_text_v1(uuid), public.gki_search_source_catalog_v1(text, text, integer),
  public.gki_record_method_draft_v1(uuid, jsonb, jsonb, text, text)
  to authenticated;

commit;
