-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE TABLE public.convention_mail_addresses (
  convention_id bigint NOT NULL,
  address       text   NOT NULL
);

CREATE TRIGGER limit_convention_mail_addresses
  BEFORE INSERT ON public.convention_mail_addresses
  FOR EACH ROW
  EXECUTE FUNCTION private.limit_convention_mail_addresses();

CREATE POLICY "Cons with edit access adds mail addresses" ON public.convention_mail_addresses
  FOR INSERT
  TO authenticated
  WITH CHECK ((( SELECT private.access_level('cons'::public.dashboard_module) AS access_level) = 'edit'::public.access));

CREATE POLICY "Cons with edit access reads the mail addresses" ON public.convention_mail_addresses
  FOR SELECT
  TO authenticated
  USING ((( SELECT private.access_level('cons'::public.dashboard_module) AS access_level) = 'edit'::public.access));

CREATE POLICY "Cons with edit access removes mail addresses" ON public.convention_mail_addresses
  FOR DELETE
  TO authenticated
  USING ((( SELECT private.access_level('cons'::public.dashboard_module) AS access_level) = 'edit'::public.access));

COMMENT ON TABLE public.convention_mail_addresses IS 'The addresses and whole domains whose mail belongs to a convention, for Cons with edit access alone, because who wrote to DAC is contact data. A table of its own and not a column of conventions: everyone who reads a convention would read such a column, and RLS cannot hide a column.';

ALTER TABLE public.convention_mail_addresses
  ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.convention_mail_addresses
  ADD CONSTRAINT convention_mail_addresses_address_check CHECK (char_length(address) <= 200 AND address ~ '^[a-z0-9._%+-]*@[a-z0-9-]+(\.[a-z0-9-]+)+$'::text);

ALTER TABLE public.convention_mail_addresses
  ADD CONSTRAINT convention_mail_addresses_pkey PRIMARY KEY (convention_id, address);

ALTER TABLE public.convention_mail_addresses
  ADD CONSTRAINT convention_mail_addresses_convention_id_fkey FOREIGN KEY (convention_id) REFERENCES public.conventions(id) ON DELETE CASCADE;

GRANT DELETE, SELECT ON public.convention_mail_addresses TO authenticated;

GRANT INSERT (address, convention_id) ON public.convention_mail_addresses TO authenticated;