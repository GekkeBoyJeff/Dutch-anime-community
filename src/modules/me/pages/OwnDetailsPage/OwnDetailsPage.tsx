'use client';

// OwnDetailsPage is "Jij › Gegevens", at /dashboard/jij/gegevens/: what you can change about yourself (the name on your
// card, your favourite anime, the photo on your card, whether the site shows you at the events you go to, and in the
// team a few words for the back of your card on Het team), downloading everything DAC keeps about you, and deleting
// your account. "Opslaan" is in the header once your details have loaded, which below the desktop width makes it the
// button in the tab bar; Enter in a field saves too. The database decides what may change: a column grant lets a member
// update only these fields of their own members row (RLS), never their rank or Discord ID.

import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import type { ChangeEvent } from 'react';

import { useDashboard } from '@/hooks/useDashboard';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Card from '@/materials/components/Card/Card';
import DashboardPage from '@/materials/dashboard/DashboardPage/DashboardPage';
import Hint from '@/materials/dashboard/Hint/Hint';
import Field from '@/materials/forms/Field/Field';
import FieldSet from '@/materials/forms/FieldSet/FieldSet';
import Form from '@/materials/forms/Form/Form';
import RadioGroup from '@/materials/forms/RadioGroup/RadioGroup';
import Switch from '@/materials/forms/Switch/Switch';
import TextArea from '@/materials/forms/TextArea/TextArea';
import TextInput from '@/materials/forms/TextInput/TextInput';
import DeleteAccount from '@/modules/me/components/DeleteAccount/DeleteAccount';
import DownloadOwnData from '@/modules/me/components/DownloadOwnData/DownloadOwnData';
import type { OwnDetails, OwnProfile } from '@/modules/me/data/ownDetails';
import { ownDetailsQuery, useSaveOwnDetails } from '@/modules/me/data/ownDetails';
import { CARD_PHOTO_LABELS } from '@/modules/me/lib/cardPhotoLabels';
import { getMeHeader } from '@/modules/me/lib/getMeHeader';
import type { Enums } from '@/types/database.types';

type OwnDetailsFormProps = {
	// What the form shows: what the member typed, over the details as they loaded.
	profile: OwnProfile;
	// The member's name from Discord, in the empty "Weergavenaam".
	name: string;
	// Shows "Over jou", for someone in the team.
	isInTeam: boolean;
	// Takes a change to the form.
	onChange: (change: Partial<OwnProfile>) => void;
	// Saves the form (Enter in a field).
	onSubmit: () => void;
};

// The form of "Jij › Gegevens": the name on your card, your favourite anime, a few words for someone in the team, the
// photo on your card, and whether the site shows that you go to an event.
const OwnDetailsForm = ({
	profile,
	name,
	isInTeam,
	onChange,
	onSubmit,
}: OwnDetailsFormProps) => {
	const handleDisplayNameChange = (event: ChangeEvent<HTMLInputElement>) => onChange({ displayName: event.target.value });
	const handleFavouriteAnimeChange = (event: ChangeEvent<HTMLInputElement>) => onChange({ favouriteAnime: event.target.value });
	const handleCardPhotoChange = (value: string) => onChange({ cardPhoto: value as Enums<'card_photo'> });
	const handleWhoGoesChange = (checked: boolean) => onChange({ isShownInWhoGoes: checked });
	const handleAboutChange = (event: ChangeEvent<HTMLTextAreaElement>) => onChange({ about: event.target.value });

	return (
		<Form onSubmit={onSubmit}>
			<Field label="Weergavenaam">
				<TextInput
					value={profile.displayName}
					maxLength={50}
					placeholder={name}
					onChange={handleDisplayNameChange}
				/>
			</Field>
			<Field label="Favoriete anime">
				<TextInput
					value={profile.favouriteAnime}
					maxLength={100}
					onChange={handleFavouriteAnimeChange}
				/>
			</Field>
			{isInTeam && (
				<Field
					label="Over jou"
					description="Staat op de achterkant van je kaart op Het team, voor iedereen te lezen."
				>
					<TextArea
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
							label: CARD_PHOTO_LABELS.discord,
							description: 'Past zich aan',
							icon: 'discord',
						},
						{
							value: 'amelia',
							label: CARD_PHOTO_LABELS.amelia,
							description: 'Je foto blijft verborgen',
							icon: 'image',
						},
					]}
					onValueChange={handleCardPhotoChange}
				/>
			</FieldSet>
			<Switch
				label="Laat zien dat je gaat"
				description="Je voornaam en foto op de site, bij events waar je je voor aanmeldt"
				checked={profile.isShownInWhoGoes}
				onCheckedChange={handleWhoGoesChange}
			/>
			<Hint
				icon="discord"
				text="Naam, Discord-naam en rang komen uit Discord."
			/>
		</Form>
	);
};

const OwnDetailsPage = () => {
	const { own } = useDashboard();
	const details = useQuery(ownDetailsQuery(own.id));
	const save = useSaveOwnDetails();
	// What the member typed, over the loaded details: undefined until they change something.
	const [draft, setDraft] = useState<OwnProfile>();
	const loaded = details.data;
	// Only someone in the team has a card on Het team, with a few words of theirs on the back.
	const isInTeam = own.teamGroup !== undefined;

	// Saves the form; once the saved details have loaded, the form shows them. While it saves, Enter saves nothing more.
	const handleSave = (loadedDetails: OwnDetails) => {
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
		<div className="own-details">
			<DashboardPage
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
					const updateProfile = (change: Partial<OwnProfile>) => setDraft({
						...profile,
						...change,
					});

					return (
						<Columns>
							<Column
								span={{
									default: 12,
									desktop: 7,
								}}
							>
								<OwnDetailsForm
									profile={profile}
									name={loadedDetails.name}
									isInTeam={isInTeam}
									onChange={updateProfile}
									onSubmit={() => handleSave(loadedDetails)}
								/>
							</Column>
							<Column
								span={{
									default: 12,
									desktop: 5,
								}}
								className="own-details-data"
							>
								<Card title="Je gegevens">
									<ul>
										<DownloadOwnData
											title="Download wat we van je hebben"
											sub="Een bestand met je kaart, je gegevens en je meldingen"
										/>
										<DeleteAccount
											title="Account verwijderen"
											sub="Alles gaat weg, behalve warns en notities"
										/>
									</ul>
								</Card>
							</Column>
						</Columns>
					);
				}}
			</DashboardPage>
		</div>
	);
};

export default OwnDetailsPage;
