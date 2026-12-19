-- Three more photos of Amelia a member can pick for their card, beside the one there was ('amelia', her portrait): she
-- waves, hugs or peeks over the edge. This file only adds the choices; which picture each one shows is the next
-- migration (show_the_chosen_amelia), because Postgres lets a new value of an enum be used only after the transaction
-- that added it has committed, and every migration runs as one transaction.

alter type public.card_photo add value 'amelia_waving';
alter type public.card_photo add value 'amelia_hugging';
alter type public.card_photo add value 'amelia_peeking';
