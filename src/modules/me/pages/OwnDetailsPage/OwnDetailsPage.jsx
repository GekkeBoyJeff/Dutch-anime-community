'use client';

import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';

import { useDashboard } from '@/hooks/useDashboard';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Card from '@/materials/components/Card/Card';
import DashboardPage from '@/materials/dashboard/DashboardPage/DashboardPage';
import Hint from '@/materials/dashboard/Hint/Hint';
import FieldSet from '@/materials/forms/FieldSet/FieldSet';
import Form from '@/materials/forms/Form/Form';
import Switch from '@/materials/forms/Switch/Switch';
import CardAboutField from '@/modules/me/components/CardAboutField/CardAboutField';
import CardAnimeField from '@/modules/me/components/CardAnimeField/CardAnimeField';
import CardNameField from '@/modules/me/components/CardNameField/CardNameField';
import CardPhotoField from '@/modules/me/components/CardPhotoField/CardPhotoField';
import DownloadOwnData from '@/modules/me/components/DownloadOwnData/DownloadOwnData';
import { ownDetailsQuery, useSaveOwnDetails } from '@/modules/me/data/ownDetails';
import { getMeHeader } from '@/modules/me/lib/getMeHeader';

import DeleteAccount from './DeleteAccount/DeleteAccount';

// The form of "Jij › Gegevens": the name on your card, your favourite anime, a few words for someone in the team, the
// photo on your card, and whether the site shows that you go to an event.
const OwnDetailsForm = ({
	// What the form shows: what the member typed, over the details as they loaded.
	profile,
	// The member's name on Discord, in the empty "Weergavenaam".
	discordName,
	// The member's Discord photo, which they may pick for their card.
	discordPhotoUrl,
	// Shows "Over jou", for someone in the team.
	isInTeam,
	// Takes a change to the form.
	onChange,
	// Saves the form (Enter in a field).
	onSubmit,
}) => {
	return (
		<Form onSubmit={onSubmit}>
			<CardNameField
				label="Weergavenaam"
				value={profile.displayName}
				discordName={discordName}
				onValueChange={(displayName) => onChange({ displayName })}
			/>
			<CardAnimeField
				value={profile.favouriteAnime}
				onValueChange={(favouriteAnime) => onChange({ favouriteAnime })}
			/>
			{isInTeam && (
				<CardAboutField
					value={profile.about}
					description="Staat op de achterkant van je kaart op Het team, voor iedereen te lezen."
					onValueChange={(about) => onChange({ about })}
				/>
			)}
			<FieldSet legend="Foto op je kaart">
				<CardPhotoField
					value={profile.cardPhoto}
					discordPhotoUrl={discordPhotoUrl}
					onValueChange={(cardPhoto) => onChange({ cardPhoto })}
				/>
			</FieldSet>
			<Switch
				label="Laat zien dat je gaat"
				description="Je voornaam en foto op de site, bij events waar je je voor aanmeldt"
				checked={profile.isShownInWhoGoes}
				onCheckedChange={(isShownInWhoGoes) => onChange({ isShownInWhoGoes })}
			/>
			<Hint
				icon="discord"
				text="Naam, Discord-naam en rang komen uit Discord."
			/>
		</Form>
	);
};

/**
 * OwnDetailsPage is "Jij › Gegevens", at /dashboard/jij/gegevens/: what you can change about yourself (the name on your
 * card, your favourite anime, the photo on your card, whether the site shows you at the events you go to, and in the
 * team a few words for the back of your card on Het team), downloading everything DAC keeps about you, and deleting
 * your account. "Opslaan" is in the header once your details have loaded, which below the desktop width makes it the
 * button in the tab bar; Enter in a field saves too. The database decides what may change: a column grant lets a member
 * update only these fields of their own members row (RLS), never their rank or Discord ID.
 */
const OwnDetailsPage = () => {
	const { own } = useDashboard();
	const details = useQuery(ownDetailsQuery(own.id));
	const save = useSaveOwnDetails();
	// What the member typed, over the loaded details: undefined until they change something.
	const [draft, setDraft] = useState();
	const loaded = details.data;
	// Only someone in the team has a card on Het team, with a few words of theirs on the back.
	const isInTeam = own.teamGroup !== undefined;

	// Saves the form; once the saved details have loaded, the form shows them. While it saves, Enter saves nothing more.
	const handleSave = (loadedDetails) => {
		if (save.isPending) {
			return;
		}

		save.mutate({
			memberId: own.id,
			profile: draft ?? loadedDetails.profile,
		}, {
			onSuccess: () => setDraft(undefined),
		});
	};

	return (
		<DashboardPage
			className="own-details"
			{...getMeHeader(own)}
			actions={loaded && [
				{
					value: 'Opslaan',
					icon: 'check',
					isPending: save.isPending,
					onClick: () => handleSave(loaded),
				},
			]}
			query={details}
			failedText="Je gegevens zijn niet geladen."
		>
			{(loadedDetails) => {
				const profile = draft ?? loadedDetails.profile;

				// Every change goes into the draft, over what the form shows now.
				const updateProfile = (change) => setDraft({
					...profile,
					...change,
				});

				return (
					<Columns>
						<Column span={{ desktop: 7 }}>
							<OwnDetailsForm
								profile={profile}
								discordName={loadedDetails.discordName}
								discordPhotoUrl={loadedDetails.discordPhotoUrl}
								isInTeam={isInTeam}
								onChange={updateProfile}
								onSubmit={() => handleSave(loadedDetails)}
							/>
						</Column>
						<Column
							span={{ desktop: 5 }}
							className="own-details-data"
						>
							<Card title="Je gegevens">
								<ul>
									<DownloadOwnData
										title="Download wat we van je hebben"
										sub="Een bestand met je kaart, je gegevens en je meldingen"
									/>
									<DeleteAccount />
								</ul>
							</Card>
						</Column>
					</Columns>
				);
			}}
		</DashboardPage>
	);
};

export default OwnDetailsPage;
