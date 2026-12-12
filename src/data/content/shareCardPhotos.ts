// What: reads the photo of an address of the site (SiteAddress.imageUrl), which its share card is cut from during the
// build.
// Why: a page, event or post with a photo of its own is shared with that photo, made into a JPEG of the card's size
// (src/app/share-cards/[card]/route.tsx), so the build needs the photo's file: a file of the site itself (/media/…) is
// in public/, any other is in Storage or elsewhere and is fetched. A file of its own, apart from livePage.ts, because it
// reads from the disk and the editors' preview brings livePage.ts into the browser.
// Use: const photo = await loadShareCardPhoto(address.imageUrl);

import { readFile } from 'node:fs/promises';
import path from 'node:path';

export const loadShareCardPhoto = async (url: string): Promise<Buffer> => {
	if (url.startsWith('/')) {
		return readFile(path.join(process.cwd(), 'public', url));
	}

	const response = await fetch(url);

	if (!response.ok) {
		throw new Error(`Could not load the photo ${url} for its share card: HTTP ${response.status}`);
	}

	return Buffer.from(await response.arrayBuffer());
};
