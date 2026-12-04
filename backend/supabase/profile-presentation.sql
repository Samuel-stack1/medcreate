-- Bounded, rasterized portraits stay in the owner's RLS-protected profile row.
-- This keeps profile updates atomic and removes the image with account deletion.
alter table public.account_profiles
 add column instagram text not null default '' check(instagram='' or (length(instagram)<=30 and instagram ~ '^[a-z0-9_][a-z0-9_.]{0,29}$' and right(instagram,1)<>'.' and position('..' in instagram)=0)),
 add column city text not null default '' check(length(city)<=60),
 add column bio text not null default '' check(length(bio)<=160),
 add column avatar_image text not null default '' check(avatar_image='' or (length(avatar_image)<=180000 and avatar_image ~ '^data:image/jpeg;base64,/9j/[A-Za-z0-9+/]+={0,2}$'));
