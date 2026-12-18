// SurveyPageHead is the head of one page of a survey: "Pagina 2" and the page's name, typed in place in a draft's editor
// with a ⋯ menu that gives the page a rule, moves it or removes it, and only read on a sent survey; a warning after the
// name says something on the page stops the survey from being sent. The canvas and the list on a phone both draw it.

import Button from '@/materials/basics/Button/Button';
import Icon from '@/materials/basics/Icon/Icon';
import Title from '@/materials/basics/Title/Title';
import VisuallyHidden from '@/materials/basics/VisuallyHidden/VisuallyHidden';
import Menu from '@/materials/components/Menu/Menu';
import TextInput from '@/materials/forms/TextInput/TextInput';
import type { SurveyPagesChange } from '@/modules/surveys/lib/changeSurveyPages';
import { buildPageMenuItems, renameSurveyPage } from '@/modules/surveys/lib/changeSurveyPages';
import type { StoredSurveyPage } from '@/modules/surveys/lib/surveyPages';
import { MAX_SURVEY_PAGE_TITLE } from '@/modules/surveys/lib/surveyPages';

export type SurveyPageHeadProps = {
	// The page.
	page: StoredSurveyPage;
	// Every page of the survey, for the ⋯ menu ("Eerder", "Later").
	pages: StoredSurveyPage[];
	// Its place among the pages, from 0.
	place: number;
	// What stops the survey from being sent on this page ("Pagina 3 heeft nog geen vraag"), read out and shown on hover
	// beside the warning. Defaults to none.
	problem?: string;
	// Called with every change, in a draft's editor. Defaults to none: the name is only read.
	onItemsChange?: SurveyPagesChange;
	// Opens the page's rule once "Alleen bij een antwoord" in the ⋯ menu gave the page one, in a draft's editor. Defaults
	// to none.
	onOpenRule?: (pageKey: string) => void;
};

// Typing in the name is one step for "Ongedaan maken": the editor's history folds typing in one field together by the
// key given with the change.
const SurveyPageHead = ({
	page,
	pages,
	place,
	problem,
	onItemsChange,
	onOpenRule,
}: SurveyPageHeadProps) => (
	<header className="survey-page-head">
		<Title
			value={`Pagina ${place + 1}`}
			size="card"
			element="h2"
		/>
		{onItemsChange && (
			<TextInput
				variant="plain"
				size="compact"
				aria-label={`Naam van pagina ${place + 1}`}
				placeholder="Naam"
				maxLength={MAX_SURVEY_PAGE_TITLE}
				value={page.title}
				onChange={(change) => onItemsChange((current) => renameSurveyPage(current, page.key, change.target.value), `${page.key}:title`)}
			/>
		)}
		{!onItemsChange && (
			<span className="body is-small survey-page-head-name">{page.title}</span>
		)}
		{problem && (
			<span
				className="survey-page-head-problem"
				title={problem}
			>
				<Icon name="warning" />
				<VisuallyHidden value={problem} />
			</span>
		)}
		{onItemsChange && onOpenRule && (
			<Menu items={buildPageMenuItems(pages, page.key, onItemsChange, onOpenRule)}>
				<Button
					variant="text"
					size="compact"
					icon="dots"
					ariaLabel={`Meer voor pagina ${place + 1}`}
				/>
			</Menu>
		)}
	</header>
);

export default SurveyPageHead;
