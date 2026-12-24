import { formatPeople } from '@/lib/formatPeople';
import Tag from '@/materials/basics/Tag/Tag';
import Title from '@/materials/basics/Title/Title';
import type { SurveyResultPageItem } from '@/modules/surveys/components/SurveyResults/SurveyResults';
import { describeSurveyRule } from '@/modules/surveys/lib/describeSurveyCondition';
import { hasSurveyPageRule } from '@/modules/surveys/lib/surveyPages';
import type { StoredSurveyPage } from '@/modules/surveys/lib/surveyPages';

export type SurveyResultPageHeadProps = {
	// The page with how many it showed to.
	item: SurveyResultPageItem;
	// Every page of the survey, for its rule.
	pages: StoredSurveyPage[];
};

/**
 * SurveyResultPageHead is the head of one page of a sent survey's results: "Pagina 2" in a dark pill and the page's
 * name, the rule that can skip it ("Alleen bij Ja op vraag 1"), and how many people it showed to. The results and the
 * survey's pdf both draw it.
 */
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
		<span className="survey-result-page-head-people">{formatPeople(item.people)}</span>
	</div>
);

export default SurveyResultPageHead;
