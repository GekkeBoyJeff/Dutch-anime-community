-- A mail that came in shows in "Berichten" as its sender made it, its HTML with the pictures in it, instead of only its
-- text. A picture inside the HTML points at a part of the mail by that part's Content-ID (<img src="cid:…">), so
-- mail_attachments keeps the Content-ID of a part its HTML shows: mail-sync stores such a picture as a row of its own
-- (a file that the HTML shows too keeps its row), and the dashboard fetches it from the mailbox through
-- mail-attachment, as it fetches a file, and leaves it out of the list of files. Null for every other part, and for
-- every part stored before this.
--
-- The policy on mail_attachments stays as it is: whoever may read the mail reads its parts, the Content-ID included,
-- through the table's select grant; mail-sync adds them through its insert grant.

-- A Content-ID as mailparser gives it, without the angle brackets; a header line holds at most 998 characters.
alter table public.mail_attachments
	add column content_id text check (char_length(content_id) between 1 and 998);
