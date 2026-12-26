-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE TABLE public.roster_withdrawals (
  id         bigint                   GENERATED ALWAYS AS IDENTITY NOT NULL,
  staff_id   bigint                   NOT NULL,
  starts_at  timestamp with time zone NOT NULL,
  ends_at    timestamp with time zone NOT NULL,
  reason     text,
  status     public.withdrawal_status DEFAULT 'open'::public.withdrawal_status NOT NULL,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  decided_at timestamp with time zone,
  decided_by bigint,
  answer     text
);

CREATE INDEX roster_withdrawals_decided_by_idx ON public.roster_withdrawals (decided_by);

CREATE INDEX roster_withdrawals_staff_id_idx ON public.roster_withdrawals (staff_id);

CREATE POLICY "Members read their own requests; the event team reads all" ON public.roster_withdrawals
  FOR SELECT
  TO authenticated
  USING (((( SELECT private.access_level('events'::public.dashboard_module) AS access_level) = 'edit'::public.access) OR (EXISTS ( SELECT 1
   FROM public.staff
  WHERE ((staff.id = roster_withdrawals.staff_id) AND (staff.member_id = ( SELECT private.current_member_id() AS current_member_id)))))));

CREATE POLICY "Who asked removes their own request" ON public.roster_withdrawals
  FOR DELETE
  TO authenticated
  USING ((EXISTS ( SELECT 1
   FROM public.staff
  WHERE ((staff.id = roster_withdrawals.staff_id) AND (staff.member_id = ( SELECT private.current_member_id() AS current_member_id))))));

COMMENT ON TABLE public.roster_withdrawals IS 'A request from someone on the staff to leave blocks once the roster is fixed, read by who asked and by the event team, who decides. Only request_withdrawal() and decide_withdrawal() write it; who asked may remove their own request.';

ALTER TABLE public.roster_withdrawals
  ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.roster_withdrawals
  ADD CONSTRAINT roster_withdrawals_answer_check CHECK (char_length(answer) >= 1 AND char_length(answer) <= 300);

ALTER TABLE public.roster_withdrawals
  ADD CONSTRAINT roster_withdrawals_check CHECK (ends_at > starts_at);

ALTER TABLE public.roster_withdrawals
  ADD CONSTRAINT roster_withdrawals_decided_by_fkey FOREIGN KEY (decided_by) REFERENCES public.members(id) ON DELETE SET NULL;

ALTER TABLE public.roster_withdrawals
  ADD CONSTRAINT roster_withdrawals_pkey PRIMARY KEY (id);

ALTER TABLE public.roster_withdrawals
  ADD CONSTRAINT roster_withdrawals_reason_check CHECK (char_length(reason) <= 200);

ALTER TABLE public.roster_withdrawals
  ADD CONSTRAINT roster_withdrawals_staff_id_fkey FOREIGN KEY (staff_id) REFERENCES public.staff(id) ON DELETE CASCADE;

GRANT DELETE, SELECT ON public.roster_withdrawals TO authenticated;