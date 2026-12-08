// What: loads the signed-in member's own row and roles, as the "Jij › Gegevens" form holds them: who they are, the
// fields they may change, and the banner the row points at; and turns a banner path into the banner the form shows
// (toCardBanner).
// Why: the page only shows and edits the form; loading and saving the member's own row live beside it.
// Use: loadOwnDetails().then((details) => setState({ status: 'ready', ...details }));
// const banner = toCardBanner(bannerPath);

import { getCardBannerUrl } from '@/lib/getCardBannerUrl';
import { getTeamGroup } from '@/lib/getTeamGroup';
import { getSupabase } from '@/lib/supabase';
import type { Database } from '@/types/database.types';

import type { CardBanner } from './BannerField';

export type CardPhoto = Database['public']['Enums']['card_photo'];

// The fields a member may change, as the form holds them.
export type OwnProfile = {
	displayName: string;
	favouriteAnime: string;
	cardPhoto: CardPhoto;
	isOnThankYouWall: boolean;
	about: string;
	// The banner of their team card: the one in card-banners, or a file just picked. Defaults to none.
	banner?: CardBanner;
	// Whether their team card shows the banner.
	isBannerShown: boolean;
};

// Who the page is about: their account, their member id and name, and whether they are in the team.
export type OwnIdentity = {
	userId: string;
	// Their member id: their folder for banners.
	memberId: number;
	name: string;
	// Whether they are in the team: only then they have a card on Het team, with their own banner at the top if they
	// like and a few words of theirs on the back.
	isInTeam: boolean;
};

// The member as the page loads them: who they are, the fields they may change, and the banner the row points at.
export type OwnDetails = {
	identity: OwnIdentity;
	profile: OwnProfile;
	// The path of the banner the row points at now, so a save knows which banner it replaces. Null without one.
	savedBannerPath: string | null;
};

// The banner of a path in the public bucket card-banners, as the form shows it; none without a path.
export const toCardBanner = (path: string | null): CardBanner | undefined => {
	if (!path) {
		return undefined;
	}

	return {
		path,
		previewUrl: getCardBannerUrl(getSupabase(), path),
	};
};

// Loads the signed-in member's own row. The layout only shows this page with a session, so it is there.
export const loadOwnDetails = async (): Promise<OwnDetails> => {
	const supabase = getSupabase();
	const { data: { session } } = await supabase.auth.getSession();

	if (!session) {
		throw new Error('Gegevens needs a session; the dashboard layout sends you to /login/ without one.');
	}

	const { data, error } = await supabase
		.from('members')
		.select('id, discord_name, display_name, favourite_anime, card_photo, show_on_thank_you_wall, rank, about, card_banner_path, shows_card_banner')
		// Filtered on the own user: with access to "Leden" the same select would return every member.
		.eq('auth_user_id', session.user.id)
		.single();

	if (error) {
		throw error;
	}

	// Their own roles, which RLS lets them read: someone who writes or builds the site is in the team without a team rank.
	const rolesResult = await supabase.from('member_internal_roles').select('internal_role').eq('member_id', data.id);

	if (rolesResult.error) {
		throw rolesResult.error;
	}

	const roles = rolesResult.data.map((held) => held.internal_role);

	return {
		identity: {
			userId: session.user.id,
			memberId: data.id,
			name: data.display_name ?? data.discord_name,
			isInTeam: getTeamGroup(data.rank, roles) !== undefined,
		},
		profile: {
			displayName: data.display_name ?? '',
			favouriteAnime: data.favourite_anime ?? '',
			cardPhoto: data.card_photo,
			isOnThankYouWall: data.show_on_thank_you_wall,
			about: data.about ?? '',
			banner: toCardBanner(data.card_banner_path),
			isBannerShown: data.shows_card_banner,
		},
		savedBannerPath: data.card_banner_path,
	};
};
