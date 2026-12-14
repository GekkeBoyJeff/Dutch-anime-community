// NewSurveyDialog is "Nieuwe enquête": a copy of an earlier survey, shown with the pages, questions, follow-up questions
// and rules it takes over, or a blank survey. This dialog only asks; the page makes the survey.

import { useId, useState } from 'react';

import type { LoadedSurvey } from '@/data/surveys/surveys';
import { numberSurveyQuestions } from '@/lib/surveys/surveyPages';
import { getSurveyStatusTag, isSurveyOpen } from '@/lib/surveys/surveyStatus';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Title from '@/materials/basics/Title/Title';
import Modal from '@/materials/components/Modal/Modal';
import SurveyPageList from '@/materials/dashboard/surveys/SurveyPageList/SurveyPageList';
import RadioGroup from '@/materials/forms/RadioGroup/RadioGroup';

export type NewSurveyDialogProps = {
	// The earlier surveys, newest first. Those with at least one question can be copied.
	items: LoadedSurvey[];
	// The survey chosen to copy when the dialog opens: after a con, the one about its previous edition. Defaults to the
	// newest that can be copied.
	chosenId?: number;
	// Shows a spinner on the main button while the survey is made.
	isPending: boolean;
	// Closes the dialog without making anything.
	onClose: () => void;
	// Makes the survey: a copy of the survey it is given, or a blank one when it is given none.
	onConfirm: (source?: LoadedSurvey) => void;
};

// How the new survey starts: as a copy of an earlier one, or blank.
type NewSurveyStart = 'copy' | 'blank';

// How far an earlier survey got: the word of its tag while it is a draft or takes answers ("concept", "loopt"), and once
// it is closed its number of answers.
const describeSurveyState = ({ survey }: LoadedSurvey): string => {
	if (survey.status !== 'draft' && !isSurveyOpen(survey)) {
		return survey.response_count === 1 ? '1 antwoord' : `${survey.response_count} antwoorden`;
	}

	return getSurveyStatusTag(survey).value.toLowerCase();
};

// The line under an earlier survey: "6 vragen · 3 pagina’s · loopt". A follow-up question has no number, so it is not
// counted.
const describeSurvey = (loaded: LoadedSurvey): string => {
	const questionCount = numberSurveyQuestions(loaded.pages).size;

	return [
		questionCount === 1 ? '1 vraag' : `${questionCount} vragen`,
		loaded.pages.length === 1 ? '1 pagina' : `${loaded.pages.length} pagina’s`,
		describeSurveyState(loaded),
	].join(' · ');
};

const NewSurveyDialog = ({
	items,
	chosenId,
	isPending,
	onClose,
	onConfirm,
}: NewSurveyDialogProps) => {
	const copyable = items.filter((loaded) => numberSurveyQuestions(loaded.pages).size > 0);
	const [start, setStart] = useState<NewSurveyStart>(copyable.length > 0 ? 'copy' : 'blank');
	const chosen = copyable.find((loaded) => loaded.survey.id === chosenId) ?? copyable[0];
	const [sourceId, setSourceId] = useState(chosen?.survey.id);
	const source = copyable.find((loaded) => loaded.survey.id === sourceId);
	const copySource = start === 'copy' ? source : undefined;
	const whichId = useId();

	return (
		<Modal
			open
			size="wide"
			className="new-survey-dialog"
			title="Nieuwe enquête"
			confirmLabel={copySource ? 'Kopie maken' : 'Leeg beginnen'}
			isConfirmPending={isPending}
			onConfirm={() => onConfirm(copySource)}
			onClose={onClose}
		>
			<RadioGroup
				ariaLabel="Hoe begin je?"
				variant="card"
				columns={2}
				value={start}
				onValueChange={(value) => setStart(value === 'copy' ? 'copy' : 'blank')}
				items={[
					{
						value: 'copy',
						label: 'Kopie van een eerdere',
						description: 'Alle vragen, vervolgvragen en wat verplicht is gaan mee',
						icon: 'copy',
						disabled: copyable.length === 0,
					},
					{
						value: 'blank',
						label: 'Leeg beginnen',
						description: 'Je schrijft de vragen zelf',
						icon: 'plus',
					},
				]}
			/>
			{copySource && (
				<Columns>
					<Column
						span={{
							default: 12,
							tablet: 5,
						}}
					>
						<Title
							value="Welke?"
							size="caption"
							id={whichId}
						/>
						<RadioGroup
							aria-labelledby={whichId}
							variant="card"
							value={String(copySource.survey.id)}
							onValueChange={(value) => setSourceId(Number(value))}
							items={copyable.map((loaded) => ({
								value: String(loaded.survey.id),
								label: loaded.survey.title,
								description: describeSurvey(loaded),
							}))}
						/>
					</Column>
					<Column
						span={{
							default: 12,
							tablet: 7,
						}}
					>
						<Title
							value="Dit gaat mee"
							size="caption"
						/>
						<SurveyPageList items={copySource.pages} />
					</Column>
				</Columns>
			)}
		</Modal>
	);
};

export default NewSurveyDialog;
