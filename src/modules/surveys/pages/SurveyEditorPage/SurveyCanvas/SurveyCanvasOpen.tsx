import type { KeyboardEvent } from 'react';
import { useEffect, useRef } from 'react';

import SurveyQuestionFields from '@/modules/surveys/components/SurveyQuestionFields/SurveyQuestionFields';
import { buildQuestionMenuItems, changeSurveyQuestion } from '@/modules/surveys/lib/changeSurveyPages';
import type { SurveyPagesChange } from '@/modules/surveys/lib/changeSurveyPages';
import type { StoredSurveyPage, SurveyQuestion } from '@/modules/surveys/lib/surveyPages';

type SurveyCanvasOpenProps = {
	// The question, with its follow-up questions.
	question: SurveyQuestion;
	// Its number in the survey.
	number: number;
	// Every page, for the menu of the question.
	pages: StoredSurveyPage[];
	// Called with every change to the pages.
	onItemsChange: SurveyPagesChange;
	// Called by Escape: closes the question.
	onClose: () => void;
};

/**
 * The open question on its card: its title field gets the focus when it opens, and Escape closes it. Escape in one of
 * its menus or lists closes only that, because those open outside the card.
 */
const SurveyCanvasOpen = ({
	question,
	number,
	pages,
	onItemsChange,
	onClose,
}: SurveyCanvasOpenProps) => {
	const cardRef = useRef<HTMLDivElement>(null);

	// The plane is not scrolled to the field: it stands where it was clicked.
	useEffect(() => {
		cardRef.current?.querySelector('input')?.focus({ preventScroll: true });
	}, []);

	const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
		if (event.key === 'Escape' && event.currentTarget.contains(event.target as Node)) {
			onClose();
		}
	};

	return (
		<div
			ref={cardRef}
			className="survey-canvas-open"
			data-colorset="white"
			onKeyDown={handleKeyDown}
		>
			<SurveyQuestionFields
				question={question}
				number={number}
				menuItems={buildQuestionMenuItems(pages, question.key, onItemsChange)}
				onChange={(change) => onItemsChange((current) => changeSurveyQuestion(current, change.question, change.moved), `${question.key}:${change.field}`)}
			/>
		</div>
	);
};

export default SurveyCanvasOpen;
