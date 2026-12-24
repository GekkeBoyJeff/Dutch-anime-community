// What: the addresses of "Cons": the list of conventions, one convention's page with each of its tabs, and one contact
// of a convention opened over its page.
// Why: the menu, the list, the tabs and the pages after making or removing a convention link to the same places, so each
// address is built once.
// Use: <Button url={CONS_URL} />, buildConventionUrl(convention.id, 'contacten'), buildConventionContactUrl(id, contact.id)

// "Cons": every convention DAC goes to.
export const CONS_URL = '/dashboard/cons/';

// A tab of a convention's page, as &deel= in its address says it; "overzicht" is the page without one, and "meer" the
// list of the parts a phone has no tab for.
export type ConventionPart = 'overzicht' | 'contacten' | 'informatie' | 'documenten' | 'edities' | 'mail' | 'meer';

// The page of one convention, or one of its tabs. It is one static page that reads ?id= and &deel=, because the site is
// a static export and the conventions are made after it is built.
export const CONVENTION_URL = '/dashboard/cons/conventie/';
export const buildConventionUrl = (id: number, part: ConventionPart = 'overzicht'): string => {
	const url = `${CONVENTION_URL}?id=${id}`;

	return part === 'overzicht' ? url : `${url}&deel=${part}`;
};

// One person at the con, opened over a tab of the convention's page (&contact=). Defaults to "Contacten", where the
// contacts are; the Overzicht keeps itself under the contact it opens.
export const buildConventionContactUrl = (id: number, contactId: number, part: ConventionPart = 'contacten'): string => (
	`${buildConventionUrl(id, part)}&contact=${contactId}`
);
