'use client';

// 'use client' makes this page also run in the browser: it loads and saves your own row there, with your session.

import { usePathname } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import type { ChangeEvent } from 'react';

import { useDashboard } from '@/hooks/useDashboard';
import { RANK_LABELS } from '@/lib/dashboardModules';
import { getTeamGroup } from '@/lib/getTeamGroup';
import { getImagePaths } from '@/lib/imageWidths.mjs';
import { getSupabase } from '@/lib/supabase';
import { uploadImage } from '@/lib/uploadImage';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import ListItem from '@/materials/basics/ListItem/ListItem';
import Card from '@/materials/components/Card/Card';
import InlineError from '@/materials/components/InlineError/InlineError';
import Modal from '@/materials/components/Modal/Modal';
import { notify } from '@/materials/components/Notification/Notification';
import DashboardHeader from '@/materials/dashboard/DashboardHeader/DashboardHeader';
import Hint from '@/materials/dashboard/Hint/Hint';
import Field from '@/materials/forms/Field/Field';
import FieldSet from '@/materials/forms/FieldSet/FieldSet';
import Form from '@/materials/forms/Form/Form';
import RadioGroup from '@/materials/forms/RadioGroup/RadioGroup';
import Switch from '@/materials/forms/Switch/Switch';
import TextArea from '@/materials/forms/TextArea/TextArea';
import TextInput from '@/materials/forms/TextInput/TextInput';
import type { Database } from '@/types/database.types';

import BannerField from './BannerField';
import type { CardBanner } from './BannerField';
import DeleteAccount from './DeleteAccount';
import './gegevens.scss';

// "Jij › Gegevens", at /dashboard/jij/gegevens/: what you can change about yourself (the name on your card, your
// favourite anime, the photo on your card, your name on the Thank you wall on the site, and in the team a few words for
// the back of your card and your own banner at its top, on Het team), downloading everything DAC keeps about you, and
// deleting your account.

// "Opslaan" is in the header, which on a phone puts it in the bar at the bottom of the screen; Enter in a field saves
// too. The database decides what may change: a column grant lets a member update only these fields of their own
// members row (RLS), never their rank or Discord ID.

type CardPhoto = Database['public']['Enums']['card_photo'];

