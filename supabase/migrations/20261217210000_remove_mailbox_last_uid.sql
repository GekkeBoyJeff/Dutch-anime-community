-- mailboxes.last_uid goes. It was how far mail-sync had fetched a mailbox's inbox; since mail-sync fetches every folder
-- of a mailbox (migration sync_mail_both_ways), each folder keeps that in mail_folders.last_uid, and the column only
-- stayed for the mail-sync deployed before then. Nothing reads or writes it anymore.

alter table public.mailboxes drop column last_uid;
