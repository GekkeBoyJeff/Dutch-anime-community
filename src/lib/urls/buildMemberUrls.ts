// What: the addresses of "Leden": the list of members, the bans and the log, and a member's dossier with each of its
// tabs and with "Warn geven" open.
// Why: the menu, the search, Start, the lists and the dossier link to the same places, so each address is built once.
// Use: buildDossierUrl(member.id), buildDossierUrl(member.id, 'notities'), buildGiveWarnUrl(member.id)

// "Leden › Iedereen": every member. Leden opens on it.
export const MEMBERS_URL = '/dashboard/leden/';

// "Leden › Bans": who is banned now, and the bans that were lifted.
export const BANS_URL = '/dashboard/leden/bans/';

// "Leden › Logboek": every moderation step.
export const MEMBER_LOG_URL = '/dashboard/leden/logboek/';

// A tab of a member's dossier, as &deel= in its address says it; "overzicht" is the page without one.
export type MemberTab = 'overzicht' | 'notities' | 'koppelingen';

// The address of a member's dossier, or of one of its tabs. It is one static page that reads ?id= and &deel=, because
// the site is a static export and the members join after it is built.
export const DOSSIER_URL = '/dashboard/leden/lid/';
export const buildDossierUrl = (memberId: number, part: MemberTab = 'overzicht'): string => {
	const url = `${DOSSIER_URL}?id=${memberId}`;

	return part === 'overzicht' ? url : `${url}&deel=${part}`;
};

// The dossier with the dialog "Warn geven" open at once (&warn=1), for "Warn geven aan …" in the search.
export const buildGiveWarnUrl = (memberId: number): string => `${buildDossierUrl(memberId)}&warn=1`;
