-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

-- The folders that hold files, and who may read, add, change or remove a file in them.

-- card-banners: anyone with the address may read it
--   at most 5 MB; image/jpeg, image/png, image/webp

-- convention-documents: only who a rule below lets in
--   at most 10 MB; application/pdf, application/msword, application/vnd.openxmlformats-officedocument.wordprocessingml.document, image/jpeg, image/png, image/webp, image/heic

-- convention-logos: anyone with the address may read it
--   at most 5 MB; image/jpeg, image/png, image/webp, image/svg+xml

-- event-photos: anyone with the address may read it
--   at most 5 MB; image/jpeg, image/png, image/webp

-- mail: only who a rule below lets in
--   at most 10 MB; any kind of file

-- mail-answer-files: only who a rule below lets in
--   at most 10 MB; any kind of file

-- media: anyone with the address may read it
--   at most 10 MB; image/jpeg, image/png, image/webp, image/svg+xml

-- pictionary-pictures: anyone with the address may read it
--   at most 1 MB; image/jpeg, image/png, image/webp

-- receipts: only who a rule below lets in
--   at most 10 MB; image/jpeg, image/png, image/webp, image/heic, application/pdf

CREATE POLICY "Cons reads the files of logos" ON storage.objects
  FOR SELECT
  TO authenticated
  USING (((bucket_id = 'convention-logos'::text) AND (( SELECT private.access_level('cons'::dashboard_module) AS access_level) = 'edit'::access)));

CREATE POLICY "Cons removes the files of documents" ON storage.objects
  FOR DELETE
  TO authenticated
  USING (((bucket_id = 'convention-documents'::text) AND (( SELECT private.access_level('cons'::dashboard_module) AS access_level) = 'edit'::access)));

CREATE POLICY "Cons removes the files of logos" ON storage.objects
  FOR DELETE
  TO authenticated
  USING (((bucket_id = 'convention-logos'::text) AND (( SELECT private.access_level('cons'::dashboard_module) AS access_level) = 'edit'::access)));

CREATE POLICY "Cons uploads the files of documents" ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (((bucket_id = 'convention-documents'::text) AND (( SELECT private.access_level('cons'::dashboard_module) AS access_level) = 'edit'::access)));

CREATE POLICY "Cons uploads the files of logos" ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (((bucket_id = 'convention-logos'::text) AND (( SELECT private.access_level('cons'::dashboard_module) AS access_level) = 'edit'::access)));

CREATE POLICY "Geld removes invoices of its costs" ON storage.objects
  FOR DELETE
  TO authenticated
  USING (((bucket_id = 'receipts'::text) AND ((storage.foldername(name))[1] = 'costs'::text) AND (( SELECT private.access_level('money'::dashboard_module) AS access_level) = 'edit'::access)));

CREATE POLICY "Inhoud reads media files" ON storage.objects
  FOR SELECT
  TO authenticated
  USING (((bucket_id = 'media'::text) AND (( SELECT private.access_level('content'::dashboard_module) AS access_level) = 'edit'::access)));

CREATE POLICY "Inhoud removes media files no page or post shows" ON storage.objects
  FOR DELETE
  TO authenticated
  USING (((bucket_id = 'media'::text) AND (( SELECT private.access_level('content'::dashboard_module) AS access_level) = 'edit'::access) AND (NOT (EXISTS ( SELECT 1
   FROM private.find_media_uses(regexp_replace(objects.name, '-[0-9]{1,5}(\.[a-z0-9]+)$'::text, '\1'::text)) find_media_uses(kind, id, title))))));

CREATE POLICY "Inhoud replaces media files" ON storage.objects
  FOR UPDATE
  TO authenticated
  USING (((bucket_id = 'media'::text) AND (( SELECT private.access_level('content'::dashboard_module) AS access_level) = 'edit'::access)))
  WITH CHECK (((bucket_id = 'media'::text) AND (( SELECT private.access_level('content'::dashboard_module) AS access_level) = 'edit'::access)));

CREATE POLICY "Inhoud uploads media files" ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (((bucket_id = 'media'::text) AND (( SELECT private.access_level('content'::dashboard_module) AS access_level) = 'edit'::access)));

