// What: what "Kaart afmaken" knows and does, whatever step is on screen: which step that is, what was filled in so far
// over what is saved, the card as it looks with it, and saving a step, which then goes on to the next one.
// Why: every step changes the same card and is saved the same way; how each one looks stands in FinishCardSteps.
// Use: const answer = useAnswerCardStep();
// const { place, profile, card, changeProfile, saveStep } = useFinishCard({ ownCard, details, answer });

import { useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';

import { useDashboard } from '@/hooks/useDashboard';
import { buildFinishCardUrl } from '@/lib/urls/buildOwnUrls';
import type { OwnCard } from '@/modules/me/data/ownCard';
import type { OwnDetails, OwnProfile, useAnswerCardStep } from '@/modules/me/data/ownDetails';
import { getCardPhotoUrl } from '@/modules/me/lib/cardPhotos';
import { findCardPlace, getCardSteps } from '@/modules/me/lib/cardSteps';
import type { MemberCardProps } from '@/modules/members/components/MemberCard/MemberCard';

type FinishCardSource = {
	ownCard: OwnCard;
	details: OwnDetails;
	// The save of a step.
	answer: ReturnType<typeof useAnswerCardStep>;
};

export const useFinishCard = ({ ownCard, details, answer }: FinishCardSource) => {
	const { own } = useDashboard();
	const router = useRouter();
	const placeInAddress = useSearchParams().get('stap');
	// What was filled in here, over the saved details: it stays while someone goes back and forth.
	const [draft, setDraft] = useState<Partial<OwnProfile>>({});

	const isInTeam = own.teamGroup !== undefined;
	const steps = getCardSteps(isInTeam);
	const place = findCardPlace(placeInAddress, isInTeam, ownCard.answeredSteps);
	const stepIndex = steps.findIndex((item) => item.place === place);
	const step = steps[stepIndex];
	const profile: OwnProfile = {
		...details.profile,
		// The name on Discord stands in the field from the start, so someone changes only what they want.
		displayName: details.profile.displayName || details.discordName,
		...draft,
	};
	const name = profile.displayName.trim();
	const card: MemberCardProps = {
		...ownCard.card,
		name: name || ownCard.discordHandle,
		favoriteAnime: profile.favouriteAnime,
		photoUrl: getCardPhotoUrl(profile.cardPhoto, details.discordPhotoUrl),
		about: profile.about,
		// Without its code the back shows what someone writes about themselves, as on Het team.
		cardToken: undefined,
		side: place === 'over-jou' ? 'back' : 'front',
		isInteractive: true,
		canTurn: false,
	};

	const changeProfile = (change: Partial<OwnProfile>) => setDraft({
		...draft,
		...change,
	});

	// Saves this step with what it changed, and goes on to the first one still to do, or to the end.
	const saveStep = (change: Partial<OwnProfile> = {}) => {
		if (!step || answer.isPending) {
			return;
		}

		const answeredSteps = [...new Set([...ownCard.answeredSteps, step.key])];

		answer.mutate({
			memberId: own.id,
			profile: change,
			answeredSteps,
		}, {
			onSuccess: () => router.push(buildFinishCardUrl(findCardPlace(null, isInTeam, answeredSteps))),
		});
	};

	return {
		isInTeam,
		steps,
		// Where the step on screen stands in them; -1 at the welcome and at the end.
		stepIndex,
		place,
		// Whether the page was opened without a step in its address, at the first one still to do.
		isOpenedHere: placeInAddress === null,
		profile,
		name,
		card,
		changeProfile,
		saveStep,
	};
};
