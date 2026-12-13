'use client';

// OwnDetailsPage is "Jij › Gegevens", at /dashboard/jij/gegevens/: what you can change about yourself (the name on your
// card, your favourite anime, the photo on your card, whether the site shows you at the events you go to, your name on
// the Thank you wall once you gave, and in the team a few words for the back of your card and your own banner at its
// top, on Het team), downloading everything DAC keeps about you, and deleting your account. "Opslaan" is in the header
// once your details have loaded, which below the desktop width makes it the button in the tab bar; Enter in a field
// saves too. The database decides what may change: a column grant lets a member update only these fields of their own
// members row (RLS), never their rank or Discord ID, and a trigger refuses their name on the Thank you wall when they
// never gave.

import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import type { ChangeEvent } from 'react';

import { downloadOwnData, useDeleteAccount } from '@/data/me/account';
import { ownDetailsQuery, useSaveOwnDetails } from '@/data/me/ownDetails';
import type { OwnDetails, OwnProfile } from '@/data/me/ownDetails';
import type { PickedImage } from '@/data/uploadImage';
import { useDashboard } from '@/hooks/useDashboard';
import { getMeHeader } from '@/lib/me/getMeHeader';
import { notify } from '@/lib/notify';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Card from '@/materials/components/Card/Card';
import DashboardPage from '@/materials/dashboard/DashboardPage/DashboardPage';
import Hint from '@/materials/dashboard/Hint/Hint';
import BannerField from '@/materials/dashboard/me/BannerField/BannerField';
import DeleteAccount from '@/materials/dashboard/me/DeleteAccount/DeleteAccount';
import DownloadOwnData from '@/materials/dashboard/me/DownloadOwnData/DownloadOwnData';
import Field from '@/materials/forms/Field/Field';
import FieldSet from '@/materials/forms/FieldSet/FieldSet';
import Form from '@/materials/forms/Form/Form';
import RadioGroup from '@/materials/forms/RadioGroup/RadioGroup';
import Switch from '@/materials/forms/Switch/Switch';
import TextArea from '@/materials/forms/TextArea/TextArea';
import TextInput from '@/materials/forms/TextInput/TextInput';
import type { Enums } from '@/types/database.types';

type OwnDetailsFormProps = {
	// What the form shows: what the member typed, over the details as they loaded.
	profile: OwnProfile;
	// The member's name from Discord, in the empty "Weergavenaam".
	name: string;
	// Shows "Over jou" and the banner, for someone in the team.
	isInTeam: boolean;
	// Lets the member switch their name on for the Thank you wall: only who gave on Ko-fi.
	canBeOnThankYouWall: boolean;
	// Takes a change to the form.
	onChange: (change: Partial<OwnProfile>) => void;
	// Saves the form (Enter in a field).
	onSubmit: () => void;
};

// The form of "Jij › Gegevens": the name on your card, your favourite anime, a few words and your banner for someone in
// the team, the photo on your card, whether the site shows that you go to an event, and your name on the Thank you
// wall.
const OwnDetailsForm = ({
	profile,
	name,
	isInTeam,
	canBeOnThankYouWall,
	onChange,
	onSubmit,
}: OwnDetailsFormProps) => {
	const handleDisplayNameChange = (event: ChangeEvent<HTMLInputElement>) => onChange({ displayName: event.target.value });
	const handleFavouriteAnimeChange = (event: ChangeEvent<HTMLInputElement>) => onChange({ favouriteAnime: event.target.value });
	const handleCardPhotoChange = (value: string) => onChange({ cardPhoto: value as Enums<'card_photo'> });
	const handleWhoGoesChange = (checked: boolean) => onChange({ isShownInWhoGoes: checked });
	const handleThankYouWallChange = (checked: boolean) => onChange({ isOnThankYouWall: checked });
	const handleAboutChange = (event: ChangeEvent<HTMLTextAreaElement>) => onChange({ about: event.target.value });
	// A banner just picked shows at once (picking one is choosing to show it); without one there is nothing to show.
	const handleBannerChange = (banner?: PickedImage) => onChange({
		banner,
		isBannerShown: banner !== undefined,
	});
	const handleBannerShownChange = (checked: boolean) => onChange({ isBannerShown: checked });
	// Only who gave on Ko-fi may switch their name on for the Thank you wall (the database refuses it otherwise), but a
	// name that is on can always be switched off, also when its Ko-fi name was linked to someone else. The switch stays
	// here until it moves to the supporter page under Jij.
	const isThankYouWallDisabled = !canBeOnThankYouWall && !profile.isOnThankYouWall;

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
			{isInTeam && (
				<BannerField
					banner={profile.banner}
					isShown={profile.isBannerShown}
					onBannerChange={handleBannerChange}
					onShownChange={handleBannerShownChange}
				/>
			)}
			<Switch
				label="Laat zien dat je gaat"
				description="Je voornaam en foto op de site, bij events waar je je voor aanmeldt"
				checked={profile.isShownInWhoGoes}
				onCheckedChange={handleWhoGoesChange}
			/>
			<Switch
				label="Je naam op de Thank you-muur"
				description={isThankYouWallDisabled ? 'Kan als je DAC steunt via Ko-fi' : 'Op de site, bij iedereen die DAC steunt'}
				checked={profile.isOnThankYouWall}
				disabled={isThankYouWallDisabled}
				onCheckedChange={handleThankYouWallChange}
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
	const router = useRouter();
	const deleteAccount = useDeleteAccount();
	// What the member typed, over the loaded details: undefined until they change something.
	const [draft, setDraft] = useState<OwnProfile>();
	const [isDownloadOpen, setIsDownloadOpen] = useState(false);
	const loaded = details.data;
	// Once the account is gone the button keeps its spinner, while the browser moves on to /account-verwijderd/.
	const isDeleting = deleteAccount.isPending || deleteAccount.isSuccess;
	// Only someone in the team has a card on Het team, with a few words of theirs on the back and, if they like, their
	// own banner at the top.
	const isInTeam = own.teamGroup !== undefined;

	// Saves the form; once the saved details have loaded, the form shows them. While it saves, Enter saves nothing more.
	const handleSave = (loadedDetails: OwnDetails) => {
		if (save.isPending) {
			return;
		}

		save.mutate({
			memberId: own.id,
			profile: draft ?? loadedDetails.profile,
			savedBannerPath: loadedDetails.savedBannerPath,
		}, {
			onSuccess: () => setDraft(undefined),
		});
	};

	const handleDownload = async () => {
		try {
			await downloadOwnData(own.id);
			setIsDownloadOpen(false);
		} catch {
			notify({
				type: 'error',
				title: 'Het bestand is niet gemaakt. Probeer het nog eens.',
			});
		}
	};

	const handleDeleteAccount = () => deleteAccount.mutate(own.id, {
		onSuccess: () => router.replace('/account-verwijderd/'),
	});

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
									canBeOnThankYouWall={loadedDetails.canBeOnThankYouWall}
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
									<DownloadOwnData
										open={isDownloadOpen}
										onOpenChange={setIsDownloadOpen}
										onConfirm={handleDownload}
									/>
									<DeleteAccount
										isDeleting={isDeleting}
										onConfirm={handleDeleteAccount}
									/>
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
