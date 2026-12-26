-- Doc, Make It Wild! (v0.7.0) - Async Online Imposter Raid Schema
-- Run once in Supabase SQL Editor on project pmnhkdflyivygleiqvxq.
-- Safe to re-run (uses IF NOT EXISTS / CREATE OR REPLACE).

create extension if not exists pgcrypto;

-- 1. Public clinic snapshots (lightweight ~1-2 KB per player, opt-in only)
create table if not exists public.dmiw_clinic_snapshots (
  user_id uuid primary key references auth.users(id) on delete cascade,
  game_id text not null default 'doc-make-it-wild' check (game_id = 'doc-make-it-wild'),
  clinic_name text not null check (char_length(clinic_name) between 1 and 32),
  clinic_title text not null default '' check (char_length(clinic_title) <= 40),
  tier smallint not null default 1 check (tier between 1 and 3),
  floors smallint not null default 1 check (floors between 1 and 3),
  booths smallint not null default 1 check (booths between 1 and 3),
  staff_count smallint not null default 0 check (staff_count between 0 and 16),
  rooms jsonb not null default '[]'::jsonb,
  decor jsonb not null default '[]'::jsonb,
  defenses jsonb not null default '[]'::jsonb,
  opt_in boolean not null default true,
  shield_until timestamptz not null default now(),
  raid_points integer not null default 0 check (raid_points >= 0),
  updated_at timestamptz not null default now()
);

create index if not exists idx_dmiw_snapshots_match
  on public.dmiw_clinic_snapshots (opt_in, tier, updated_at desc);

-- 2. Raid inbox (CCTV alerts + pending pranks to clean in 2-3 taps)
create table if not exists public.dmiw_raid_inbox (
  id uuid primary key default gen_random_uuid(),
  target_user_id uuid not null references auth.users(id) on delete cascade,
  attacker_user_id uuid not null references auth.users(id) on delete cascade,
  attacker_clinic_name text not null check (char_length(attacker_clinic_name) between 1 and 32),
  attacker_title text not null default '' check (char_length(attacker_title) <= 40),
  disguise_id text not null check (disguise_id in ('consult_guest', 'delivery_rep', 'secret_reviewer')),
  prank_id text not null check (prank_id in ('promo_sticker', 'flyer_pile', 'sign_switch', 'vip_whisper', 'troll_review')),
  caught boolean not null default false,
  revenge_of uuid null,
  seen boolean not null default false,
  cleaned boolean not null default false,
  created_at timestamptz not null default now(),
  constraint dmiw_raid_no_self check (target_user_id <> attacker_user_id)
);

create index if not exists idx_dmiw_raid_inbox_target
  on public.dmiw_raid_inbox (target_user_id, created_at desc);

create index if not exists idx_dmiw_raid_inbox_attacker_day
  on public.dmiw_raid_inbox (attacker_user_id, created_at desc);

-- 3. Row Level Security (RLS)
alter table public.dmiw_clinic_snapshots enable row level security;
alter table public.dmiw_raid_inbox enable row level security;

drop policy if exists "dmiw_snapshots_select" on public.dmiw_clinic_snapshots;
create policy "dmiw_snapshots_select"
  on public.dmiw_clinic_snapshots for select
  to authenticated
  using (opt_in = true or auth.uid() = user_id);

drop policy if exists "dmiw_snapshots_insert_own" on public.dmiw_clinic_snapshots;
create policy "dmiw_snapshots_insert_own"
  on public.dmiw_clinic_snapshots for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "dmiw_snapshots_update_own" on public.dmiw_clinic_snapshots;
create policy "dmiw_snapshots_update_own"
  on public.dmiw_clinic_snapshots for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "dmiw_snapshots_delete_own" on public.dmiw_clinic_snapshots;
