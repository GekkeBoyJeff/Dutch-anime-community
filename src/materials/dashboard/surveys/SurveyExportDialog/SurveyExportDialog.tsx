// SurveyExportDialog is "Enquête exporteren": a pdf of the results with the bars, to read or share, or a csv with every
// answer, one row per response, for Excel or Sheets.

import { useState } from 'react';

import { loadAllAnswers, loadResponses } from '@/data/surveys/surveys';
import type { SurveyNumbers } from '@/data/surveys/surveys';
import { downloadCsv } from '@/lib/downloadCsv';
import { makeAddressPart } from '@/lib/makeAddressPart';
import { notify } from '@/lib/notify';
import { FILL_MODES } from '@/lib/surveys/fillModes';
import Title from '@/materials/basics/Title/Title';
import Modal from '@/materials/components/Modal/Modal';
import PrintSheet from '@/materials/dashboard/PrintSheet/PrintSheet';
import SurveyQuestionBars from '@/materials/dashboard/surveys/SurveyQuestionBars/SurveyQuestionBars';
import RadioGroup from '@/materials/forms/RadioGroup/RadioGroup';
import type { Enums, Tables } from '@/types/database.types';

export type SurveyExportDialogProps = {
	// The survey to export.
	survey: Tables<'surveys'>;
	// Its questions, in order.
	questions: Tables<'survey_questions'>[];
	// Its numbers, for the pdf and the names in the csv.
	numbers: SurveyNumbers;
	// Whether the dialog is open.
	open: boolean;
	// Called when it closes.
	onClose: () => void;
};

// How the csv's "Ingevuld" column names a way of filling in: its word with a capital ("Anoniem", "Discord-naam").
const formatModeCell = (mode: Enums<'survey_fill_mode'>): string => {
	const word = FILL_MODES.find((fillMode) => fillMode.value === mode)?.word ?? mode;

	return word.charAt(0).toUpperCase() + word.slice(1);
};

// One answer as text for the csv and the pdf: the picked choices, the score, or what was written.
const formatAnswer = (question: Tables<'survey_questions'>, answer: Tables<'survey_answers'> | undefined): string => {
	if (!answer) {
		return '';
	}

	if (answer.choices) {
		return answer.choices.map((place) => question.items[place]).join(', ');
	}

	if (answer.rating) {
		return String(answer.rating);
	}

	return answer.text_answer ?? '';
};

// The csv's rows: a head with the questions, then one row per response with how it was filled in, the name (when it
// was given) and each answer.
const buildAnswerRows = (
	questions: Tables<'survey_questions'>[],
	responses: { id: string; mode: Enums<'survey_fill_mode'> }[],
	answers: Tables<'survey_answers'>[],
	names: Map<string, string>,
): string[][] => {
	const rows = [['Ingevuld', 'Naam', ...questions.map((question) => question.title)]];

	for (const response of responses) {
		const ownAnswers = answers.filter((answer) => answer.response_id === response.id);
		const cells = [formatModeCell(response.mode), names.get(response.id) ?? ''];

		for (const question of questions) {
			cells.push(formatAnswer(question, ownAnswers.find((answer) => answer.question_id === question.id)));
		}

		rows.push(cells);
	}

	return rows;
};

type SurveyExportPrintProps = {
	// The survey to print.
	survey: Tables<'surveys'>;
	// Its questions, in order.
	questions: Tables<'survey_questions'>[];
	// Its numbers, for the bars.
	numbers: SurveyNumbers;
	// Every answer to each open question, by the question's id.
	openAnswers: Map<number, string[]>;
	// Called when printing is done or cancelled.
	onDone: () => void;
};

// The pdf: the survey's title and how many answered, then per question its bars or every open answer.
const SurveyExportPrint = ({
	survey,
	questions,
	numbers,
	openAnswers,
	onDone,
}: SurveyExportPrintProps) => (
	<PrintSheet
		className="survey-export-dialog-print"
		onDone={onDone}
	>
		<Title
			value={survey.title}
			size={2}
			element="h1"
		/>
		<p className="body">{`${numbers.responses} antwoorden van ${numbers.members} leden`}</p>
		{questions.map((question) => {
			// By id, not by place: the two lists come from different queries.
			const counts = numbers.questions.find((item) => item.id === question.id);

			return (
				<section
					key={question.id}
					className="survey-export-dialog-print-question"
				>
					<Title
						value={question.title}
						size={4}
						element="h2"
					/>
					{question.kind === 'open' && (
						<ul className="survey-export-dialog-print-answers">
							{(openAnswers.get(question.id) ?? []).map((text, place) => (
								<li
									key={place}
									className="body is-small"
								>
									{`“${text}”`}
								</li>
							))}
						</ul>
					)}
					{question.kind !== 'open' && counts && (
						<SurveyQuestionBars
							question={question}
							counts={counts.counts}
							answered={counts.answered}
						/>
					)}
				</section>
			);
		})}
	</PrintSheet>
);

// Both files are made in the browser: the pdf through the print dialog ("Opslaan als pdf"), the csv as a download.
const SurveyExportDialog = ({
	survey,
	questions,
	numbers,
	open,
	onClose,
}: SurveyExportDialogProps) => {
	const [format, setFormat] = useState<'pdf' | 'csv'>('pdf');
	const [openAnswers, setOpenAnswers] = useState<Map<number, string[]>>();
	const questionIds = questions.map((question) => question.id);

	const downloadAnswers = async () => {
		const responses = await loadResponses(survey.id);
		const answers = await loadAllAnswers(questionIds);
		const names = new Map(numbers.people.map((person) => [person.response, person.name]));

		downloadCsv(buildAnswerRows(questions, responses, answers, names), `${makeAddressPart(survey.title)}.csv`);
	};

	// The pdf shows every open answer, so those are read first; mounting the PrintSheet then opens the print dialog.
	const printPdf = async () => {
		const answers = await loadAllAnswers(questionIds);
		const byQuestion = new Map<number, string[]>();

		for (const answer of answers) {
			if (answer.text_answer) {
				byQuestion.set(answer.question_id, [...byQuestion.get(answer.question_id) ?? [], answer.text_answer]);
			}
		}

		setOpenAnswers(byQuestion);
	};

	const handleExport = async () => {
		try {
			if (format === 'csv') {
				await downloadAnswers();
			} else {
				await printPdf();
			}

			onClose();
		} catch {
			notify({
				title: 'Exporteren lukte niet. Probeer het opnieuw.',
				type: 'error',
			});
		}
	};

	return (
		<>
			<Modal
				open={open}
				onClose={onClose}
				title="Enquête exporteren"
				text="Een pdf om te lezen, een csv voor een spreadsheet."
				confirmLabel="Exporteren"
				confirmIcon="download"
				onConfirm={handleExport}
			>
				<RadioGroup
					ariaLabel="Bestand"
					variant="card"
					columns={2}
					value={format}
					onValueChange={(value) => setFormat(value as 'pdf' | 'csv')}
					items={[
						{
							value: 'pdf',
							label: 'Pdf',
							description: 'De resultaten met de grafieken, om te lezen of te delen',
							icon: 'file',
						},
						{
							value: 'csv',
							label: 'Csv',
							description: 'Alle antwoorden, voor Excel of Sheets',
							icon: 'list',
						},
					]}
				/>
			</Modal>

			{openAnswers && (
				<SurveyExportPrint
					survey={survey}
					questions={questions}
					numbers={numbers}
					openAnswers={openAnswers}
					onDone={() => setOpenAnswers(undefined)}
				/>
			)}
		</>
	);
};

export default SurveyExportDialog;
