-- Who may open Apps (the module added in add_apps_module): every rank from stand-staff up, the people who stand at the
-- stand or on the podium; a plain member does not. They run these tools, so they get edit: Apps holds no data to keep
-- read-only. An internal role adds nothing. Every rank and every internal role has a cell per module in module_access, so
-- Beheer can change these cells later like any other.

insert into public.module_access (rank, module, access)
values
	('member', 'apps', 'none'),
	('stand_staff', 'apps', 'edit'),
	('event_manager', 'apps', 'edit'),
	('trial_yakuza', 'apps', 'edit'),
	('yakuza', 'apps', 'edit'),
	('head_yakuza', 'apps', 'edit'),
	('oyabun', 'apps', 'edit');

insert into public.module_access (internal_role, module, access)
values
	('editor', 'apps', 'none'),
	('treasurer', 'apps', 'none'),
	('web_developer', 'apps', 'none');