create policy "dmiw_snapshots_delete_own"
  on public.dmiw_clinic_snapshots for delete
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "dmiw_raid_inbox_select" on public.dmiw_raid_inbox;
create policy "dmiw_raid_inbox_select"
  on public.dmiw_raid_inbox for select
  to authenticated
  using (auth.uid() = target_user_id or auth.uid() = attacker_user_id);

drop policy if exists "dmiw_raid_inbox_update_target" on public.dmiw_raid_inbox;
create policy "dmiw_raid_inbox_update_target"
  on public.dmiw_raid_inbox for update
  to authenticated
  using (auth.uid() = target_user_id)
  with check (auth.uid() = target_user_id);

-- 4. Server-enforced raid submission RPC (anti-spam, shield 6h, max 3 raids/day)
create or replace function public.submit_dmiw_raid(
  p_target_user_id uuid,
  p_attacker_clinic_name text,
  p_attacker_title text,
  p_disguise_id text,
  p_prank_id text,
  p_caught boolean,
  p_revenge_of uuid default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_today_count integer;
  v_recent_same integer;
  v_target record;
  v_raid_id uuid;
  v_name text := left(trim(coalesce(p_attacker_clinic_name, 'คลินิกทำหน้ามันส์')), 32);
  v_title text := left(trim(coalesce(p_attacker_title, '')), 40);
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'code', 'SIGNED_OUT');
  end if;
  if p_target_user_id is null or p_target_user_id = v_uid then
    return jsonb_build_object('ok', false, 'code', 'INVALID_TARGET');
  end if;

  select * into v_target
  from public.dmiw_clinic_snapshots
  where user_id = p_target_user_id and opt_in = true;

  if not found then
    return jsonb_build_object('ok', false, 'code', 'TARGET_OFFLINE');
  end if;

  if v_target.shield_until > now() and p_revenge_of is null then
    return jsonb_build_object('ok', false, 'code', 'SHIELDED', 'shieldUntil', v_target.shield_until);
  end if;

  select count(*) into v_today_count
  from public.dmiw_raid_inbox
  where attacker_user_id = v_uid
    and created_at >= date_trunc('day', now());

  if v_today_count >= 3 then
    return jsonb_build_object('ok', false, 'code', 'DAILY_LIMIT');
  end if;

  select count(*) into v_recent_same
  from public.dmiw_raid_inbox
  where attacker_user_id = v_uid
    and target_user_id = p_target_user_id
    and created_at >= now() - interval '24 hours';

  if v_recent_same > 0 then
    return jsonb_build_object('ok', false, 'code', 'COOLDOWN_TARGET');
  end if;

  insert into public.dmiw_raid_inbox (
    target_user_id, attacker_user_id, attacker_clinic_name, attacker_title,
    disguise_id, prank_id, caught, revenge_of
  ) values (
    p_target_user_id, v_uid,
    case when char_length(v_name) = 0 then 'คลินิกทำหน้ามันส์' else v_name end,
    v_title, p_disguise_id, p_prank_id, coalesce(p_caught, false), p_revenge_of
  )
  returning id into v_raid_id;

  -- Grant target a 6-hour patrol shield when hit
  if not coalesce(p_caught, false) then
    update public.dmiw_clinic_snapshots
    set shield_until = greatest(shield_until, now() + interval '6 hours')
    where user_id = p_target_user_id;

    update public.dmiw_clinic_snapshots
    set raid_points = raid_points + 15
    where user_id = v_uid;
  else
    update public.dmiw_clinic_snapshots
    set raid_points = raid_points + 10
    where user_id = p_target_user_id;
  end if;

  return jsonb_build_object('ok', true, 'raidId', v_raid_id);
end;
$$;

grant usage on schema public to authenticated;
grant select, insert, update, delete on public.dmiw_clinic_snapshots to authenticated;
grant select, update on public.dmiw_raid_inbox to authenticated;
grant execute on function public.submit_dmiw_raid(uuid, text, text, text, text, boolean, uuid) to authenticated;
notify pgrst, 'reload schema';
