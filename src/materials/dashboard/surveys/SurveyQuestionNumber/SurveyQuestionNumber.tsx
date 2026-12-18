// SurveyQuestionNumber is the number of a question in a survey, in the colour of its kind: butter for a score, sage for
// an open question and lilac for the other kinds, so the kinds stand apart at a glance.

import { getSurveyKindTone } from '@/lib/surveys/getSurveyKindTone';
import type { SurveyQuestionKind } from '@/lib/surveys/surveyPages';
import IconMark from '@/materials/basics/IconMark/IconMark';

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
		tone={getSurveyKindTone(kind)}
		shape="square"
	/>
);

export default SurveyQuestionNumber;
