begin;
insert into public.collection_stickers(collection_id,sticker_id,sort_order)
select target.id,cs.sticker_id,cs.sort_order from public.collection_stickers cs
join public.collections source on source.id=cs.collection_id and source.slug='harmonizacao'
cross join public.collections target
where target.slug='procedimentos'
on conflict(collection_id,sticker_id) do nothing;
insert into public.collection_favorites(user_id,slug,created_at)
select user_id,'procedimentos',created_at from public.collection_favorites where slug='harmonizacao'
on conflict(user_id,slug) do nothing;
delete from public.collection_favorites where slug='harmonizacao';
update public.collections set status='archived' where slug in ('harmonizacao','odonto','odontologia');
update public.collections set title='Procedimentos',sort_order=1 where slug='procedimentos';
commit;
