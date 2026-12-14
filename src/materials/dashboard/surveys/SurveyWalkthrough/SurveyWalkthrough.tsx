// SurveyWalkthrough is "Doorlopen": a survey draft filled in the way a member gets it, over its editor, without keeping
// the answers. A bar says so and starts again or stops, the steps show the page the member is on and the pages their
// answers so far skip, and the fill-in itself (SurveyForm) stands in a phone; on a phone it fills the screen.

import { useRef, useState } from 'react';

import type { SurveyFillData } from '@/data/surveys/surveyFill';
import { useDashboard } from '@/hooks/useDashboard';
import { useOverlay } from '@/hooks/useOverlay';
import { findShownSurveyPageKeys } from '@/lib/surveys/findShownSurveyPages';
import type { StoredSurveyPage, SurveyAnswers } from '@/lib/surveys/surveyPages';
import Button from '@/materials/basics/Button/Button';
import Media from '@/materials/basics/Media/Media';
import EmptyState from '@/materials/components/EmptyState/EmptyState';
import Steps from '@/materials/components/Steps/Steps';
import SurveyForm from '@/materials/site/SurveyForm/SurveyForm';
import type { SurveyFormProgress } from '@/materials/site/SurveyForm/SurveyForm';
import type { Tables } from '@/types/database.types';

export type SurveyWalkthroughProps = {
	// The draft: its title and the ways it can be filled in.
	survey: Tables<'surveys'>;
	// Its pages as they stand in the editor.
	pages: StoredSurveyPage[];
	// Called by "Stoppen" and by Escape.
	onClose: () => void;
};

// Where the member is: in the survey (SurveyForm), or past "Versturen", which keeps nothing.
type SurveyWalkthroughProgress =
	| SurveyFormProgress
	| { name: 'sent' };

// The step the member is on: the place of their page among all the pages, or "Bedankt" after the last page once sent;
// none while they choose how to fill it in.
const getCurrentStep = (pages: StoredSurveyPage[], shownPageKeys: string[], progress: SurveyWalkthroughProgress): number | undefined => {
	if (progress.name === 'sent') {
		return pages.length;
	}

	if (progress.name === 'choose') {
		return undefined;
	}

	return pages.findIndex((page) => page.key === shownPageKeys[progress.place]);
};

// It is only drawn while it is open, so it covers the editor for as long as it is there: the editor behind it stands
// still and Escape closes it (useOverlay). "Versturen" keeps nothing: it only moves on to the end, which says so.
const SurveyWalkthrough = ({
	survey,
	pages,
	onClose,
}: SurveyWalkthroughProps) => {
	const { own } = useDashboard();
	const [progress, setProgress] = useState<SurveyWalkthroughProgress>({ name: 'choose' });
	const [answers, setAnswers] = useState<SurveyAnswers>({});
	// How often "Opnieuw" was pressed: the fill-in starts over with each, the way to fill it in and the shuffled order
	// included.
	const [round, setRound] = useState(0);
	const phone = useRef<HTMLDivElement>(null);

	useOverlay(true, onClose);

	// The draft as the survey page would load it, for the editor as the signed-in member, who has not answered it.
	const fill: SurveyFillData = {
		survey,
		pages,
		member: {
			id: own.id,
			discordHandle: null,
			name: own.name,
		},
		hasAnswered: false,
		ownAnswers: {},
	};
	// The pages that show with the answers so far: an answer can skip a later page or bring it back.
	const shownPageKeys = findShownSurveyPageKeys(pages, answers);
	const pageSteps = pages.map((page, index) => ({
		value: `Pagina ${index + 1}`,
		isSkipped: !shownPageKeys.includes(page.key),
	}));

	// A new step starts at the top of the phone, also after scrolling down through a long page.
	const handleProgressChange = (nextProgress: SurveyWalkthroughProgress) => {
		phone.current?.scrollTo({ top: 0 });
		setProgress(nextProgress);
	};

	const handleRestart = () => {
		handleProgressChange({ name: 'choose' });
		setAnswers({});
		setRound(round + 1);
	};

	return (
		<div
			className="survey-walkthrough"
			role="dialog"
			aria-modal="true"
			aria-label={`${survey.title} doorlopen`}
			data-colorset="dark"
		>
			<div
				className="survey-walkthrough-bar"
				data-colorset="white"
			>
				<p className="body is-small survey-walkthrough-note">Zo loopt een lid hem door. Antwoorden worden niet bewaard.</p>
				<Button
					variant="outline"
					icon="rotate"
					value="Opnieuw"
					onClick={handleRestart}
				/>
				<Button
					value="Stoppen"
					onClick={onClose}
				/>
			</div>

			<Steps
				ariaLabel="Pagina's van de enquête"
				items={[...pageSteps, { value: 'Bedankt' }]}
				current={getCurrentStep(pages, shownPageKeys, progress)}
			/>

			<div
				ref={phone}
				className="survey-walkthrough-phone"
				data-colorset="white"
			>
				<div className="survey-walkthrough-brand">
					<Media
						variant="plain"
						src="/media/dac-logo.svg"
						alt=""
						size={24}
						ratio="1by1"
					/>
					<span className="survey-walkthrough-name">Dutch Anime Community</span>
				</div>
				{progress.name === 'sent' && (
					<EmptyState
						size="page"
						amelia="peeking"
						title="Bedankt!"
						text="Zo eindigt de enquête voor een lid. Er is niets bewaard."
					/>
				)}
				{progress.name !== 'sent' && (
					<SurveyForm
						key={round}
						fill={fill}
						progress={progress}
						onProgressChange={handleProgressChange}
						answers={answers}
						onAnswersChange={setAnswers}
						onSend={() => handleProgressChange({ name: 'sent' })}
					/>
				)}
			</div>
		</div>
	);
};

export default SurveyWalkthrough;
