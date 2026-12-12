// SurveyQuestionList is the questions of a survey as numbered rows: the question, what kind it is, and in the editor a
// ⋯ menu per row. The editor of a draft and the "Vragen" tab of a sent survey both show it.

import { animateListRows } from '@/lib/animateListRows';
import Menu from '@/materials/components/Menu/Menu';
import type { MenuItem } from '@/materials/components/Menu/Menu';
import type { Tables } from '@/types/database.types';

export type SurveyQuestionListProps = {
	// The questions, in their order in the survey.
	items: Tables<'survey_questions'>[];
	// The items of a question's ⋯ menu ("Aanpassen", "Eerder", "Later" …). Defaults to none: the list without menus, as
	// the "Vragen" tab of a sent survey shows it.
	getMenuItems?: (question: Tables<'survey_questions'>, index: number) => MenuItem[];
};

// The words under a question in the list, such as "Eén keuze · 5 opties" or "Open vraag · niet verplicht".
const describeQuestion = (question: Tables<'survey_questions'>): string => {
	const parts: string[] = [];

	if (question.kind === 'single') {
		parts.push('Eén keuze', `${question.items.length} opties`);
	} else if (question.kind === 'multiple') {
		parts.push('Meer keuzes', `${question.items.length} opties`);
	} else if (question.kind === 'rating') {
		parts.push('Cijfer 1 tot 5');
	} else {
		parts.push('Open vraag');
	}

	if (!question.is_required) {
		parts.push('niet verplicht');
	}

	return parts.join(' · ');
};

const SurveyQuestionList = ({
	items,
	getMenuItems,
}: SurveyQuestionListProps) => {
	return (
		<ol
			ref={animateListRows}
			className="survey-question-list"
		>
			{items.map((question, index) => (
				<li
					key={question.id}
					className="survey-question-list-row"
				>
					<span className="survey-question-list-number">{index + 1}</span>
					<span className="survey-question-list-text">
						<span className="survey-question-list-title">{question.title}</span>
						<span className="survey-question-list-sub">{describeQuestion(question)}</span>
					</span>
					{getMenuItems && (
						<Menu
							triggerLabel={`Acties voor ${question.title}`}
							items={getMenuItems(question, index)}
						/>
					)}
				</li>
			))}
		</ol>
	);
};

export default SurveyQuestionList;
