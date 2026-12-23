-- A new dashboard module, Apps: the tools DAC uses at the stand and on the podium (Anime Pictionary; later the DAC
-- Photo Booth). It sits after Evenementen in the menu. This file only adds the module to the list of modules; who may
-- open it is the next migration (give_apps_access), because Postgres lets a new value of an enum be used only after the
-- transaction that added it has committed, and every migration runs as one transaction.

alter type public.dashboard_module add value 'apps' after 'events';
