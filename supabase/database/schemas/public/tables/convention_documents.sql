-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE TABLE public.convention_documents (
  id           bigint                   GENERATED ALWAYS AS IDENTITY NOT NULL,
  event_id     bigint                   NOT NULL,
  name         text                     NOT NULL,
  storage_path text                     NOT NULL,
  size_bytes   integer                  NOT NULL,
  is_for_staff boolean                  DEFAULT false NOT NULL,
  uploaded_by  bigint                   DEFAULT private.current_member_id(),
  created_at   timestamp with time zone DEFAULT now() NOT NULL
);

CREATE INDEX convention_documents_event_id_idx ON public.convention_documents (event_id);

CREATE INDEX convention_documents_uploaded_by_idx ON public.convention_documents (uploaded_by);

CREATE POLICY "Cons adds documents" ON public.convention_documents
  FOR INSERT
  TO authenticated
  WITH CHECK ((( SELECT private.access_level('cons'::public.dashboard_module) AS access_level) = 'edit'::public.access));

CREATE POLICY "Cons changes documents" ON public.convention_documents
  FOR UPDATE
  TO authenticated
  USING ((( SELECT private.access_level('cons'::public.dashboard_module) AS access_level) = 'edit'::public.access))
  WITH CHECK ((( SELECT private.access_level('cons'::public.dashboard_module) AS access_level) = 'edit'::public.access));

CREATE POLICY "Cons reads documents; the event team and an edition's staff rea" ON public.convention_documents
  FOR SELECT
  TO authenticated
  USING
    (((( SELECT private.access_level('cons'::public.dashboard_module) AS access_level) <> 'none'::public.access) OR (is_for_staff AND ((( SELECT
    private.access_level('events'::public.dashboard_module) AS access_level) = 'edit'::public.access) OR private.is_con_staff(event_id)))));

CREATE POLICY "Cons removes documents" ON public.convention_documents
  FOR DELETE
  TO authenticated
  USING ((( SELECT private.access_level('cons'::public.dashboard_module) AS access_level) = 'edit'::public.access));

COMMENT ON TABLE public.convention_documents IS 'A file of one edition of a convention, in the private bucket convention-documents, which the dashboard opens through a signed link that works for a short while: a contract or an invoice is not for everyone. Cons reads every document; the event team and the staff of its edition read only one marked is_for_staff.';

ALTER TABLE public.convention_documents
  ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.convention_documents
  ADD CONSTRAINT convention_documents_event_id_fkey FOREIGN KEY (event_id) REFERENCES public.con_editions(event_id) ON DELETE CASCADE;

ALTER TABLE public.convention_documents
  ADD CONSTRAINT convention_documents_name_check CHECK (char_length(TRIM(BOTH FROM name)) >= 1 AND char_length(TRIM(BOTH FROM name)) <= 200);

ALTER TABLE public.convention_documents
  ADD CONSTRAINT convention_documents_pkey PRIMARY KEY (id);

ALTER TABLE public.convention_documents
  ADD CONSTRAINT convention_documents_size_bytes_check CHECK (size_bytes >= 1 AND size_bytes <= 10485760);

ALTER TABLE public.convention_documents
  ADD CONSTRAINT convention_documents_storage_path_check CHECK (char_length(storage_path) >= 1 AND char_length(storage_path) <= 300);

ALTER TABLE public.convention_documents
  ADD CONSTRAINT convention_documents_storage_path_key UNIQUE (storage_path);

ALTER TABLE public.convention_documents
  ADD CONSTRAINT convention_documents_uploaded_by_fkey FOREIGN KEY (uploaded_by) REFERENCES public.members(id) ON DELETE SET NULL;

GRANT DELETE, SELECT ON public.convention_documents TO authenticated;

GRANT INSERT (event_id, is_for_staff, name, size_bytes, storage_path) ON public.convention_documents TO authenticated;

GRANT UPDATE (event_id, is_for_staff, name) ON public.convention_documents TO authenticated;