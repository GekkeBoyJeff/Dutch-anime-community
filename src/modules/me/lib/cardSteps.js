// What: the steps of finishing a member card after the first sign-in, and which of them are still to do.
// Why: the page that goes through them and "Maak je kaart af" on Start name the same steps in the same order. Whether a
// step is answered stands in the database (members.answered_card_steps), because "no favourite anime" is an answer too.
// Use: getCardSteps(isInTeam) for all of them; getStepsLeft(isInTeam, ownCard.answeredSteps) for what is still to do;
// findCardPlace(searchParams.get('stap'), isInTeam, ownCard.answeredSteps) for the step to show;
// isCardFinished(ownCard.answeredSteps) for whether they came to the end.

// key: The step as the database keeps it.
// label: Its name: "Favoriete anime".
// place: Where it is, as ?stap= in the address says it.
//   A place of FINISH_CARD_PLACES.
const CARD_STEPS = [
	{
		key: 'name',
		label: 'Naam',
		icon: 'user',
		place: 'naam',
	},
	{
		key: 'photo',
		label: 'Foto',
		icon: 'image',
		place: 'foto',
	},
	{
		key: 'anime',
		label: 'Favoriete anime',
		icon: 'tv',
		place: 'anime',
	},
	{
		key: 'about',
		label: 'Over jou',
		icon: 'edit',
		place: 'over-jou',
	},
	{
		key: 'notifications',
		label: 'Meldingen',
		icon: 'bell',
		place: 'meldingen',
	},
];

// The steps of this member, in order. Only the team writes something about themselves: it stands on the back of their
// card on Het team.
export const getCardSteps = (isInTeam) => CARD_STEPS.filter((step) => isInTeam || step.key !== 'about');

// The steps still to do, in order.
export const getStepsLeft = (isInTeam, answeredSteps) => (
	getCardSteps(isInTeam).filter((step) => !answeredSteps.includes(step.key))
);

// Whether the member came to the end of finishing their card: every way through the steps ends with the one about
// notifications.
export const isCardFinished = (answeredSteps) => answeredSteps.includes('notifications');

// Where "Kaart afmaken" is: the step the address names, or without one where they were: the welcome before the first answer,
// else the first step still to do. Once every step is answered, the card is done.
export const findCardPlace = (placeInAddress, isInTeam, answeredSteps) => {
	const steps = getCardSteps(isInTeam);
	const stepsLeft = getStepsLeft(isInTeam, answeredSteps);
	const step = steps.find((item) => item.place === placeInAddress);

	if (step) {
		return step.place;
	}

	if (placeInAddress === 'welkom' || stepsLeft.length === steps.length) {
		return 'welkom';
	}

	return stepsLeft[0]?.place ?? 'klaar';
};
