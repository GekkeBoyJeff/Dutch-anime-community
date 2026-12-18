CREATE TABLE public.convention_contacts (
  id            bigint                   GENERATED ALWAYS AS IDENTITY NOT NULL,
  convention_id bigint                   NOT NULL,
  member_id     bigint,
  name          text,
  role          text                     NOT NULL,
  organisation  text,
  email         text,
  phone         text,
  note          text,
  added_by      bigint                   DEFAULT private.current_member_id(),
  created_at    timestamp with time zone DEFAULT now() NOT NULL
);

CREATE INDEX convention_contacts_member_id_idx ON public.convention_contacts (member_id);

CREATE INDEX convention_contacts_added_by_idx ON public.convention_contacts (added_by);

CREATE POLICY "Cons adds contacts" ON public.convention_contacts
  FOR INSERT
  TO authenticated
  WITH CHECK ((( SELECT private.access_level('cons'::public.dashboard_module) AS access_level) = 'edit'::public.access));

CREATE POLICY "Cons changes contacts" ON public.convention_contacts
  FOR UPDATE
  TO authenticated
  USING ((( SELECT private.access_level('cons'::public.dashboard_module) AS access_level) = 'edit'::public.access))
  WITH CHECK ((( SELECT private.access_level('cons'::public.dashboard_module) AS access_level) = 'edit'::public.access));

CREATE POLICY "Cons reads the members of DAC; with edit access the people too" ON public.convention_contacts
  FOR SELECT
  TO authenticated
  USING (((( SELECT private.access_level('cons'::public.dashboard_module) AS access_level) = 'edit'::public.access) OR ((member_id IS
    NOT NULL) AND (( SELECT private.access_level('cons'::public.dashboard_module) AS access_level) <> 'none'::public.access))));

CREATE POLICY "Cons removes contacts" ON public.convention_contacts
  FOR DELETE
  TO authenticated
  USING ((( SELECT private.access_level('cons'::public.dashboard_module) AS access_level) = 'edit'::public.access));

ALTER TABLE public.convention_contacts
  ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.convention_contacts
  ADD CONSTRAINT convention_contacts_check CHECK (num_nonnulls(member_id, name) = 1);

ALTER TABLE public.convention_contacts
  ADD CONSTRAINT convention_contacts_convention_id_member_id_key UNIQUE (convention_id, member_id);

ALTER TABLE public.convention_contacts
  ADD CONSTRAINT convention_contacts_email_check CHECK (char_length(email) <= 200 AND email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'::text);

ALTER TABLE public.convention_contacts
  ADD CONSTRAINT convention_contacts_member_check CHECK (member_id IS NULL OR num_nonnulls(organisation, email, phone, note) = 0);

ALTER TABLE public.convention_contacts
  ADD CONSTRAINT convention_contacts_name_check CHECK (char_length(TRIM(BOTH FROM name)) >= 1 AND char_length(TRIM(BOTH FROM name)) <= 100);

ALTER TABLE public.convention_contacts
  ADD CONSTRAINT convention_contacts_note_check CHECK (char_length(TRIM(BOTH FROM note)) >= 1 AND char_length(TRIM(BOTH FROM note)) <= 500);

ALTER TABLE public.convention_contacts
  ADD CONSTRAINT convention_contacts_organisation_check CHECK (char_length(TRIM(BOTH FROM organisation)) >= 1 AND char_length(TRIM(BOTH FROM organisation)) <= 100);

ALTER TABLE public.convention_contacts
  ADD CONSTRAINT convention_contacts_phone_check CHECK (char_length(TRIM(BOTH FROM phone)) >= 1 AND char_length(TRIM(BOTH FROM phone)) <= 40);

ALTER TABLE public.convention_contacts
  ADD CONSTRAINT convention_contacts_pkey PRIMARY KEY (id);

ALTER TABLE public.convention_contacts
  ADD CONSTRAINT convention_contacts_role_check CHECK (char_length(TRIM(BOTH FROM role)) >= 1 AND char_length(TRIM(BOTH FROM role)) <= 100);

ALTER TABLE public.convention_contacts
  ADD CONSTRAINT convention_contacts_convention_id_fkey FOREIGN KEY (convention_id) REFERENCES public.conventions(id) ON DELETE CASCADE;

ALTER TABLE public.convention_contacts
  ADD CONSTRAINT convention_contacts_added_by_fkey FOREIGN KEY (added_by) REFERENCES public.members(id) ON DELETE SET NULL;

ALTER TABLE public.convention_contacts
  ADD CONSTRAINT convention_contacts_member_id_fkey FOREIGN KEY (member_id) REFERENCES public.members(id) ON DELETE CASCADE;

GRANT DELETE, SELECT ON public.convention_contacts TO authenticated;

GRANT INSERT (convention_id, email, member_id, name, note, organisation, phone, ROLE) ON public.convention_contacts TO authenticated;

GRANT UPDATE (email, name, note, organisation, phone, ROLE) ON public.convention_contacts TO authenticated;