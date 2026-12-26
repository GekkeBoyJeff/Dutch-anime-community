-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE TABLE public.packing_nights (
  item_id  bigint NOT NULL,
  day_id   bigint NOT NULL,
  staff_id bigint NOT NULL
);

CREATE INDEX packing_nights_day_id_idx ON public.packing_nights (day_id);

CREATE INDEX packing_nights_staff_id_idx ON public.packing_nights (staff_id);

CREATE POLICY "The event team and the staff read who takes what home" ON public.packing_nights
  FOR SELECT
  TO authenticated
  USING ((EXISTS ( SELECT 1
   FROM public.packing_list item
  WHERE ((item.id = packing_nights.item_id) AND ( SELECT private.can_see_con(item.event_id) AS can_see_con)))));

ALTER TABLE public.packing_nights
  ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.packing_nights
  ADD CONSTRAINT packing_nights_day_id_fkey FOREIGN KEY (day_id) REFERENCES public.con_edition_days(id) ON DELETE CASCADE;

ALTER TABLE public.packing_nights
  ADD CONSTRAINT packing_nights_item_id_fkey FOREIGN KEY (item_id) REFERENCES public.packing_list(id) ON DELETE CASCADE;

ALTER TABLE public.packing_nights
  ADD CONSTRAINT packing_nights_pkey PRIMARY KEY (item_id, day_id);

ALTER TABLE public.packing_nights
  ADD CONSTRAINT packing_nights_staff_id_fkey FOREIGN KEY (staff_id) REFERENCES public.staff(id) ON DELETE CASCADE;

GRANT SELECT ON public.packing_nights TO authenticated;

GRANT MAINTAIN, REFERENCES, TRIGGER, TRUNCATE ON public.packing_nights TO service_role;