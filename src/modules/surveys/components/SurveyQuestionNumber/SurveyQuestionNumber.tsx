import IconMark from '@/materials/basics/IconMark/IconMark';
import { getSurveyKindTone } from '@/modules/surveys/lib/getSurveyKindTone';
import type { SurveyQuestionKind } from '@/modules/surveys/lib/surveyPages';

export type SurveyQuestionNumberProps = {
	// The question's number in the survey, from 1.
	value: number;
	// The kind of question, which picks the colour.
	kind: SurveyQuestionKind;
};

/**
 * SurveyQuestionNumber is the number of a question in a survey, in the colour of its kind: butter for a score, sage for
 * an open question and lilac for the other kinds, so the kinds stand apart at a glance.
 */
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
