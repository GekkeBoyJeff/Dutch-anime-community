import Menu from '@/materials/components/Menu/Menu';
import type { MenuItem } from '@/materials/components/Menu/Menu';
import type { Tables } from '@/types/database.types';

// The questions of a survey as numbered rows: the question, what kind it is, and in the editor a ⋯ menu per row. The
// editor of a draft and the "Vragen" tab of a sent survey both show it.

type QuestionListProps = {
	// The questions, in their order in the survey.
	items: Tables<'survey_questions'>[];
	// The items of a question's ⋯ menu ("Aanpassen", "Eerder", "Later" …). Defaults to none: the list without menus, as
	// the "Vragen" tab of a sent survey shows it.
	menuFor?: (question: Tables<'survey_questions'>, index: number) => MenuItem[];
};

// The words under a question in the list, such as "Eén keuze · 5 opties" or "Open vraag · niet verplicht".
export const describeQuestion = (question: Tables<'survey_questions'>): string => {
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

const QuestionList = ({
	items,
	menuFor,
}: QuestionListProps) => {
	return (
		<ol className="survey-questions">
			{items.map((question, index) => (
				<li
					key={question.id}
					className="survey-questions-row"
				>
					<span className="survey-questions-number">{index + 1}</span>
					<span className="survey-questions-text">
						<span className="survey-questions-title">{question.title}</span>
						<span className="survey-questions-sub">{describeQuestion(question)}</span>
					</span>
					{menuFor && (
						<Menu
							triggerLabel={`Acties voor ${question.title}`}
							items={menuFor(question, index)}
						/>
					)}
				</li>
			))}
		</ol>
	);
};

export default QuestionList;
