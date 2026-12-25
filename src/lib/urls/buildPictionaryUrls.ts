// What: the addresses of Anime Pictionary: the game, its "Publieksscherm" for the audience, its library, and the page
// of one anime's hints, with the builders that carry the library's choices to that page and back.
// Why: the menu (which pages fill the screen), the card on "Apps", the bars of the game, the library and one anime's
// hints, and the button that opens the "Publieksscherm" go to the same places, so each address is written once. The
// library keeps its choices in its address (?groep=…&zoek=…); the page of one anime's hints carries them after its id,
// so its way back opens the library as it was.
// Use: <Button url={PICTIONARY_URL} />, window.open(PICTIONARY_SCREEN_URL, …)
// <AnimeLibraryPoster url={buildAnimeHintsUrl(anime.mal_id, searchParams)} /> // '/…/anime/?id=50265&groep=half-af'
// <Button url={buildLibraryUrl(searchParams)} /> // '/…/bibliotheek/?groep=half-af'

// The game, which fills the screen.
export const PICTIONARY_URL = '/dashboard/apps/pictionary/';

// The "Publieksscherm": the second window, which the host drags to the beamer.
export const PICTIONARY_SCREEN_URL = '/dashboard/apps/pictionary/scherm/';

// The library: every anime with how far its hints are, to write them.
export const PICTIONARY_LIBRARY_URL = '/dashboard/apps/pictionary/bibliotheek/';

// The hints of one anime, opened from the library (?id=<MAL id>).
export const PICTIONARY_ANIME_HINTS_URL = '/dashboard/apps/pictionary/bibliotheek/anime/';

// The address of one anime's hints: its MAL id, then the library's choices from the library's address.
export const buildAnimeHintsUrl = (malId: number, libraryParams: URLSearchParams): string => {
	const params = new URLSearchParams({ id: String(malId) });

	for (const [name, value] of libraryParams) {
		if (name !== 'id') {
			params.append(name, value);
		}
	}

	return `${PICTIONARY_ANIME_HINTS_URL}?${params.toString()}`;
};

// The library with the choices the address of one anime's hints carries after its id: the way back to it.
export const buildLibraryUrl = (hintsParams: URLSearchParams): string => {
	const params = new URLSearchParams(hintsParams);

	params.delete('id');

	const query = params.toString();

	return query === '' ? PICTIONARY_LIBRARY_URL : `${PICTIONARY_LIBRARY_URL}?${query}`;
};
