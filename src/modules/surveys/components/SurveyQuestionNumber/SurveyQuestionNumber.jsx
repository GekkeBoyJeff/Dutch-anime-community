import IconMark from '@/materials/basics/IconMark/IconMark';
import { getQuestionKind } from '@/modules/surveys/lib/questionKinds';

/**
 * SurveyQuestionNumber is the number of a question in a survey, in the colour of its kind: butter for a score, sage for
 * an open question and lilac for the other kinds, so the kinds stand apart at a glance.
 */
const SurveyQuestionNumber = ({
	// The question's number in the survey, from 1.
	value,
	// The kind of question, a key of KIND_DETAILS (questionKinds.js), which picks the colour.
	kind,
}) => (
	<IconMark
		value={value}
		size={24}
		tone={getQuestionKind(kind).tone}
		shape="square"
	/>
);

export default SurveyQuestionNumber;
