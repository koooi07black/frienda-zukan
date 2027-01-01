-- フレンダピック図鑑: 2人で共有するための準備（何回実行しても、記録は消えません）
create schema if not exists frienda;
create sequence if not exists frienda.seq;
create table if not exists frienda.items(
  kind text not null check (kind in ('own','orient','custom','people')),
  key text not null check (length(key) between 1 and 120),
  value text check (length(value) <= 600),
  seq bigint not null, primary key (kind, key));
create index if not exists items_seq on frienda.items(seq);
create table if not exists frienda.devices(token_hash text primary key, slot int not null check (slot in (1,2)), made_at timestamptz not null default now());
create table if not exists frienda.invites(code_hash text primary key, slot int not null check (slot in (1,2)), expires_at timestamptz not null);
alter table frienda.items enable row level security;
alter table frienda.devices enable row level security;
alter table frienda.invites enable row level security;
revoke all on schema frienda from public, anon, authenticated;

create or replace function frienda.h(t text) returns text language sql immutable set search_path = '' as
$$ select encode(sha256(convert_to(t, 'UTF8')), 'hex') $$;
create or replace function frienda.new_code(p_slot int, p_keep interval) returns text language plpgsql set search_path = '' as $$
declare c text := upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 12));
begin
  delete from frienda.invites where expires_at < now();
  insert into frienda.invites values (frienda.h(c), p_slot, now() + p_keep);
  return substr(c,1,4) || '-' || substr(c,5,4) || '-' || substr(c,9,4);
end $$;
create or replace function frienda.slot_of(p_token text) returns int language plpgsql set search_path = '' as $$
declare s int;
begin
  select slot into s from frienda.devices where token_hash = frienda.h(p_token);
  if s is null then raise exception 'unknown_device'; end if;
  return s;
end $$;

-- アプリから使えるのは、つぎの4つだけ
create or replace function public.frienda_join(p_code text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare s int; t text := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
begin
  if (select count(*) from frienda.devices) >= 10 then raise exception 'too_many_devices'; end if;
  delete from frienda.invites where code_hash = frienda.h(upper(regexp_replace(coalesce(p_code,''), '[^0-9A-Za-z]', '', 'g'))) and expires_at > now() returning slot into s;
  if s is null then raise exception 'bad_code'; end if;
  insert into frienda.devices(token_hash, slot) values (frienda.h(t), s);
  return jsonb_build_object('token', t, 'slot', s);
end $$;
create or replace function public.frienda_sync(p_token text, p_since bigint, p_rows jsonb) returns jsonb language plpgsql security definer set search_path = '' as $$
begin
  perform frienda.slot_of(p_token);
  if jsonb_array_length(p_rows) > 6000 then raise exception 'too_many_rows'; end if;
  if jsonb_array_length(p_rows) > 0 then
    perform pg_advisory_xact_lock(72013);
    insert into frienda.items(kind, key, value, seq)
      select r->>0, r->>1, r->>2, nextval('frienda.seq') from jsonb_array_elements(p_rows) r
      on conflict (kind, key) do update set value = excluded.value, seq = excluded.seq;
    if (select count(*) from frienda.items) > 20000 then raise exception 'too_many_rows'; end if;
  end if;
  return (select jsonb_build_object('seq', coalesce(max(i.seq), p_since), 'rows', coalesce(jsonb_agg(jsonb_build_array(i.kind, i.key, i.value) order by i.seq), '[]'::jsonb)) from frienda.items i where i.seq > p_since);
end $$;
create or replace function public.frienda_invite(p_token text, p_self boolean) returns text language plpgsql security definer set search_path = '' as $$
declare s int := frienda.slot_of(p_token);
begin return frienda.new_code(case when p_self then s else 3 - s end, interval '1 day'); end $$;
create or replace function public.frienda_leave(p_token text) returns void language sql security definer set search_path = '' as
$$ delete from frienda.devices where token_hash = frienda.h(p_token) $$;
revoke execute on all functions in schema frienda from public, anon, authenticated;
revoke execute on function public.frienda_join(text), public.frienda_sync(text,bigint,jsonb), public.frienda_invite(text,boolean), public.frienda_leave(text) from public;
grant execute on function public.frienda_join(text), public.frienda_sync(text,bigint,jsonb), public.frienda_invite(text,boolean), public.frienda_leave(text) to anon, authenticated;
notify pgrst, 'reload schema';

-- この下の結果に、2人の共有コードが出ます（1回だけ使えて、7日で切れます）
select frienda.new_code(1, interval '7 days') as "自分のコード", frienda.new_code(2, interval '7 days') as "相手のコード";
