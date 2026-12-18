// What: the colour of a kind of question: yellow for a score, green for an open question and purple for the other kinds.
// Why: the number before a question and the filter on its answers show the same kind in the same colour.
// Use: <IconMark value={2} tone={getSurveyKindTone(question.kind)} />

import type { IconMarkTone } from '@/materials/basics/IconMark/IconMark';
import type { SurveyQuestionKind } from '@/modules/surveys/lib/surveyPages';

export const getSurveyKindTone = (kind: SurveyQuestionKind): IconMarkTone => {
	if (kind === 'rating') {
		return 'yellow';
	}

	return kind === 'open' ? 'green' : 'purple';
};
