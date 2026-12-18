-- "Nieuwe editie" now makes a new edition of a con in steps in the dashboard, which saves it the way the plan form
-- saves a copy of an edition (its days with their own hours, its roster settings and its staff in one go), so
-- create_convention_edition() has no caller left.

drop function public.create_convention_edition(bigint, text, text, date, date);
