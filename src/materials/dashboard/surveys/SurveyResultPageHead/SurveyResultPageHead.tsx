// SurveyResultPageHead is the head of one page of a sent survey's results: "Pagina 2" in a dark pill and the page's
// name, the rule that can skip it ("Alleen bij Ja op vraag 1"), and how many people it showed to. The results and the
// survey's pdf both draw it.

import { describeSurveyRule } from '@/lib/surveys/describeSurveyCondition';
import { hasSurveyPageRule } from '@/lib/surveys/surveyPages';
import type { StoredSurveyPage } from '@/lib/surveys/surveyPages';
import Tag from '@/materials/basics/Tag/Tag';
import Title from '@/materials/basics/Title/Title';
import type { SurveyResultPageItem } from '@/materials/dashboard/surveys/SurveyResults/SurveyResults';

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
		<Tag
			value={`Pagina ${item.place + 1}`}
			tone="ink"
			isPill
		/>
		{item.page.title && (
			<Title
				text={item.page.title}
				size="card"
				element="h2"
			/>
		)}
		{hasSurveyPageRule(item.page) && (
			<Tag
				value={describeSurveyRule(pages, item.page, 'only')}
				icon="branch"
				isPill
			/>
		)}
		<span className="survey-result-page-head-people">{describePeople(item.people)}</span>
	</div>
);

export default SurveyResultPageHead;
