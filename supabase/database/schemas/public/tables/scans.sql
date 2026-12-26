-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE TABLE public.scans (
  id             bigint                   GENERATED ALWAYS AS IDENTITY NOT NULL,
  event_id       bigint                   NOT NULL,
  day_id         bigint,
  member_id      bigint,
  scanned_by     bigint,
  scanned_at     timestamp with time zone DEFAULT now() NOT NULL,
  is_first_visit boolean                  NOT NULL,
  scanned_on     date                     GENERATED ALWAYS AS (((scanned_at AT TIME ZONE 'Europe/Amsterdam'::text))::date) STORED NOT NULL
);

CREATE INDEX scans_day_id_idx ON public.scans (day_id);

CREATE INDEX scans_event_id_scanned_at_idx ON public.scans (event_id, scanned_at);

CREATE INDEX scans_member_id_idx ON public.scans (member_id);

CREATE INDEX scans_scanned_by_idx ON public.scans (scanned_by);

CREATE POLICY "Staff, event team and the member read scans" ON public.scans
  FOR SELECT
  TO authenticated
  USING (((member_id = ( SELECT private.current_member_id() AS current_member_id)) OR ( SELECT private.can_see_con(scans.event_id) AS can_see_con)));

COMMENT ON TABLE public.scans IS 'A member card scanned at a stand, or a visitor counted at a meetup: one visit. The event team and the con''s own staff read the scans of their con and a member reads their own; there is no write grant, so only the functions of the scanner count a visit or take one back.';

ALTER TABLE public.scans
  ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.scans
  ADD CONSTRAINT scans_day_id_fkey FOREIGN KEY (day_id) REFERENCES public.con_edition_days(id) ON DELETE CASCADE;

ALTER TABLE public.scans
  ADD CONSTRAINT scans_event_id_fkey FOREIGN KEY (event_id) REFERENCES public.events(id) ON DELETE CASCADE;

ALTER TABLE public.scans
  ADD CONSTRAINT scans_event_id_scanned_on_member_id_key UNIQUE (event_id, scanned_on, member_id);

ALTER TABLE public.scans
  ADD CONSTRAINT scans_member_id_fkey FOREIGN KEY (member_id) REFERENCES public.members(id) ON DELETE CASCADE;

ALTER TABLE public.scans
  ADD CONSTRAINT scans_pkey PRIMARY KEY (id);

ALTER TABLE public.scans
  ADD CONSTRAINT scans_scanned_by_fkey FOREIGN KEY (scanned_by) REFERENCES public.members(id) ON DELETE SET NULL;

GRANT SELECT ON public.scans TO authenticated;