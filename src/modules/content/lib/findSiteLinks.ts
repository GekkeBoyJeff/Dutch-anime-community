// What: every address on this site that props link to (every `url` in them), without its #part or ?part and without a
// slash at the end, once each; a web address (https://…) is not on the site and stays out.
// Why: a menu item or a footer link is a plain address, so it goes nowhere when the page behind it moves, goes off the
// site or is removed; the page editor and "Verwijderen" in the list of pages warn about that.
// Use: const links = findSiteLinks([version.navigation, version.footer]);

export const findSiteLinks = (props: unknown[]): string[] => {
	const links = new Set<string>();

	const collect = (value: unknown, key?: string) => {
		if (Array.isArray(value)) {
			for (const item of value) {
				collect(item);
			}

			return;
		}

		if (value !== null && typeof value === 'object') {
			for (const [childKey, child] of Object.entries(value)) {
				collect(child, childKey);
			}

			return;
		}

		// '//' starts an address on another site, as https:// does.
		if (key === 'url' && typeof value === 'string' && value.startsWith('/') && !value.startsWith('//')) {
			const [address = '/'] = value.split(/[?#]/);

			links.add(address.replace(/(.)\/+$/, '$1'));
		}
	};

	for (const value of props) {
		collect(value);
	}

	return [...links];
};
