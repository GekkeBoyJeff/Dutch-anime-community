// SurveyResultPageHead is the head of one page of a sent survey's results: its number and name, the rule that can skip
// it ("Alleen bij Ja op vraag 1"), and how many people it showed to. The results and the survey's pdf both draw it.

import { hasSurveyPageRule } from '@/lib/surveys/surveyPages';
import type { StoredSurveyPage } from '@/lib/surveys/surveyPages';
import SurveyPageHead from '@/materials/dashboard/surveys/SurveyPageHead/SurveyPageHead';
import type { SurveyResultPageItem } from '@/materials/dashboard/surveys/SurveyResults/SurveyResults';
import SurveyRuleLabel from '@/materials/dashboard/surveys/SurveyRuleLabel/SurveyRuleLabel';

export type SurveyResultPageHeadProps = {
	// The page with how many it showed to.
	item: SurveyResultPageItem;
	// Every page of the survey, for its rule.
	pages: StoredSurveyPage[];
};

// A count with a dot per thousand: "1.204".
const NUMBER_FORMAT = new Intl.NumberFormat('nl-NL');

const describePeople = (count: number): string => (count === 1 ? '1 persoon' : `${NUMBER_FORMAT.format(count)} mensen`);

const SurveyResultPageHead = ({
	item,
	pages,
}: SurveyResultPageHeadProps) => (
	<div className="survey-result-page-head">
		<SurveyPageHead
			page={item.page}
			pages={pages}
			place={item.place}
		/>
		{hasSurveyPageRule(item.page) && (
			<SurveyRuleLabel
				page={item.page}
				pages={pages}
				wording="only"
				problems={[]}
			/>
		)}
		<span className="survey-result-page-head-people">{describePeople(item.people)}</span>
	</div>
);

export default SurveyResultPageHead;
