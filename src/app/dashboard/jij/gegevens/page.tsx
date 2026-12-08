'use client';

// 'use client' makes this page also run in the browser: it loads and saves your own row there, with your session.

import { useCallback, useEffect, useState } from 'react';
import type { ChangeEvent } from 'react';

import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Card from '@/materials/components/Card/Card';
import InlineError from '@/materials/components/InlineError/InlineError';
import { notify } from '@/materials/components/Notification/Notification';
import Hint from '@/materials/dashboard/Hint/Hint';
import Field from '@/materials/forms/Field/Field';
import FieldSet from '@/materials/forms/FieldSet/FieldSet';
import Form from '@/materials/forms/Form/Form';
import RadioGroup from '@/materials/forms/RadioGroup/RadioGroup';
import Switch from '@/materials/forms/Switch/Switch';
import TextArea from '@/materials/forms/TextArea/TextArea';
import TextInput from '@/materials/forms/TextInput/TextInput';

import MeHeader from '../MeHeader';

import BannerField from './BannerField';
import type { CardBanner } from './BannerField';
import DeleteAccount from './DeleteAccount';
import DownloadOwnData from './DownloadOwnData';
import { loadOwnDetails, toCardBanner } from './loadOwnDetails';
import type { CardPhoto, OwnDetails, OwnProfile } from './loadOwnDetails';
import { saveOwnDetails } from './saveOwnDetails';

import './own-details.scss';

// "Jij › Gegevens", at /dashboard/jij/gegevens/: what you can change about yourself (the name on your card, your
// favourite anime, the photo on your card, your name on the Thank you wall on the site, and in the team a few words for
// the back of your card and your own banner at its top, on Het team), downloading everything DAC keeps about you, and
// deleting your account.

// "Opslaan" is in the header, which on a phone makes it the round button at the bottom of the screen; Enter in a field
// saves too. The database decides what may change: a column grant lets a member update only these fields of their own
// members row (RLS), never their rank or Discord ID.

// What the page has: nothing loaded yet, a failure, or the member with the form as it is being filled in.
type PageState =
	| { status: 'loading' }
	| { status: 'failed' }
	| ({ status: 'ready' } & OwnDetails);

const OwnDetailsPage = () => {
	const [state, setState] = useState<PageState>({ status: 'loading' });
	const [isSaving, setIsSaving] = useState(false);

	const load = useCallback(() => {
		loadOwnDetails()
			.then((details) => setState({
				status: 'ready',
				...details,
			}))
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
		return (
			<div className="own-details">
				<MeHeader />
			</div>
		);
	}

	if (state.status === 'failed') {
		return (
			<div className="own-details">
				<MeHeader />
				<InlineError
					text="Je gegevens zijn niet geladen."
					onRetry={handleRetry}
				/>
			</div>
		);
	}

	const { identity, profile, savedBannerPath } = state;

	const updateProfile = (change: Partial<OwnProfile>) => {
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

	return (
		<div className="own-details">
			<MeHeader
				actions={[
					{
						value: 'Opslaan',
						icon: 'check',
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
					className="own-details-data"
				>
					<Card title="Je gegevens">
						<DownloadOwnData userId={identity.userId} />
						<DeleteAccount memberId={identity.memberId} />
					</Card>
				</Column>
			</Columns>
		</div>
	);
};

export default OwnDetailsPage;