CREATE POLICY "Members read the files of the documents they may read" ON storage.objects
  FOR SELECT
  TO authenticated
  USING (((bucket_id = 'convention-documents'::text) AND ((( SELECT private.access_level('cons'::dashboard_module) AS access_level) <> 'none'::access) OR (EXISTS ( SELECT 1
   FROM convention_documents document
  WHERE (document.storage_path = objects.name))))));

CREATE POLICY "Members read their own receipts; Geld reads all" ON storage.objects
  FOR SELECT
  TO authenticated
  USING (((bucket_id = 'receipts'::text) AND (((storage.foldername(name))[1] = (( SELECT private.current_member_id() AS current_member_id))::text) OR (( SELECT private.access_level('money'::dashboard_module) AS access_level) <> 'none'::access))));

CREATE POLICY "Members remove their own receipt no claim or cost points at" ON storage.objects
  FOR DELETE
  TO authenticated
  USING (((bucket_id = 'receipts'::text) AND ((storage.foldername(name))[1] = (( SELECT private.current_member_id() AS current_member_id))::text) AND (NOT private.is_receipt_used(name))));

CREATE POLICY "Staff upload receipts; Geld uploads invoices" ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (((bucket_id = 'receipts'::text) AND ((((storage.foldername(name))[1] = (( SELECT private.current_member_id() AS current_member_id))::text) AND (( SELECT private.current_rank() AS current_rank) <> 'member'::member_rank)) OR (((storage.foldername(name))[1] = 'costs'::text) AND (( SELECT private.access_level('money'::dashboard_module) AS access_level) = 'edit'::access)))));

CREATE POLICY "The event team reads event photos" ON storage.objects
  FOR SELECT
  TO authenticated
  USING (((bucket_id = 'event-photos'::text) AND (( SELECT private.access_level('events'::dashboard_module) AS access_level) = 'edit'::access)));

CREATE POLICY "The event team reads the invoices they uploaded" ON storage.objects
  FOR SELECT
  TO authenticated
  USING (((bucket_id = 'receipts'::text) AND ((storage.foldername(name))[1] = 'costs'::text) AND (owner_id = (( SELECT auth.uid() AS uid))::text) AND (( SELECT private.access_level('events'::dashboard_module) AS access_level) = 'edit'::access)));

CREATE POLICY "The event team removes event photos" ON storage.objects
  FOR DELETE
  TO authenticated
  USING (((bucket_id = 'event-photos'::text) AND (( SELECT private.access_level('events'::dashboard_module) AS access_level) = 'edit'::access)));

CREATE POLICY "The event team replaces event photos" ON storage.objects
  FOR UPDATE
  TO authenticated
  USING (((bucket_id = 'event-photos'::text) AND (( SELECT private.access_level('events'::dashboard_module) AS access_level) = 'edit'::access)))
  WITH CHECK (((bucket_id = 'event-photos'::text) AND (( SELECT private.access_level('events'::dashboard_module) AS access_level) = 'edit'::access)));

CREATE POLICY "The event team uploads event photos" ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (((bucket_id = 'event-photos'::text) AND (( SELECT private.access_level('events'::dashboard_module) AS access_level) = 'edit'::access)));

CREATE POLICY "The event team uploads invoices for event costs" ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (((bucket_id = 'receipts'::text) AND ((storage.foldername(name))[1] = 'costs'::text) AND (( SELECT private.access_level('events'::dashboard_module) AS access_level) = 'edit'::access)));

CREATE POLICY "Who answers reads their uploads and the files of answers" ON storage.objects
  FOR SELECT
  TO authenticated
  USING (((bucket_id = 'mail-answer-files'::text) AND ((((storage.foldername(name))[1] = (( SELECT private.current_member_id() AS current_member_id))::text) AND ( SELECT private.can_answer_mail() AS can_answer_mail)) OR (EXISTS ( SELECT 1
   FROM mail_attachments attachment
  WHERE (attachment.storage_path = objects.name))))));

CREATE POLICY "Who answers uploads files into their own folder" ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (((bucket_id = 'mail-answer-files'::text) AND ((storage.foldername(name))[1] = (( SELECT private.current_member_id() AS current_member_id))::text) AND ( SELECT private.can_answer_mail() AS can_answer_mail)));
