// FinishCardSteps is the step of "Kaart afmaken" on screen, once the card has loaded: its question with its field beside
// the card, the welcome before the first one, or the end. Every one is the same FinishCardFrame, so the card stays where
// it is and changes.

import { PHONE_QUERY } from '@/design-system/breakpoints.mjs';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { DASHBOARD_URL } from '@/lib/dashboardModules';
import { buildFinishCardUrl } from '@/lib/urls/buildOwnUrls';
import Alert from '@/materials/basics/Alert/Alert';
import type { ButtonProps } from '@/materials/basics/Button/Button';
import Chip from '@/materials/components/Chip/Chip';
import CardAboutField from '@/modules/me/components/CardAboutField/CardAboutField';
import CardAnimeField from '@/modules/me/components/CardAnimeField/CardAnimeField';
import CardNameField from '@/modules/me/components/CardNameField/CardNameField';
import CardPhotoField from '@/modules/me/components/CardPhotoField/CardPhotoField';
import type { OwnCard } from '@/modules/me/data/ownCard';
import type { OwnDetails } from '@/modules/me/data/ownDetails';
import { useAnswerCardStep } from '@/modules/me/data/ownDetails';
import type { PushDevice } from '@/modules/me/data/push';
import { useFinishCard } from '@/modules/me/hooks/useFinishCard';

import FinishCardFrame from './FinishCardFrame';
import NotificationsStep from './NotificationsStep';

// "Het team" on the site, where the card of someone in the team stands.
const TEAM_URL = '/team/';

type FinishCardStepsProps = {
	ownCard: OwnCard;
	details: OwnDetails;
	// Whether this phone or browser gets notifications.
	device: PushDevice;
};

