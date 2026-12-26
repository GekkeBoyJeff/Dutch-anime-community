-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE TABLE public.expense_claims (
  id                bigint                      GENERATED ALWAYS AS IDENTITY NOT NULL,
  member_id         bigint                      DEFAULT private.current_member_id(),
  event_id          bigint,
  description       text                        NOT NULL,
  amount_cents      integer                     NOT NULL,
  receipt_date      date                        NOT NULL,
  receipt_path      text,
  iban              text,
  account_holder    text,
  status            public.expense_claim_status DEFAULT 'open'::public.expense_claim_status NOT NULL,
  submitted_at      timestamp with time zone    DEFAULT now() NOT NULL,
  decided_by        bigint,
  decided_at        timestamp with time zone,
  rejection_reason  text,
  rejection_message text,
  paid_by           bigint,
  paid_at           timestamp with time zone,
  paid_in_cash      boolean
);

CREATE INDEX expense_claims_decided_by_idx ON public.expense_claims (decided_by);

CREATE INDEX expense_claims_event_id_idx ON public.expense_claims (event_id);

CREATE INDEX expense_claims_member_id_idx ON public.expense_claims (member_id, submitted_at DESC);

CREATE INDEX expense_claims_paid_by_idx ON public.expense_claims (paid_by);

CREATE INDEX expense_claims_status_idx ON public.expense_claims (status, submitted_at);

CREATE TRIGGER log_expense_claim_paid
  AFTER UPDATE OF status ON public.expense_claims
  FOR EACH ROW
  EXECUTE FUNCTION private.log_expense_claim_paid();

CREATE TRIGGER notify_new_expense_claim
  AFTER INSERT ON public.expense_claims
  FOR EACH ROW
  EXECUTE FUNCTION private.notify_new_expense_claim();

CREATE POLICY "Members read their own claims; Geld reads all" ON public.expense_claims
  FOR SELECT
  TO authenticated
  USING
    (((member_id = ( SELECT private.current_member_id() AS current_member_id)) OR (( SELECT private.access_level('money'::public.dashboard_module) AS access_level) <>
    'none'::public.access)));

CREATE POLICY "Staff submit their own claims" ON public.expense_claims
  FOR INSERT
  TO authenticated
  WITH
    CHECK
    (((member_id = ( SELECT private.current_member_id() AS current_member_id)) AND (( SELECT private.current_rank() AS current_rank) <> 'member'::public.member_rank) AND
    (receipt_path ~~ ((( SELECT private.current_member_id() AS current_member_id))::text || '/%'::text))));

COMMENT ON TABLE public.expense_claims IS 'Money a member paid for DAC and gets back. A member reads their own claims and Geld reads all; approving, rejecting and paying go only through their functions, because the status and who decided are in no insert or update grant, so a new claim is always open.';

COMMENT ON COLUMN public.expense_claims.receipt_path IS 'The receipt in the private bucket receipts, at <member id>/<file name>: a receipt can show an address or a bank card. No member replaces the receipt of a claim or removes it while the claim points at it, so what was approved stays what was submitted. Only the nightly removal of expired files takes it away, from a paid or rejected claim past its keeping period, and then clears this path.';

COMMENT ON COLUMN public.expense_claims.paid_in_cash IS 'How a paid claim was paid: true in cash, false to the account number it had. mark_expense_claims_paid sets it at the moment it marks the claim paid, from whether the claim had an account number then, and a claim that is not paid has none (expense_claims_paid_in_cash_when_paid). It is stored because the account number does not stay: the nightly clean-up removes it from a paid claim, after which the claim could no longer say how it was paid. A member reads it with their own claim and Geld with every claim; no member writes it, because it is in no insert or update grant.';

COMMENT ON POLICY "Staff submit their own claims" ON public.expense_claims IS 'Everyone from stand-staff up submits a claim, always in their own name and with a receipt path in their own folder (<member id>/...), so a claim cannot point at someone else''s file. The policy checks that path, not that the file is in the bucket receipts.';

ALTER TABLE public.expense_claims
  ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.expense_claims
  ADD CONSTRAINT expense_claims_account_holder_check CHECK (char_length(account_holder) >= 1 AND char_length(account_holder) <= 100);

ALTER TABLE public.expense_claims
  ADD CONSTRAINT expense_claims_amount_cents_check CHECK (amount_cents >= 1 AND amount_cents <= 10000000);

ALTER TABLE public.expense_claims
  ADD CONSTRAINT expense_claims_check CHECK (account_holder IS NULL OR iban IS NOT NULL);

ALTER TABLE public.expense_claims
  ADD CONSTRAINT expense_claims_check1 CHECK ((status = 'rejected'::public.expense_claim_status) = (rejection_reason IS NOT NULL));

ALTER TABLE public.expense_claims
  ADD CONSTRAINT expense_claims_check2 CHECK ((status = 'paid'::public.expense_claim_status) = (paid_at IS NOT NULL));

ALTER TABLE public.expense_claims
  ADD CONSTRAINT expense_claims_description_check CHECK (char_length(description) >= 1 AND char_length(description) <= 100);

ALTER TABLE public.expense_claims
  ADD CONSTRAINT expense_claims_event_id_fkey FOREIGN KEY (event_id) REFERENCES public.events(id) ON DELETE SET NULL;

ALTER TABLE public.expense_claims
  ADD CONSTRAINT expense_claims_iban_check CHECK (iban ~ '^[A-Z]{2}[0-9]{2}[A-Z0-9]{11,30}$'::text);

ALTER TABLE public.expense_claims
  ADD CONSTRAINT expense_claims_paid_in_cash_when_paid CHECK ((status = 'paid'::public.expense_claim_status) = (paid_in_cash IS NOT NULL));

ALTER TABLE public.expense_claims
  ADD CONSTRAINT expense_claims_pkey PRIMARY KEY (id);

ALTER TABLE public.expense_claims
  ADD CONSTRAINT expense_claims_receipt_path_check CHECK (char_length(receipt_path) >= 1 AND char_length(receipt_path) <= 300);

ALTER TABLE public.expense_claims
  ADD CONSTRAINT expense_claims_receipt_until_done CHECK (receipt_path IS
    NOT NULL OR (status = ANY (ARRAY['paid'::public.expense_claim_status, 'rejected'::public.expense_claim_status])));

ALTER TABLE public.expense_claims
  ADD CONSTRAINT expense_claims_rejection_message_check CHECK (char_length(rejection_message) >= 1 AND char_length(rejection_message) <= 1000);

ALTER TABLE public.expense_claims
  ADD CONSTRAINT expense_claims_rejection_reason_check CHECK (char_length(rejection_reason) >= 1 AND char_length(rejection_reason) <= 100);

ALTER TABLE public.expense_claims
  ADD CONSTRAINT expense_claims_decided_by_fkey FOREIGN KEY (decided_by) REFERENCES public.members(id) ON DELETE SET NULL;

ALTER TABLE public.expense_claims
  ADD CONSTRAINT expense_claims_member_id_fkey FOREIGN KEY (member_id) REFERENCES public.members(id);

ALTER TABLE public.expense_claims
  ADD CONSTRAINT expense_claims_paid_by_fkey FOREIGN KEY (paid_by) REFERENCES public.members(id) ON DELETE SET NULL;

GRANT INSERT (account_holder, amount_cents, description, event_id, iban, receipt_date, receipt_path) ON public.expense_claims TO authenticated;

GRANT SELECT ON public.expense_claims TO authenticated;