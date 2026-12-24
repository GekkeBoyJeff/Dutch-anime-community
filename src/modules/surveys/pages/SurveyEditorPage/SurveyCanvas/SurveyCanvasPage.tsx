import { classNames } from '@/lib/classNames';
import Button from '@/materials/basics/Button/Button';
import Menu from '@/materials/components/Menu/Menu';
import SurveyPageHead from '@/modules/surveys/components/SurveyPageHead/SurveyPageHead';
import type { SurveyPagesChange } from '@/modules/surveys/lib/changeSurveyPages';
import { buildKindMenuItems } from '@/modules/surveys/lib/questionKinds';
import type { StoredSurveyPage, SurveyQuestionKind } from '@/modules/surveys/lib/surveyPages';

import SurveyCanvasOpen from './SurveyCanvasOpen';
import SurveyCanvasQuestion from './SurveyCanvasQuestion';

type SurveyCanvasPageProps = {
	page: StoredSurveyPage;
	// The pages around it, for its menu and for the menus of its questions.
	pages: StoredSurveyPage[];
	// Its place among the pages, from 0.
	place: number;
	// The number of every question in the survey, by its key.
	numbers: Map<string, number>;
	// What stops the survey from being sent on this page, if anything: a warning after its name.
	problem?: string;
	// The keys of the questions and follow-up questions to show in red.
	problemKeys: Set<string | undefined>;
	// Whether "Toevoegen" adds to it: a dark line around it.
	isChosen: boolean;
	// The question open on its card, if it is on this page.
	openKey?: string;
	// Whether its name, its questions and "+ Vraag" can be changed.
	canEdit: boolean;
	// Makes it the page "Toevoegen" adds to.
	onChoose: (pageKey: string) => void;
	// Opens one of its questions on its card.
	onOpen: (questionKey: string, pageKey: string) => void;
	// Closes its open question and gives the focus back to its card.
	onClose: (questionKey: string) => void;
	// Adds a question of a kind at its end ("+ Vraag").
	onAddQuestion: (pageKey: string, kind: SurveyQuestionKind) => void;
	// Opens its rule, once its ⋯ menu gave it one.
	onOpenRule: (pageKey: string) => void;
	// Called with every change to the pages.
	onItemsChange: SurveyPagesChange;
};

/**
 * One page as a column: "Pagina 2" with its name and ⋯, its questions (the open one as fields), and "+ Vraag". A click
 * or a focus in it makes it the page "Toevoegen" adds to; with a question open it is wider, so the fields have room.
 */
const SurveyCanvasPage = ({
	page,
	pages,
	place,
	numbers,
	problem,
	problemKeys,
	isChosen,
	openKey,
	canEdit,
	onChoose,
	onOpen,
	onClose,
	onAddQuestion,
	onOpenRule,
	onItemsChange,
}: SurveyCanvasPageProps) => (
	<section
		className={classNames('survey-canvas-page', isChosen && 'is-chosen', openKey && 'has-open-question')}
		data-key={page.key}
		data-colorset="secondary"
		aria-label={`Pagina ${place + 1}`}
		onClick={() => onChoose(page.key)}
		onFocus={() => onChoose(page.key)}
	>
		<SurveyPageHead
			page={page}
			pages={pages}
			place={place}
			problem={problem}
			onItemsChange={canEdit ? onItemsChange : undefined}
			onOpenRule={onOpenRule}
		/>
		<div className="survey-canvas-page-questions">
			{page.questions.map((question) => {
				const number = numbers.get(question.key) ?? 0;

				if (question.key === openKey) {
					return (
						<SurveyCanvasOpen
							key={question.key}
							question={question}
							number={number}
							pages={pages}
							onItemsChange={onItemsChange}
							onClose={() => onClose(question.key)}
						/>
					);
				}

				return (
					<SurveyCanvasQuestion
						key={question.key}
						question={question}
						number={number}
						problemKeys={problemKeys}
						canEdit={canEdit}
						onOpen={() => onOpen(question.key, page.key)}
					/>
				);
			})}
		</div>
		{canEdit && (
			<Menu
				heading={`Toevoegen aan pagina ${place + 1}`}
				items={buildKindMenuItems((kind) => onAddQuestion(page.key, kind))}
			>
				<Button
					variant="text"
					icon="plus"
					value="Vraag"
				/>
			</Menu>
		)}
	</section>
);

export default SurveyCanvasPage;
