// What: the addresses of "Beheer": the access table, the internal roles, the audit log and "Koppelingen".
// Why: the menu and the pages of Beheer link to the same places, so each address is written once.
// Use: <Button url={INTERNAL_ROLES_URL} />

// "Beheer › Rollen": the access table, per module and per rank or internal role. Beheer opens on it.
export const ROLES_URL = '/dashboard/beheer/';

// "Beheer › Interne rollen": who is "Redacteur", "Penningmeester" or "Web-developer".
export const INTERNAL_ROLES_URL = '/dashboard/beheer/interne-rollen/';

// "Beheer › Logboek": every step the audit log holds, from every module.
export const AUDIT_LOG_URL = '/dashboard/beheer/logboek/';

// "Beheer › Koppelingen": in the menu, with no screen yet ("Binnenkort").
export const LINKS_URL = '/dashboard/beheer/koppelingen/';
