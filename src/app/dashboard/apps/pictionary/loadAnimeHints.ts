// The hand-picked hints of Anime Pictionary: per anime its three hints, the anime a sequel shares them with, and the
// anime's Fandom wiki.

// One hand-picked hint, as the hints file holds it, with either a line drawing (`icon`, a name in hintIcons.ts) or the
// portrait of the character it belongs to (`portrait`, a file in the characters file's image folder).
export type AnimeHintEntry = {
	// What to draw, in Dutch: "Een duivelsvrucht".
	text: string;
	// The same in English, for the image searches: "A devil fruit".
	search: string;
	icon?: string;
	portrait?: {
		name: string;
		file: string;
	};
};

export type AnimeHintList = {
	// Per MAL id its three hints.
	hints: Record<string, AnimeHintEntry[]>;
	// Per MAL id of a sequel or film, the MAL id whose hints it shares.
	aliases: Record<string, number>;
	// Per MAL id, the host of its Fandom wiki: "onepiece.fandom.com".
	wikis: Record<string, string>;
};
