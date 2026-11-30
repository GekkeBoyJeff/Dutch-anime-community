// What: says what is wrong with the address of a page, in words for the editor, or nothing.
// Why: the database refuses an address that breaks its rule (private.is_page_address, in the migration
// nested_addresses_and_menu_in_navigation); the editor says why before anything is saved. "Nieuwe pagina" in
// "Inhoud › Pagina's" and the settings of a page in the editor both check it.
// Use: const problem = findPathProblem('/over-dac/geschiedenis', takenPaths);

// The longest an address may be, as the database allows.
const PATH_MAX = 80;

// The first part of an address where the code has a page or a folder of its own: the dashboard, sign-in, the editor's
// preview, a survey (/e), the page after deleting an account, the files of the site (media, downloads) and the 404 page.
const RESERVED_FIRST_PARTS = ['dashboard', 'login', 'voorbeeld', 'e', 'account-verwijderd', 'media', 'downloads', '404'];

// Addresses under which the code makes the pages itself: an event at /events/<slug>, a post at /nieuws/<slug>.
const RESERVED_PARENTS = ['events', 'nieuws'];

export const findPathProblem = (path: string, takenPaths: string[]): string | undefined => {
	// Parts of lower-case words and numbers with a dash between them, split by a slash: /over-dac/geschiedenis.
	if (!/^\/([a-z0-9]+(-[a-z0-9]+)*(\/[a-z0-9]+(-[a-z0-9]+)*)*)?$/.test(path)) {
		return 'Alleen kleine letters en cijfers, met een streepje ertussen, en een / tussen twee delen.';
	}

	if (path.length > PATH_MAX) {
		return `Hooguit ${PATH_MAX} tekens.`;
	}

	const [firstPart = '', ...otherParts] = path.slice(1).split('/');

	if (RESERVED_FIRST_PARTS.includes(firstPart)) {
		return `/${firstPart} is van de site zelf. Kies een ander adres.`;
	}

	if (RESERVED_PARENTS.includes(firstPart) && otherParts.length > 0) {
		return `Onder /${firstPart} maakt de site zelf de pagina's. Kies een ander adres.`;
	}

	if (takenPaths.includes(path)) {
		return 'Een andere pagina heeft dit adres al.';
	}

	return undefined;
};