// The fields a member may change, as the form holds them.
type Profile = {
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

// Who the page is about, for the header: this all comes from Discord.
type Identity = {
	userId: string;
	// Their member id: their folder for banners.
	memberId: number;
	name: string;
	handle: string;
	avatarUrl?: string;
	rankLabel: string;
	// Whether they are in the team: only then they have a card on Het team, with their own banner at the top if they
	// like and a few words of theirs on the back.
	isInTeam: boolean;
};

// What the page has loaded: nothing yet, the member, or a failure.
type LoadState =
	| { status: 'loading' }
	| { status: 'failed' }
	| { status: 'ready'; identity: Identity; profile: Profile; savedBannerPath: string | null };

// The banner of a path in the public bucket card-banners, as the form shows it; none without a path.
const toCardBanner = (path: string | null): CardBanner | undefined => {
	if (!path) {
		return undefined;
	}

	return {
		path,
		previewUrl: getSupabase().storage.from('card-banners').getPublicUrl(path).data.publicUrl,
	};
};

// Puts a banner just picked in storage, in its widths, inside the member's own folder (the only one the upload policy
// allows), and returns the path the row points at: the new one, the one already there, or null without a banner.
const storeBanner = async (banner: CardBanner | undefined, memberId: number): Promise<string | null> => {
	if (banner?.file) {
		return uploadImage('card-banners', banner.file, { folder: `${memberId}/` });
	}

	return banner?.path ?? null;
};

// Loads the signed-in member's own row. The layout only shows this page with a session, so it is there.
const loadOwnDetails = async (): Promise<LoadState> => {
	const supabase = getSupabase();
	const { data: { session } } = await supabase.auth.getSession();

	if (!session) {
		throw new Error('Gegevens needs a session; the dashboard layout sends you to /login/ without one.');
	}

	const { data, error } = await supabase
		.from('members')
		.select('id, discord_name, discord_handle, discord_avatar_url, display_name, favourite_anime, card_photo, show_on_thank_you_wall, rank, about, card_banner_path, shows_card_banner')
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
		status: 'ready',
		identity: {
			userId: session.user.id,
			memberId: data.id,
			name: data.display_name ?? data.discord_name,
			handle: `@${data.discord_handle}`,
			avatarUrl: data.discord_avatar_url ?? undefined,
			rankLabel: RANK_LABELS[data.rank],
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

// Saves the form to the member's own row and returns the path of the banner the row now points at. A banner just picked
// goes up first; the banner it replaced goes afterwards.
const saveOwnDetails = async (identity: Identity, profile: Profile, savedBannerPath: string | null): Promise<string | null> => {
	const bannerPath = await storeBanner(profile.banner, identity.memberId);
	// An empty field is stored as nothing (null): the card then shows the Discord name, and the database refuses an empty
	// text.
	const { error } = await getSupabase()
		.from('members')
		.update({
			display_name: profile.displayName.trim() || null,
			favourite_anime: profile.favouriteAnime.trim() || null,
			card_photo: profile.cardPhoto,
			show_on_thank_you_wall: profile.isOnThankYouWall,
			about: profile.about.trim() || null,
			card_banner_path: bannerPath,
			shows_card_banner: profile.isBannerShown,
		})
		.eq('auth_user_id', identity.userId);

	if (error) {
		throw error;
	}

	// The banner that was replaced or taken away goes, with its widths, once the row no longer points at it. When that
	// fails, its files stay in the member's own folder, where nobody sees them, until the account goes.
	if (savedBannerPath && savedBannerPath !== bannerPath) {
		await getSupabase().storage.from('card-banners').remove(getImagePaths(savedBannerPath));
	}

	return bannerPath;
};

// Everything the member may read about themselves, as one JSON file made in the browser: the profile, internal roles,
// notification choices, notifications and the installs for push. The card token (the secret behind the QR code) is
// left out, so a file that ends up somewhere else cannot be used as the card. Every later module that keeps
// something about a member adds it here.
const downloadOwnData = async (userId: string) => {
	const supabase = getSupabase();
	const member = await supabase
		.from('members')
		.select('id, discord_id, discord_name, discord_handle, discord_avatar_url, rank, in_server, display_name, favourite_anime, card_photo, show_on_thank_you_wall, about, card_banner_path, shows_card_banner, created_at')
		.eq('auth_user_id', userId)
		.single();

	if (member.error) {
		throw member.error;
	}

	const [internalRoles, notificationPreferences, notifications, pushSubscriptions] = await Promise.all([
		// Filtered on the own member: with access to "Beheer" the same select would return everyone's roles.
		supabase.from('member_internal_roles').select('internal_role, granted_at').eq('member_id', member.data.id),
		supabase.from('notification_preferences').select('kind, push'),
		supabase.from('notifications').select('kind, title, body, href, created_at, read_at'),
		supabase.from('push_subscriptions').select('endpoint, created_at'),
	]);

	for (const result of [internalRoles, notificationPreferences, notifications, pushSubscriptions]) {
		if (result.error) {
			throw result.error;
		}
	}

	// RLS returns only the member's own notifications, choices and installs; nobody reads someone else's.
	const file = {
		member: member.data,
		internalRoles: internalRoles.data,
		notificationPreferences: notificationPreferences.data,
		notifications: notifications.data,
		pushSubscriptions: pushSubscriptions.data,
	};
	const url = URL.createObjectURL(new Blob([JSON.stringify(file, null, '\t')], { type: 'application/json' }));
	const link = document.createElement('a');

	link.href = url;
	link.download = 'dac-gegevens.json';
	link.click();
	URL.revokeObjectURL(url);
};

const OwnDetailsPage = () => {
	const pathname = usePathname();
	const { modules, ownModule } = useDashboard();
	const [state, setState] = useState<LoadState>({ status: 'loading' });
	const [isSaving, setIsSaving] = useState(false);
	const [isDownloadOpen, setIsDownloadOpen] = useState(false);

	const load = useCallback(() => {
		loadOwnDetails()
			.then(setState)
			.catch(() => setState({ status: 'failed' }));
	}, []);

	useEffect(() => {
		load();
	}, [load]);

	const handleRetry = () => {
		setState({ status: 'loading' });
		load();
	};

	if (state.status === 'loading') {
		return null;
	}

	if (state.status === 'failed') {
		return (
			<InlineError
				text="Je gegevens zijn niet geladen."
				onRetry={handleRetry}
			/>
		);
	}

	const { identity, profile, savedBannerPath } = state;

	const updateProfile = (change: Partial<Profile>) => {
		setState({
			...state,
			profile: {
				...profile,
				...change,
			},
		});
	};

	const handleDisplayNameChange = (event: ChangeEvent<HTMLInputElement>) => updateProfile({ displayName: event.target.value });
	const handleFavouriteAnimeChange = (event: ChangeEvent<HTMLInputElement>) => updateProfile({ favouriteAnime: event.target.value });
	const handleCardPhotoChange = (value: string) => updateProfile({ cardPhoto: value as CardPhoto });
	const handleThankYouWallChange = (checked: boolean) => updateProfile({ isOnThankYouWall: checked });
	const handleAboutChange = (event: ChangeEvent<HTMLTextAreaElement>) => updateProfile({ about: event.target.value });
	// A banner just picked shows at once (picking one is choosing to show it); without one there is nothing to show.
	const handleBannerChange = (banner?: CardBanner) => updateProfile({
		banner,
		isBannerShown: banner !== undefined,
	});
	const handleBannerShownChange = (checked: boolean) => updateProfile({ isBannerShown: checked });

	const handleSave = async () => {
		setIsSaving(true);

		try {
			const bannerPath = await saveOwnDetails(identity, profile, savedBannerPath);
			// The form now holds the saved banner, so saving again uploads nothing. Through the current state, because the
			// member may have typed on while this saved.
			setState((current) => (current.status === 'ready'
				? {
					...current,
					profile: {
						...current.profile,
						banner: toCardBanner(bannerPath),
					},
					savedBannerPath: bannerPath,
				}
				: current));
			notify({ title: 'Je gegevens zijn opgeslagen.' });
		} catch {
			notify({
				type: 'error',
				title: 'Je gegevens zijn niet opgeslagen. Probeer het nog eens.',
			});
		}

		setIsSaving(false);
	};

	const handleOpenDownload = () => setIsDownloadOpen(true);

	const handleDownload = async () => {
		try {
			await downloadOwnData(identity.userId);
			setIsDownloadOpen(false);
		} catch {
			notify({
				type: 'error',
				title: 'Het bestand is niet gemaakt. Probeer het nog eens.',
			});
		}
	};

	return (
		<div className="gegevens">
			<DashboardHeader
				modules={modules}
				ownModule={ownModule}
				currentPath={pathname}
				title={identity.name}
				avatar={{ src: identity.avatarUrl }}
				facts={[
					{ text: identity.handle },
					{ text: identity.rankLabel },
				]}
				isOwn
				actions={[
					{
						value: 'Opslaan',
						disabled: isSaving,
						onClick: handleSave,
					},
				]}
			/>
			<Columns>
				<Column
					span={{
						default: 12,
						desktop: 7,
					}}
				>
					<Form onSubmit={handleSave}>
						<Field label="Weergavenaam">
							<TextInput
								size="small"
								value={profile.displayName}
								maxLength={50}
								placeholder={identity.name}
								onChange={handleDisplayNameChange}
							/>
						</Field>
						<Field label="Favoriete anime">
							<TextInput
								size="small"
								value={profile.favouriteAnime}
								maxLength={100}
								onChange={handleFavouriteAnimeChange}
							/>
						</Field>
						{identity.isInTeam && (
							<Field
								label="Over jou"
								description="Staat op de achterkant van je kaart op Het team, voor iedereen te lezen."
							>
								<TextArea
									size="small"
									value={profile.about}
									maxLength={200}
									rows={3}
									onChange={handleAboutChange}
								/>
							</Field>
						)}
						<FieldSet legend="Foto op je kaart">
							<RadioGroup
								variant="card"
								columns={2}
								value={profile.cardPhoto}
								ariaLabel="Foto op je kaart"
								items={[
									{
										value: 'discord',
										label: 'Discord-foto',
										description: 'Past zich aan',
										icon: 'discord',
									},
									{
										value: 'amelia',
										label: 'Amelia',
										description: 'Je foto blijft verborgen',
										icon: 'image',
									},
								]}
								onValueChange={handleCardPhotoChange}
							/>
						</FieldSet>
						{identity.isInTeam && (
							<BannerField
								banner={profile.banner}
								isShown={profile.isBannerShown}
								onBannerChange={handleBannerChange}
								onShownChange={handleBannerShownChange}
							/>
						)}
						<Switch
							label="Je naam op de Thank you-muur"
							description="Op de site, bij iedereen die DAC steunt"
							checked={profile.isOnThankYouWall}
							onCheckedChange={handleThankYouWallChange}
						/>
						<Hint
							icon="discord"
							text="Naam, Discord-naam en rang komen uit Discord."
						/>
					</Form>
				</Column>
				<Column
					span={{
						default: 12,
						desktop: 5,
					}}
					className="your-data"
				>
					<Card title="Je gegevens">
						<ListItem
							title="Download wat we van je hebben"
							sub="Een bestand met je kaart, je gegevens en je meldingen"
							icon="download"
							trailingIcon="arrow-right"
							onClick={handleOpenDownload}
						/>
						<DeleteAccount memberId={identity.memberId} />
					</Card>
				</Column>
			</Columns>
			<Modal
				open={isDownloadOpen}
				title="Je gegevens downloaden"
				text="Je krijgt een bestand met je kaart, je gegevens en je meldingen. Het staat meteen in je downloads."
				confirmLabel="Downloaden"
				confirmIcon="download"
				onConfirm={handleDownload}
				onOpenChange={setIsDownloadOpen}
			/>
		</div>
	);
};

export default OwnDetailsPage;
