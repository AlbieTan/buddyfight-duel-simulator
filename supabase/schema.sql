-- Private authoritative state. Browsers can only read their own room membership.
create table public.duel_rooms (
 id uuid primary key,
 host_id uuid not null references auth.users(id),
 guest_id uuid references auth.users(id),
 host_name text not null check(char_length(host_name) between 1 and 24),
 guest_name text not null check(char_length(guest_name) between 1 and 24),
 host_deck text not null check(host_deck in ('td01','td02','td03','td04','td05','td06','td07','hsd01','hsd02','htd01','htd02')),
 guest_deck text not null check(guest_deck in ('td01','td02','td03','td04','td05','td06','td07','hsd01','hsd02','htd01','htd02')),
 host_recipe jsonb check(host_recipe is null or jsonb_typeof(host_recipe)='object'),
 guest_recipe jsonb check(guest_recipe is null or jsonb_typeof(guest_recipe)='object'),
 host_ready boolean not null default false,
 guest_ready boolean not null default false,
 status text not null check(status in ('waiting','playing','finished')),
 version integer not null default 0 check(version>=0),
 state jsonb,
 operations jsonb not null default '[]'::jsonb,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 check(guest_id is null or guest_id<>host_id)
);
create index duel_rooms_host_created on public.duel_rooms(host_id,created_at desc);
alter table public.duel_rooms enable row level security;
revoke all on public.duel_rooms from anon,authenticated;
grant select,insert,update on public.duel_rooms to service_role;
create table public.duel_room_members (
 room_id uuid not null references public.duel_rooms(id) on delete cascade,
 user_id uuid not null references auth.users(id),
 seat smallint not null check(seat in(0,1)),
 primary key(room_id,user_id),unique(room_id,seat)
);
alter table public.duel_room_members enable row level security;
revoke all on public.duel_room_members from anon,authenticated;
grant select on public.duel_room_members to authenticated;
grant select,insert,update on public.duel_room_members to service_role;
create policy "Read own duel membership" on public.duel_room_members for select to authenticated using((select auth.uid())=user_id);
create policy "Receive own duel notifications" on realtime.messages for select to authenticated
using(extension='broadcast' and exists(select 1 from public.duel_room_members m where m.user_id=(select auth.uid()) and 'duel:'||m.room_id::text=(select realtime.topic())));
-- This RPC is service-role-only, remains SECURITY INVOKER, and serializes room writes.
create function public.duel_write_room(p_room jsonb,p_expected integer) returns void
language plpgsql security invoker set search_path='' as $$
declare roomid uuid:=(p_room->>'id')::uuid;begin
 if p_expected=-1 then
 insert into public.duel_rooms(id,host_id,guest_id,host_name,guest_name,host_deck,guest_deck,host_recipe,guest_recipe,host_ready,guest_ready,status,version,state,operations)
 values(roomid,(p_room->>'host_id')::uuid,(p_room->>'guest_id')::uuid,p_room->>'host_name',p_room->>'guest_name',p_room->>'host_deck',p_room->>'guest_deck',nullif(p_room->'host_recipe','null'::jsonb),nullif(p_room->'guest_recipe','null'::jsonb),(p_room->>'host_ready')::boolean,(p_room->>'guest_ready')::boolean,p_room->>'status',(p_room->>'version')::integer,nullif(p_room->'state','null'::jsonb),p_room->'operations');
 else
 update public.duel_rooms set guest_id=(p_room->>'guest_id')::uuid,guest_name=p_room->>'guest_name',host_deck=p_room->>'host_deck',guest_deck=p_room->>'guest_deck',host_recipe=nullif(p_room->'host_recipe','null'::jsonb),guest_recipe=nullif(p_room->'guest_recipe','null'::jsonb),host_ready=(p_room->>'host_ready')::boolean,guest_ready=(p_room->>'guest_ready')::boolean,status=p_room->>'status',version=(p_room->>'version')::integer,state=nullif(p_room->'state','null'::jsonb),operations=p_room->'operations',updated_at=now()
 where id=roomid and version=p_expected;
 if not found then raise exception 'Room version changed' using errcode='40001';end if;
 end if;
 insert into public.duel_room_members(room_id,user_id,seat) values(roomid,(p_room->>'host_id')::uuid,0) on conflict do nothing;
 if p_room->>'guest_id' is not null then insert into public.duel_room_members(room_id,user_id,seat) values(roomid,(p_room->>'guest_id')::uuid,1) on conflict do nothing;end if;
 begin perform realtime.send(jsonb_build_object('version',(p_room->>'version')::integer),'changed','duel:'||roomid::text,true);exception when others then null;end;
end;$$;
revoke all on function public.duel_write_room(jsonb,integer) from public,anon,authenticated;
grant execute on function public.duel_write_room(jsonb,integer) to service_role;
