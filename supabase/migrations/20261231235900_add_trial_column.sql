-- What: a column that nothing uses, on the bans.
-- Why: a trial of the workflow "Database files". It is never merged.

alter table public.bans add column trial_note text;

comment on column public.bans.trial_note is 'Only for a trial of a workflow.';
