-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE TABLE public.money_years (
  year                integer                  NOT NULL,
  start_balance_cents integer                  NOT NULL,
  updated_by          bigint                   DEFAULT private.current_member_id(),
  updated_at          timestamp with time zone DEFAULT now() NOT NULL
);

CREATE INDEX money_years_updated_by_idx ON public.money_years (updated_by);

CREATE POLICY "Geld changes a start balance" ON public.money_years
  FOR UPDATE
  TO authenticated
  USING ((( SELECT private.access_level('money'::public.dashboard_module) AS access_level) = 'edit'::public.access))
  WITH CHECK ((( SELECT private.access_level('money'::public.dashboard_module) AS access_level) = 'edit'::public.access));

CREATE POLICY "Geld reads the start balances" ON public.money_years
  FOR SELECT
  TO authenticated
  USING ((( SELECT private.access_level('money'::public.dashboard_module) AS access_level) <> 'none'::public.access));

CREATE POLICY "Geld sets a start balance" ON public.money_years
  FOR INSERT
  TO authenticated
  WITH CHECK ((( SELECT private.access_level('money'::public.dashboard_module) AS access_level) = 'edit'::public.access));

ALTER TABLE public.money_years
  ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.money_years
  ADD CONSTRAINT money_years_pkey PRIMARY KEY (year);

ALTER TABLE public.money_years
  ADD CONSTRAINT money_years_start_balance_cents_check CHECK (start_balance_cents >= '-100000000'::integer AND start_balance_cents <= 100000000);

ALTER TABLE public.money_years
  ADD CONSTRAINT money_years_updated_by_fkey FOREIGN KEY (updated_by) REFERENCES public.members(id) ON DELETE SET NULL;

ALTER TABLE public.money_years
  ADD CONSTRAINT money_years_year_check CHECK (year >= 2000 AND year <= 2100);

GRANT INSERT (start_balance_cents, year) ON public.money_years TO authenticated;

GRANT SELECT ON public.money_years TO authenticated;

GRANT UPDATE (start_balance_cents) ON public.money_years TO authenticated;