const FinishCardSteps = ({
	ownCard,
	details,
	device,
}: FinishCardStepsProps) => {
	const isPhone = useMediaQuery(PHONE_QUERY);
	const answer = useAnswerCardStep();
	const { isInTeam, steps, stepIndex, place, isOpenedHere, profile, name, card, changeProfile, saveStep } = useFinishCard({
		ownCard,
		details,
		answer,
	});
	const step = steps[stepIndex];

	if (place === 'welkom') {
		return (
			<FinishCardFrame
				card={card}
				caption="Zo ziet je kaart eruit"
				title={`Welkom bij DAC, ${name.split(' ')[0]}`}
				text={isInTeam
					? 'Je staat in het team. Maak je kaart af in vijf stappen, ongeveer twee minuten.'
					: 'Je kaart staat klaar. Maak hem af in vier stappen, ongeveer een minuut.'}
				canLeave
				actions={[
					{
						value: 'Beginnen',
						url: buildFinishCardUrl('naam'),
					},
				]}
			>
				<div className="finish-card-steps">
					{steps.map((item) => (
						<Chip
							key={item.key}
							icon={item.icon}
							value={item.label}
						/>
					))}
				</div>
			</FinishCardFrame>
		);
	}

	if (!step) {
		const hasNotifications = device === 'registered';
		const teamButtons: ButtonProps[] = isInTeam
			? [{
				variant: 'outline',
				value: 'Bekijk Het team',
				url: TEAM_URL,
			}]
			: [];

		return (
			<FinishCardFrame
				card={card}
				caption="Je kaart"
				title="Je kaart is af"
				text={isInTeam
					? 'Je staat nu op Het team, met je intro achter op je kaart.'
					: 'Laat hem scannen bij de DAC-stand op een con. Elke scan telt.'}
				canLeave={false}
				actions={[
					{
						value: 'Naar Start',
						url: DASHBOARD_URL,
					},
					...teamButtons,
				]}
			>
				<Alert
					tone={hasNotifications ? 'good' : 'neutral'}
					icon={hasNotifications ? 'bell' : 'bell-off'}
					text={hasNotifications
						? `Meldingen staan aan ${isPhone ? 'op deze telefoon' : 'in deze browser'}`
						: 'Meldingen staan uit · aanzetten kan onder Jij › Meldingen'}
				/>
			</FinishCardFrame>
		);
	}

	const previousPlace = steps[stepIndex - 1]?.place ?? 'welkom';
	// What every step has alike.
	const frame = {
		card,
		caption: step.key === 'about' ? 'De achterkant, op Het team' : 'Je kaart verandert mee',
		position: {
			number: stepIndex + 1,
			count: steps.length,
		},
		backUrl: buildFinishCardUrl(previousPlace),
		canLeave: true,
	};

	if (step.key === 'notifications') {
		return (
			<NotificationsStep
				frame={frame}
				device={device}
				isInTeam={isInTeam}
				isOpenedHere={isOpenedHere}
				isSaving={answer.isPending}
				onAnswer={() => saveStep()}
			/>
		);
	}

	// Each other step is one field: what it shows, whether it is filled in, and what it saves. "Geen favoriet" saves the
	// anime empty, so what is being saved tells which of the two buttons waits.
	const isSavingNothing = answer.isPending && answer.variables.profile.favouriteAnime === '';
	const buildNextButton = (isFilledIn: boolean): ButtonProps => ({
		value: 'Verder',
		type: 'submit',
		disabled: !isFilledIn,
		isPending: answer.isPending && !isSavingNothing,
	});

	if (step.key === 'name') {
		// The name from Discord is not saved as a choice, so the card follows it when it changes there.
		const ownName = name === details.discordName ? '' : name;

		return (
			<FinishCardFrame
				{...frame}
				title="Hoe heet je op je kaart?"
				actions={[buildNextButton(name !== '')]}
				onSubmit={() => saveStep({ displayName: ownName })}
			>
				<CardNameField
					label="Naam"
					value={profile.displayName}
					discordName={details.discordName}
					description={`Je Discord-naam ${ownCard.card.handle} staat er altijd onder.`}
					error={name === '' ? 'Je kaart heeft een naam nodig.' : undefined}
					onValueChange={(displayName) => changeProfile({ displayName })}
				/>
			</FinishCardFrame>
		);
	}

	if (step.key === 'photo') {
		return (
			<FinishCardFrame
				{...frame}
				title="Welke foto komt op je kaart?"
				actions={[buildNextButton(true)]}
				onSubmit={() => saveStep({ cardPhoto: profile.cardPhoto })}
			>
				<CardPhotoField
					value={profile.cardPhoto}
					discordPhotoUrl={details.discordPhotoUrl}
					onValueChange={(cardPhoto) => changeProfile({ cardPhoto })}
				/>
			</FinishCardFrame>
		);
	}

	if (step.key === 'anime') {
		return (
			<FinishCardFrame
				{...frame}
				title="Wat is je favoriete anime?"
				actions={[
					buildNextButton(profile.favouriteAnime.trim() !== ''),
					{
						variant: 'text-underline',
						value: 'Ik heb geen favoriet',
						isPending: isSavingNothing,
						onClick: () => {
							changeProfile({ favouriteAnime: '' });
							saveStep({ favouriteAnime: '' });
						},
					},
				]}
				onSubmit={() => saveStep({ favouriteAnime: profile.favouriteAnime })}
			>
				<CardAnimeField
					value={profile.favouriteAnime}
					onValueChange={(favouriteAnime) => changeProfile({ favouriteAnime })}
				/>
			</FinishCardFrame>
		);
	}

	return (
		<FinishCardFrame
			{...frame}
			title="Stel je voor"
			text={isPhone
				? 'Dit staat achter op je kaart op Het team.'
				: 'Dit staat achter op je kaart op Het team. Leden lezen het als ze willen weten wie er op de stand staat.'}
			actions={[buildNextButton(profile.about.trim() !== '')]}
			onSubmit={() => saveStep({ about: profile.about })}
		>
			<CardAboutField
				value={profile.about}
				onValueChange={(about) => changeProfile({ about })}
			/>
		</FinishCardFrame>
	);
};

export default FinishCardSteps;
