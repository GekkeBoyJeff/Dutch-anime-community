// What: the addresses of "Cons": the list of conventions, and one convention's page.
// Why: the menu, the list and the pages after making or removing a convention link to the same places, so each address
// is built once.
// Use: <Button url={CONS_URL} />, buildConventionUrl(convention.id)

// "Cons": every convention DAC goes to.
export const CONS_URL = '/dashboard/cons/';

// The page of one convention. It is one static page that reads ?id=, because the site is a static export and the
// conventions are made after it is built.
export const buildConventionUrl = (id: number): string => `${CONS_URL}conventie/?id=${id}`;
