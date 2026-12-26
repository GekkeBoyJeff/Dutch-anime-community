-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE TABLE public.shift_asks (
  id          bigint                   GENERATED ALWAYS AS IDENTITY NOT NULL,
  block_id    bigint                   NOT NULL,
  asked_by    bigint,
  asked_at    timestamp with time zone DEFAULT now() NOT NULL,
  asked_count integer                  NOT NULL,
  filled_by   bigint,
  filled_at   timestamp with time zone
);

CREATE INDEX shift_asks_block_id_idx ON public.shift_asks (block_id);

CREATE UNIQUE INDEX shift_asks_one_open_per_block ON public.shift_asks (block_id)
  WHERE filled_at IS NULL;

CREATE POLICY "The event team and who was asked read the ask" ON public.shift_asks
  FOR SELECT
  TO authenticated
  USING (((( SELECT private.access_level('events'::public.dashboard_module) AS access_level) = 'edit'::public.access) OR (EXISTS ( SELECT 1
   FROM (public.shift_ask_answers answer
     JOIN public.staff ON ((staff.id = answer.staff_id)))
  WHERE
    ((answer.ask_id = shift_asks.id) AND (staff.member_id = ( SELECT private.current_member_id() AS current_member_id)) AND (NOT ( SELECT private.is_roster_hidden(staff.event_id)
    AS is_roster_hidden)))))));

COMMENT ON TABLE public.shift_asks IS 'An ask from the event team to fill one block. It says who stands where, so someone on the staff who was asked reads it only while the event team is not dealing out the roster; only ask_staff() and the trigger that closes a filled ask write it.';

ALTER TABLE public.shift_asks
  ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.shift_asks
  ADD CONSTRAINT shift_asks_asked_by_fkey FOREIGN KEY (asked_by) REFERENCES public.members(id) ON DELETE SET NULL;

ALTER TABLE public.shift_asks
  ADD CONSTRAINT shift_asks_asked_count_check CHECK (asked_count > 0);

ALTER TABLE public.shift_asks
  ADD CONSTRAINT shift_asks_block_id_fkey FOREIGN KEY (block_id) REFERENCES public.blocks(id) ON DELETE CASCADE;

ALTER TABLE public.shift_asks
  ADD CONSTRAINT shift_asks_pkey PRIMARY KEY (id);

ALTER TABLE public.shift_asks
  ADD CONSTRAINT shift_asks_filled_by_fkey FOREIGN KEY (filled_by) REFERENCES public.staff(id) ON DELETE SET NULL;

GRANT SELECT ON public.shift_asks TO authenticated;

GRANT MAINTAIN, REFERENCES, TRIGGER, TRUNCATE ON public.shift_asks TO service_role;