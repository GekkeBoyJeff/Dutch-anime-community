-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE TABLE public.post_partnerships (
  post_id      bigint  NOT NULL,
  amount_cents integer NOT NULL,
  live_until   date    NOT NULL,
  income_id    bigint
);

CREATE POLICY "Inhoud adds partnerships" ON public.post_partnerships
  FOR INSERT
  TO authenticated
  WITH CHECK ((( SELECT private.access_level('content'::public.dashboard_module) AS access_level) = 'edit'::public.access));

CREATE POLICY "Inhoud changes partnerships" ON public.post_partnerships
  FOR UPDATE
  TO authenticated
  USING ((( SELECT private.access_level('content'::public.dashboard_module) AS access_level) = 'edit'::public.access))
  WITH CHECK ((( SELECT private.access_level('content'::public.dashboard_module) AS access_level) = 'edit'::public.access));

CREATE POLICY "Inhoud reads partnerships" ON public.post_partnerships
  FOR SELECT
  TO authenticated
  USING ((( SELECT private.access_level('content'::public.dashboard_module) AS access_level) <> 'none'::public.access));

CREATE POLICY "Inhoud removes partnerships" ON public.post_partnerships
  FOR DELETE
  TO authenticated
  USING ((( SELECT private.access_level('content'::public.dashboard_module) AS access_level) = 'edit'::public.access));

CREATE POLICY "The site reads partnerships of published posts" ON public.post_partnerships
  FOR SELECT
  TO anon
  USING ((EXISTS ( SELECT 1
   FROM public.posts post
  WHERE ((post.id = post_partnerships.post_id) AND (post.status = 'published'::public.post_status)))));

COMMENT ON TABLE public.post_partnerships IS 'A paid partnership of a post: the partner pays DAC to place it. A table of its own, so the column grant keeps the amount from anon while the site still reads that a published post is one and its last day.';

ALTER TABLE public.post_partnerships
  ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.post_partnerships
  ADD CONSTRAINT post_partnerships_amount_cents_check CHECK (amount_cents >= 1 AND amount_cents <= 10000000);

ALTER TABLE public.post_partnerships
  ADD CONSTRAINT post_partnerships_income_id_fkey FOREIGN KEY (income_id) REFERENCES public.incomes(id) ON DELETE SET NULL;

ALTER TABLE public.post_partnerships
  ADD CONSTRAINT post_partnerships_income_id_key UNIQUE (income_id);

ALTER TABLE public.post_partnerships
  ADD CONSTRAINT post_partnerships_pkey PRIMARY KEY (post_id);

ALTER TABLE public.post_partnerships
  ADD CONSTRAINT post_partnerships_post_id_fkey FOREIGN KEY (post_id) REFERENCES public.posts(id) ON DELETE CASCADE;

GRANT SELECT (live_until, post_id) ON public.post_partnerships TO anon;

GRANT DELETE, SELECT ON public.post_partnerships TO authenticated;

GRANT INSERT (amount_cents, live_until, post_id) ON public.post_partnerships TO authenticated;

GRANT UPDATE (amount_cents, live_until) ON public.post_partnerships TO authenticated;