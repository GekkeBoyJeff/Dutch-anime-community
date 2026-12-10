// What: the address of Google Images for a hint: its English words with the anime's title in front.
// Why: the drawer opens more pictures of the hint drawn now, and the library looks for a picture to upload; both search
// the same way. The words without the anime's name give stock photos.
// Use: const url = getImageSearchUrl(anime, hint.search); // https://www.google.com/search?tbm=isch&q=Naruto%20…

import type { CatalogAnime } from '@/data/pictionary/animeCatalog';
import { getDisplayTitle } from '@/lib/pictionary/readAnimeCatalog';

const IMAGE_SEARCH_URL = 'https://www.google.com/search?tbm=isch&q=';

export const getImageSearchUrl = (anime: CatalogAnime, search: string): string => `${IMAGE_SEARCH_URL}${encodeURIComponent(`${getDisplayTitle(anime)} ${search}`)}`;
