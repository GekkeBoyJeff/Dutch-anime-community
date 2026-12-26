-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE TABLE public.surveys (
  id             bigint                    GENERATED ALWAYS AS IDENTITY NOT NULL,
  title          text                      NOT NULL,
  status         public.survey_status      DEFAULT 'draft'::public.survey_status NOT NULL,
  fill_modes     public.survey_fill_mode[] DEFAULT '{anonymous,discord_name,account}'::public.survey_fill_mode[] NOT NULL,
  closes_on      date                      DEFAULT (CURRENT_DATE + 14) NOT NULL,
  response_count integer                   DEFAULT 0 NOT NULL,
  created_by     bigint                    DEFAULT private.current_member_id(),
  created_at     timestamp with time zone  DEFAULT now() NOT NULL,
  sent_by        bigint,
  sent_at        timestamp with time zone,
  event_id       bigint,
  pages          jsonb                     DEFAULT '[]'::jsonb NOT NULL,
  audience       public.survey_audience,
  audience_count integer
);

CREATE INDEX surveys_created_by_idx ON public.surveys (created_by);

CREATE INDEX surveys_sent_by_idx ON public.surveys (sent_by);

CREATE TRIGGER log_survey_sent
  AFTER UPDATE OF status ON public.surveys
  FOR EACH ROW
  EXECUTE FUNCTION private.log_survey_sent();

CREATE POLICY "Inhoud changes concepts" ON public.surveys
  FOR UPDATE
  TO authenticated
  USING (((( SELECT private.access_level('content'::public.dashboard_module) AS access_level) = 'edit'::public.access) AND (status = 'draft'::public.survey_status)))
  WITH CHECK (((( SELECT private.access_level('content'::public.dashboard_module) AS access_level) = 'edit'::public.access) AND (status = 'draft'::public.survey_status)));

CREATE POLICY "Inhoud makes surveys" ON public.surveys
  FOR INSERT
  TO authenticated
  WITH
    CHECK
    (((( SELECT private.access_level('content'::public.dashboard_module) AS access_level) = 'edit'::public.access) AND (status = 'draft'::public.survey_status) AND ((event_id IS
    NULL) OR (EXISTS ( SELECT 1
   FROM public.events event
  WHERE ((event.id = surveys.event_id) AND (event.kind = 'con'::public.event_kind)))))));

CREATE POLICY "Members read sent surveys; Inhoud reads every survey" ON public.surveys
  FOR SELECT
  TO authenticated
  USING (((status <> 'draft'::public.survey_status) OR (( SELECT private.access_level('content'::public.dashboard_module) AS access_level) <> 'none'::public.access)));

CREATE POLICY "Visitors read sent surveys" ON public.surveys
  FOR SELECT
  TO anon
  USING ((status <> 'draft'::public.survey_status));

COMMENT ON TABLE public.surveys IS 'The surveys of Inhoud. A sent survey is read by every member, and anon reads every sent survey, but only what the fill-in page shows (the column grant for anon): not who made or sent it, nor who it went to. Its title, pages, ways to fill in and closing day change only while it is a draft, so members answer exactly what it asked, and the status and who it went to are in no insert or update grant: only send_survey() and close_survey() set them.';

ALTER TABLE public.surveys
  ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.surveys
  ADD CONSTRAINT surveys_audience_count_check CHECK (audience_count >= 0);

ALTER TABLE public.surveys
  ADD CONSTRAINT surveys_check CHECK (status = 'draft'::public.survey_status OR sent_at IS NOT NULL);

ALTER TABLE public.surveys
  ADD CONSTRAINT surveys_created_by_fkey FOREIGN KEY (created_by) REFERENCES public.members(id) ON DELETE SET NULL;

ALTER TABLE public.surveys
  ADD CONSTRAINT surveys_event_id_fkey FOREIGN KEY (event_id) REFERENCES public.events(id) ON DELETE SET NULL;

ALTER TABLE public.surveys
  ADD CONSTRAINT surveys_event_id_key UNIQUE (event_id);

ALTER TABLE public.surveys
  ADD CONSTRAINT surveys_fill_modes_check CHECK (cardinality(fill_modes) >= 1 AND cardinality(fill_modes) <= 3);

ALTER TABLE public.surveys
  ADD CONSTRAINT surveys_pages_check CHECK (jsonb_typeof(pages) = 'array'::text AND octet_length(pages::text) < 200000);

ALTER TABLE public.surveys
  ADD CONSTRAINT surveys_pkey PRIMARY KEY (id);

ALTER TABLE public.surveys
  ADD CONSTRAINT surveys_response_count_check CHECK (response_count >= 0);

ALTER TABLE public.surveys
  ADD CONSTRAINT surveys_sent_by_fkey FOREIGN KEY (sent_by) REFERENCES public.members(id) ON DELETE SET NULL;

ALTER TABLE public.surveys
  ADD CONSTRAINT surveys_title_check CHECK (char_length(title) >= 1 AND char_length(title) <= 120);

GRANT SELECT (closes_on, fill_modes, id, pages, status, title) ON public.surveys TO anon;

GRANT INSERT (closes_on, event_id, fill_modes, pages, title) ON public.surveys TO authenticated;

GRANT SELECT ON public.surveys TO authenticated;

GRANT UPDATE (closes_on, fill_modes, pages, title) ON public.surveys TO authenticated;