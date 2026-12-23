// What: reads the photo of an address of the site (SiteAddress.imageUrl), which its share card is cut from during the
// build.
// Why: a page, event or post with a photo of its own is shared with that photo, made into a JPEG of the card's size
// (src/app/share-cards/[card]/route.tsx), so the build needs the photo's file: a file of the site itself (/media/…) is
// in public/, any other is in Storage or elsewhere and is fetched. A file of its own, apart from livePage.ts, because it
// reads from the disk and the editors' preview brings livePage.ts into the browser.
// Use: const photo = await loadShareCardPhoto(address.imageUrl);

import { readFile } from 'node:fs/promises';
import path from 'node:path';

// The folder of the site's own photos: a /media/… address is read from here, and only from here.
const MEDIA_FOLDER = path.join(process.cwd(), 'public', 'media');

// The address comes from what editors stored, so the build reads only a file inside the media folder (an address with
// /../ that climbs out of it is refused) and fetches only over https.
export const loadShareCardPhoto = async (url: string): Promise<Buffer> => {
	if (url.startsWith('/')) {
		const file = path.join(process.cwd(), 'public', url);

		if (!file.startsWith(`${MEDIA_FOLDER}${path.sep}`)) {
			throw new Error(`The photo ${url} for its share card is not in the site's media folder.`);
		}

		return readFile(file);
	}

	if (!url.startsWith('https://')) {
		throw new Error(`The photo ${url} for its share card is not an https address.`);
	}

	const response = await fetch(url);

	if (!response.ok) {
		throw new Error(`Could not load the photo ${url} for its share card: HTTP ${response.status}`);
	}

	return Buffer.from(await response.arrayBuffer());
};
