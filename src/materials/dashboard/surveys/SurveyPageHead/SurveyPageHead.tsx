// SurveyPageHead is the head of one page of a survey: "Pagina 2" and the page's name, typed in place in a draft's editor
// with a ⋯ menu that moves or removes the page, and only read on a sent survey. The canvas and the list on a phone both
// draw it.

import { buildPageMenuItems, renameSurveyPage } from '@/lib/surveys/changeSurveyPages';
import type { SurveyPagesChange } from '@/lib/surveys/changeSurveyPages';
import type { StoredSurveyPage } from '@/lib/surveys/surveyPages';
import Button from '@/materials/basics/Button/Button';
import Title from '@/materials/basics/Title/Title';
import Menu from '@/materials/components/Menu/Menu';
import TextInput from '@/materials/forms/TextInput/TextInput';

export type SurveyPageHeadProps = {
	// The page.
	page: StoredSurveyPage;
	// Every page of the survey, for the ⋯ menu ("Eerder", "Later").
	pages: StoredSurveyPage[];
	// Its place among the pages, from 0.
	place: number;
	// Called with every change, in a draft's editor. Defaults to none: the name is only read.
	onItemsChange?: SurveyPagesChange;
};

// Typing in the name is one step for "Ongedaan maken": the editor's history folds typing in one field together by the
// key given with the change.
const SurveyPageHead = ({
	page,
	pages,
	place,
	onItemsChange,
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
				maxLength={120}
				value={page.title}
				onChange={(change) => onItemsChange((current) => renameSurveyPage(current, page.key, change.target.value), `${page.key}:title`)}
			/>
		)}
		{!onItemsChange && (
			<span className="body is-small survey-page-head-name">{page.title}</span>
		)}
		{onItemsChange && (
			<Menu items={buildPageMenuItems(pages, page.key, onItemsChange)}>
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
