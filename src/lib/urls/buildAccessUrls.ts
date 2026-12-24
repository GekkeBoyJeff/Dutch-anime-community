// What: the addresses of "Beheer": the roles and the page of one role, the internal roles, the audit log and
// "Koppelingen".
// Why: the menu and the pages of Beheer link to the same places, so each address is written once.
// Use: <Button url={INTERNAL_ROLES_URL} />; buildRoleUrl('yakuza')

import type { RoleKey } from '@/lib/ranksAndRoles';

// "Beheer › Rollen": every rank and internal role, with what each may do. Beheer opens on it.
export const ROLES_URL = '/dashboard/beheer/';

// "Beheer › Interne rollen": who is "Redacteur", "Penningmeester" or "Web-developer".
export const INTERNAL_ROLES_URL = '/dashboard/beheer/interne-rollen/';

// "Beheer › Logboek": every step the audit log holds, from every module.
export const AUDIT_LOG_URL = '/dashboard/beheer/logboek/';

// "Beheer › Koppelingen": in the menu, with no screen yet ("Binnenkort").
export const LINKS_URL = '/dashboard/beheer/koppelingen/';

// The page of one role, with its access per module and who has it. One static page that reads ?id=, because the site
// is a static export.
export const ROLE_URL = '/dashboard/beheer/rol/';
export const buildRoleUrl = (role: RoleKey): string => `${ROLE_URL}?id=${role}`;
