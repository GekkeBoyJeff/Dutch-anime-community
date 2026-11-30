// What: the faces of the team for a card in the menu bar that asks for them (hasTeamFaces): each person's photo from
// their member card, or Amelia for whoever has none or keeps theirs hidden (Avatar shows her).
// Why: such a card is about the team, so its faces follow the roles as they are, the same people Het team shows. The
// build reads them with the menu bar; the preview of the menu bar reads the same in the browser.
// Use: const teamFaces = await loadTeamFaces(supabase);

import type { SupabaseClient } from '@supabase/supabase-js';

import type { AvatarProps } from '@/materials/basics/Avatar/Avatar';
import { loadTeamPeople } from '@/materials/contentBlocks/TeamGrid/loadTeam';
import type { Database } from '@/types/database.types';

// The card has room for one row of five faces; the whole team is one click away, on Het team.
const MOST_FACES = 5;

export const loadTeamFaces = async (supabase: SupabaseClient<Database>): Promise<AvatarProps[]> => {
	const team = await loadTeamPeople(supabase);
	const shown = team.slice(0, MOST_FACES);

	return shown.map((person) => ({
		src: person.card.photoUrl,
	}));
};
