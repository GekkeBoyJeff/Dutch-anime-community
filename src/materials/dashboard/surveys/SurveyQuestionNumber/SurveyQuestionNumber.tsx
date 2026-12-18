// SurveyQuestionNumber is the number of a question in a survey, in the colour of its kind: butter for a score, sage for
// an open question and lilac for the other kinds, so the kinds stand apart at a glance.

import type { SurveyQuestionKind } from '@/lib/surveys/surveyPages';
import IconMark from '@/materials/basics/IconMark/IconMark';
import type { IconMarkTone } from '@/materials/basics/IconMark/IconMark';

// The colours of the kinds that stand apart; every other kind is lilac.
const KIND_TONES: Partial<Record<SurveyQuestionKind, IconMarkTone>> = {
	rating: 'yellow',
	open: 'green',
};

export type SurveyQuestionNumberProps = {
	// The question's number in the survey, from 1.
	value: number;
	// The kind of question, which picks the colour.
	kind: SurveyQuestionKind;
};

const SurveyQuestionNumber = ({
	value,
	kind,
}: SurveyQuestionNumberProps) => (
	<IconMark
		value={value}
		size="xs"
		tone={KIND_TONES[kind] ?? 'purple'}
		shape="square"
	/>
);

export default SurveyQuestionNumber;
