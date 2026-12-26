-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

-- What the database does by itself. The five fields are minute, hour, day, month and weekday, in UTC.

SELECT cron.schedule('build-every-night', '0 * * * *', $$select private.build_at_night()$$);

SELECT cron.schedule('end-expired-posts', '5 23 * * *', $$select private.end_expired_posts()$$);

SELECT cron.schedule('event-reminders', '0 17 * * *', $$select private.send_event_reminders()$$);

SELECT cron.schedule('mail-sync', '* * * * *', $$select private.request_mail_sync()$$);

SELECT cron.schedule('pass-expired-offers', '*/5 * * * *', $$select private.pass_expired_offers()$$);

SELECT cron.schedule('remove-old-cron-runs', '30 2 * * *', $$delete from cron.job_run_details where end_time < now() - interval '7 days'$$);

SELECT cron.schedule('remove-old-personal-data', '30 1 * * *', $$select private.remove_expired_data(); select private.request_expired_files_removal();$$);

SELECT cron.schedule('shift-reminders', '*/5 * * * *', $$select private.send_shift_reminders()$$);
