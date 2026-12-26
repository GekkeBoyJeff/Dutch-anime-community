-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE TABLE public.roster_entries (
  block_id    bigint                   NOT NULL,
  staff_id    bigint                   NOT NULL,
  assigned_by bigint                   DEFAULT private.current_member_id(),
  created_at  timestamp with time zone DEFAULT now() NOT NULL
);

CREATE INDEX roster_entries_assigned_by_idx ON public.roster_entries (assigned_by);

CREATE INDEX roster_entries_staff_id_idx ON public.roster_entries (staff_id);

CREATE TRIGGER close_filled_ask
  AFTER INSERT ON public.roster_entries
  FOR EACH ROW
  EXECUTE FUNCTION private.close_filled_ask();

CREATE POLICY "The event team reads the roster, the staff once it is sent" ON public.roster_entries
  FOR SELECT
  TO authenticated
  USING ((EXISTS ( SELECT 1
   FROM public.staff
  WHERE
    ((staff.id = roster_entries.staff_id) AND ( SELECT private.can_see_con(staff.event_id) AS can_see_con) AND ((( SELECT private.access_level('events'::public.dashboard_module) AS
    access_level) = 'edit'::public.access) OR (NOT ( SELECT private.is_roster_hidden(staff.event_id) AS is_roster_hidden)))))));

CREATE POLICY "The event team takes someone out while it deals out the roster" ON public.roster_entries
  FOR DELETE
  TO authenticated
  USING (((( SELECT private.access_level('events'::public.dashboard_module) AS access_level) = 'edit'::public.access) AND (EXISTS ( SELECT 1
   FROM public.staff
  WHERE ((staff.id = roster_entries.staff_id) AND private.is_roster_hidden(staff.event_id))))));

COMMENT ON TABLE public.roster_entries IS 'Who stands in which block. While the event team deals out the roster (is_roster_hidden()), the staff does not read it, and only then does the event team take someone out by hand. There is no insert or update grant, so only the functions of the roster put someone in, each with the con locked and the block kept within the most per block, and choose_blocks() also follows the phase (roster_phase()), so that once the roster is fixed the staff only fills a block up to the fewest.';

ALTER TABLE public.roster_entries
  ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.roster_entries
  ADD CONSTRAINT roster_entries_assigned_by_fkey FOREIGN KEY (assigned_by) REFERENCES public.members(id) ON DELETE SET NULL;

ALTER TABLE public.roster_entries
  ADD CONSTRAINT roster_entries_block_id_fkey FOREIGN KEY (block_id) REFERENCES public.blocks(id) ON DELETE CASCADE;

ALTER TABLE public.roster_entries
  ADD CONSTRAINT roster_entries_pkey PRIMARY KEY (block_id, staff_id);

ALTER TABLE public.roster_entries
  ADD CONSTRAINT roster_entries_staff_id_fkey FOREIGN KEY (staff_id) REFERENCES public.staff(id) ON DELETE CASCADE;

GRANT DELETE, SELECT ON public.roster_entries TO authenticated;