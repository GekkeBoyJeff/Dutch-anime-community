-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE TABLE public.costs (
  id               bigint                   GENERATED ALWAYS AS IDENTITY NOT NULL,
  event_id         bigint,
  description      text                     NOT NULL,
  category         public.cost_category,
  amount_cents     integer                  NOT NULL,
  spent_on         date                     NOT NULL,
  paid_with        public.cost_paid_with,
  expense_claim_id bigint,
  receipt_path     text,
  created_by       bigint                   DEFAULT private.current_member_id(),
  created_at       timestamp with time zone DEFAULT now() NOT NULL
);

CREATE INDEX costs_created_by_idx ON public.costs (created_by);

CREATE INDEX costs_event_id_idx ON public.costs (event_id);

CREATE INDEX costs_spent_on_idx ON public.costs (spent_on DESC);

CREATE POLICY "Geld adds costs" ON public.costs
  FOR INSERT
  TO authenticated
  WITH CHECK ((( SELECT private.access_level('money'::public.dashboard_module) AS access_level) = 'edit'::public.access));

CREATE POLICY "Geld changes costs" ON public.costs
  FOR UPDATE
  TO authenticated
  USING ((( SELECT private.access_level('money'::public.dashboard_module) AS access_level) = 'edit'::public.access))
  WITH CHECK ((( SELECT private.access_level('money'::public.dashboard_module) AS access_level) = 'edit'::public.access));

CREATE POLICY "Geld reads costs" ON public.costs
  FOR SELECT
  TO authenticated
  USING ((( SELECT private.access_level('money'::public.dashboard_module) AS access_level) <> 'none'::public.access));

CREATE POLICY "Geld removes its own costs" ON public.costs
  FOR DELETE
  TO authenticated
  USING (((( SELECT private.access_level('money'::public.dashboard_module) AS access_level) = 'edit'::public.access) AND (expense_claim_id IS NULL)));

CREATE POLICY "The event team adds costs to an event" ON public.costs
  FOR INSERT
  TO authenticated
  WITH CHECK (((event_id IS NOT NULL) AND (( SELECT private.access_level('events'::public.dashboard_module) AS access_level) = 'edit'::public.access)));

CREATE POLICY "The event team reads the costs of events" ON public.costs
  FOR SELECT
  TO authenticated
  USING (((event_id IS NOT NULL) AND (( SELECT private.access_level('events'::public.dashboard_module) AS access_level) = 'edit'::public.access)));

COMMENT ON TABLE public.costs IS 'Everything DAC paid, per event or in general. Geld reads and edits them, and the event team reads and adds the costs of events. A paid claim''s cost keeps its link to the claim (expense_claim_id is in no insert or update grant), and only a cost DAC paid itself can be removed: a paid claim is money that went to someone, so it stays.';

COMMENT ON COLUMN public.costs.receipt_path IS 'The invoice of a cost in the private bucket receipts, under costs/: Geld reads every one and, with edit access, uploads and removes them; the event team uploads them too but reads back only the invoices it uploaded itself (owner_id). No rule lets anyone replace a file in that bucket.';

ALTER TABLE public.costs
  ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.costs
  ADD CONSTRAINT costs_amount_cents_check CHECK (amount_cents >= 1 AND amount_cents <= 10000000);

ALTER TABLE public.costs
  ADD CONSTRAINT costs_check CHECK (num_nonnulls(paid_with, expense_claim_id) = 1);

ALTER TABLE public.costs
  ADD CONSTRAINT costs_check1 CHECK (category IS NOT NULL OR expense_claim_id IS NOT NULL);

ALTER TABLE public.costs
  ADD CONSTRAINT costs_description_check CHECK (char_length(description) >= 1 AND char_length(description) <= 100);

ALTER TABLE public.costs
  ADD CONSTRAINT costs_expense_claim_id_key UNIQUE (expense_claim_id);

ALTER TABLE public.costs
  ADD CONSTRAINT costs_pkey PRIMARY KEY (id);

ALTER TABLE public.costs
  ADD CONSTRAINT costs_receipt_path_check CHECK (char_length(receipt_path) >= 1 AND char_length(receipt_path) <= 300);

ALTER TABLE public.costs
  ADD CONSTRAINT costs_event_id_fkey FOREIGN KEY (event_id) REFERENCES public.events(id) ON DELETE SET NULL;

ALTER TABLE public.costs
  ADD CONSTRAINT costs_expense_claim_id_fkey FOREIGN KEY (expense_claim_id) REFERENCES public.expense_claims(id);

ALTER TABLE public.costs
  ADD CONSTRAINT costs_created_by_fkey FOREIGN KEY (created_by) REFERENCES public.members(id) ON DELETE SET NULL;

GRANT DELETE, SELECT ON public.costs TO authenticated;

GRANT INSERT (amount_cents, category, description, event_id, paid_with, receipt_path, spent_on), UPDATE (amount_cents, category, description, event_id, paid_with, receipt_path, spent_on) ON public.costs TO authenticated;