-- Keep original presets and allow the four verified Hundred starter recipes.
alter table public.duel_rooms
 drop constraint duel_rooms_host_deck_check,
 drop constraint duel_rooms_guest_deck_check;
alter table public.duel_rooms
 add constraint duel_rooms_host_deck_check check(host_deck in ('td01','td02','td03','td04','td05','td06','td07','hsd01','hsd02','htd01','htd02')),
 add constraint duel_rooms_guest_deck_check check(guest_deck in ('td01','td02','td03','td04','td05','td06','td07','hsd01','hsd02','htd01','htd02'));
