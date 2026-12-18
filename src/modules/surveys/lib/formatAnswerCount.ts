// What: how many people answered a survey or a question, in words: "1 antwoord", "1.204 antwoorden".
// Why: the list of surveys, the results, the report and Start all say it.
// Use: formatAnswerCount(survey.response_count)

import { formatCount } from '@/lib/formatCount';

export const formatAnswerCount = (count: number): string => (count === 1 ? '1 antwoord' : `${formatCount(count)} antwoorden`);
