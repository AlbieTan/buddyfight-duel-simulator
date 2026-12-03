-- Saved deck libraries remain browser-only. Only a chosen match recipe is stored here.
alter table public.duel_rooms add column host_recipe jsonb check(host_recipe is null or jsonb_typeof(host_recipe)='object'), add column guest_recipe jsonb check(guest_recipe is null or jsonb_typeof(guest_recipe)='object');
create or replace function public.duel_write_room(p_room jsonb,p_expected integer) returns void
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
