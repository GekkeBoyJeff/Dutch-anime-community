// What: the addresses of "Leden": the list of members, the tickets, the bans and the log, a member's dossier with each
// of its tabs and with "Warn geven" open, and one ticket with its transcript.
// Why: the menu, its counts, the search, Start, the lists, the dossier and the ticket pages link to the same places, so
// each address is built once.
// Use: buildDossierUrl(member.id), buildDossierUrl(member.id, 'notities'), buildTicketUrl(ticket.id, 'transcript')

// "Leden › Iedereen": every member. Leden opens on it.
export const MEMBERS_URL = '/dashboard/leden/';

// "Leden › Tickets": the closed Discord tickets.
export const TICKETS_URL = '/dashboard/leden/tickets/';

// "Leden › Bans": who is banned now, and the bans that were lifted.
export const BANS_URL = '/dashboard/leden/bans/';

// "Leden › Logboek": every moderation step.
export const MEMBER_LOG_URL = '/dashboard/leden/logboek/';

// A tab of a member's dossier, as &deel= in its address says it; "overzicht" is the page without one.
export type MemberTab = 'overzicht' | 'notities' | 'tickets' | 'koppelingen';

// The address of a member's dossier, or of one of its tabs. It is one static page that reads ?id= and &deel=, because
// the site is a static export and the members join after it is built.
export const buildDossierUrl = (memberId: number, part: MemberTab = 'overzicht'): string => {
	const url = `${MEMBERS_URL}lid/?id=${memberId}`;

	return part === 'overzicht' ? url : `${url}&deel=${part}`;
};

// The dossier with the dialog "Warn geven" open at once (&warn=1), for "Warn geven aan …" in the search.
export const buildGiveWarnUrl = (memberId: number): string => `${buildDossierUrl(memberId)}&warn=1`;

// The address of one ticket's page, or of its whole conversation ("transcript"); a static page that reads ?id= and
// &deel= as well.
export const buildTicketUrl = (ticketId: number, part?: 'transcript'): string => {
	const url = `${TICKETS_URL}ticket/?id=${ticketId}`;

	return part ? `${url}&deel=${part}` : url;
};
