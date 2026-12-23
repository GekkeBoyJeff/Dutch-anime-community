-- A new dashboard module, Cons: the conventions DAC goes to (Dutch Comic Con, AnimeCon), each with its editions, the
-- people at the con, what was agreed, the practical side and the documents. It sits after Evenementen in the menu,
-- before Apps. This file only adds the module to the list of modules; who may open it and its tables are the next
-- migration (create_cons), because Postgres lets a new value of an enum be used only after the transaction that added
-- it has committed, and every migration runs as one transaction.

alter type public.dashboard_module add value 'cons' after 'events';
