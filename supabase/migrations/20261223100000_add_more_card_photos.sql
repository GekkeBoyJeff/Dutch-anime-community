-- Four more photos of Amelia a member can pick for their card: with a drink, painting, at a picnic and in a Christmas
-- hat. This file only adds the choices; which picture each one shows is the next migration (show_more_card_photos),
-- because Postgres lets a new value of an enum be used only after the transaction that added it has committed, and every
-- migration runs as one transaction.

alter type public.card_photo add value 'amelia_drinking';
alter type public.card_photo add value 'amelia_painting';
alter type public.card_photo add value 'amelia_picnicking';
alter type public.card_photo add value 'amelia_christmas';
