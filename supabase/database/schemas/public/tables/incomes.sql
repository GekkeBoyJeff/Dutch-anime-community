-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE TABLE public.incomes (
  id                  bigint                   GENERATED ALWAYS AS IDENTITY NOT NULL,
  kind                public.income_kind       NOT NULL,
  source              text                     NOT NULL,
  description         text,
  amount_cents        integer                  NOT NULL,
  received_on         date                     NOT NULL,
  event_id            bigint,
  kofi_transaction_id text,
  created_by          bigint                   DEFAULT private.current_member_id(),
  created_at          timestamp with time zone DEFAULT now() NOT NULL
);

CREATE INDEX incomes_created_by_idx ON public.incomes (created_by);

CREATE INDEX incomes_event_id_idx ON public.incomes (event_id);

CREATE INDEX incomes_kofi_source_idx ON public.incomes (source)
  WHERE kind = 'kofi'::public.income_kind;

CREATE INDEX incomes_received_on_idx ON public.incomes (received_on DESC);

CREATE POLICY "Geld adds incomes, except Ko-fi" ON public.incomes
  FOR INSERT
  TO authenticated
  WITH CHECK (((( SELECT private.access_level('money'::public.dashboard_module) AS access_level) = 'edit'::public.access) AND (kind <> 'kofi'::public.income_kind)));

CREATE POLICY "Geld changes incomes, except Ko-fi" ON public.incomes
  FOR UPDATE
  TO authenticated
  USING (((( SELECT private.access_level('money'::public.dashboard_module) AS access_level) = 'edit'::public.access) AND (kind <> 'kofi'::public.income_kind)))
  WITH CHECK (((( SELECT private.access_level('money'::public.dashboard_module) AS access_level) = 'edit'::public.access) AND (kind <> 'kofi'::public.income_kind)));

CREATE POLICY "Geld reads incomes" ON public.incomes
  FOR SELECT
  TO authenticated
  USING ((( SELECT private.access_level('money'::public.dashboard_module) AS access_level) <> 'none'::public.access));

CREATE POLICY "Geld removes incomes, except Ko-fi" ON public.incomes
  FOR DELETE
  TO authenticated
  USING (((( SELECT private.access_level('money'::public.dashboard_module) AS access_level) = 'edit'::public.access) AND (kind <> 'kofi'::public.income_kind)));

COMMENT ON TABLE public.incomes IS 'What DAC received. Geld reads them and adds, changes and removes any income but a Ko-fi donation: those come only from the Edge Function kofi-webhook, with the secret key, which may add a row and read kofi_transaction_id, so a donation Ko-fi sends twice is stored once.';

ALTER TABLE public.incomes
  ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.incomes
  ADD CONSTRAINT incomes_amount_cents_check CHECK (amount_cents >= 1 AND amount_cents <= 10000000);

ALTER TABLE public.incomes
  ADD CONSTRAINT incomes_check CHECK ((kind = 'kofi'::public.income_kind) = (kofi_transaction_id IS NOT NULL));

ALTER TABLE public.incomes
  ADD CONSTRAINT incomes_description_check CHECK (char_length(description) >= 1 AND char_length(description) <= 200);

ALTER TABLE public.incomes
  ADD CONSTRAINT incomes_event_id_fkey FOREIGN KEY (event_id) REFERENCES public.events(id) ON DELETE SET NULL;

ALTER TABLE public.incomes
  ADD CONSTRAINT incomes_kofi_transaction_id_check CHECK (char_length(kofi_transaction_id) >= 1 AND char_length(kofi_transaction_id) <= 100);

ALTER TABLE public.incomes
  ADD CONSTRAINT incomes_kofi_transaction_id_key UNIQUE (kofi_transaction_id);

ALTER TABLE public.incomes
  ADD CONSTRAINT incomes_pkey PRIMARY KEY (id);

ALTER TABLE public.incomes
  ADD CONSTRAINT incomes_source_check CHECK (char_length(source) >= 1 AND char_length(source) <= 100);

ALTER TABLE public.incomes
  ADD CONSTRAINT incomes_created_by_fkey FOREIGN KEY (created_by) REFERENCES public.members(id) ON DELETE SET NULL;

GRANT DELETE, SELECT ON public.incomes TO authenticated;

GRANT INSERT (amount_cents, description, event_id, kind, received_on, source), UPDATE (amount_cents, description, event_id, kind, received_on, source) ON public.incomes TO authenticated;

GRANT INSERT (amount_cents, description, kind, kofi_transaction_id, received_on, source) ON public.incomes TO service_role;

GRANT SELECT (kofi_transaction_id) ON public.incomes TO service_role;