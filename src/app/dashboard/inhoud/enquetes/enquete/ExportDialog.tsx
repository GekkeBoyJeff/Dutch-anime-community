'use client';

// 'use client' makes this dialog also run in the browser: it builds the csv and the pdf there.

import { useState } from 'react';

import { formatCsvCell } from '@/lib/formatCsvCell';
import { makeAddressPart } from '@/lib/loadContent';
import { getSupabase } from '@/lib/supabase';
import Modal from '@/materials/components/Modal/Modal';
import { notify } from '@/materials/components/Notification/Notification';
import PrintSheet from '@/materials/dashboard/PrintSheet/PrintSheet';
import RadioGroup from '@/materials/forms/RadioGroup/RadioGroup';
import type { Database } from '@/types/database.types';

import QuestionBars from './QuestionBars';

// "Enquête exporteren": a pdf of the results with the bars, to read or share, or a csv with every answer, one row per
// response, for Excel or Sheets.

type Survey = Database['public']['Tables']['surveys']['Row'];
type SurveyQuestion = Database['public']['Tables']['survey_questions']['Row'];
type SurveyAnswer = Database['public']['Tables']['survey_answers']['Row'];
type FillMode = Database['public']['Enums']['survey_fill_mode'];

// A response as the csv reads it: which one, and how it was filled in.
type SurveyResponse = {
	id: string;
	mode: FillMode;
};

// What survey_results() gives back: the numbers of a survey, per question in order.
export type SurveyNumbers = {
	// How many filled it in.
	responses: number;
	// How many members there are, for "van 4.512 leden".
	members: number;
	// How many of the responses are anonymous.
	anonymous: number;
	// The other responses: their id, the name they carry and how they were filled in.
	people: {
		response: string;
		name: string;
		mode: FillMode;
	}[];
	// Per question: how many answered it, and per option (or score 1 to 5) how many picked it.
	questions: {
		id: number;
		answered: number;
		counts: number[];
	}[];
};

type ExportDialogProps = {
	// The survey to export.
	survey: Survey;
	// Its questions, in order.
	questions: SurveyQuestion[];
	// Its numbers, for the pdf and the names in the csv.
	numbers: SurveyNumbers;
	// Whether the dialog is open.
	open: boolean;
	// Called with the new state when it opens or closes.
	onOpenChange: (open: boolean) => void;
};

// PostgREST gives at most 1000 rows per request, so the answers are read in pages of that size.
const PAGE_SIZE = 1000;

// How the csv's "Ingevuld" column names each way of filling in.
const MODE_LABELS: Record<FillMode, string> = {
	anonymous: 'Anoniem',
	discord_name: 'Discord-naam',
	account: 'Ingelogd',
};

// Reads every row of a query, page by page, because one request stops at PAGE_SIZE rows.
const loadInPages = async <Row,>(
	loadPage: (from: number, to: number) => PromiseLike<{ data: Row[] | null; error: unknown }>,
): Promise<Row[]> => {
	const rows: Row[] = [];

	for (let from = 0; ; from += PAGE_SIZE) {
		const { data, error } = await loadPage(from, from + PAGE_SIZE - 1);

		if (error) {
			throw error;
		}

		rows.push(...(data ?? []));

		if (!data || data.length < PAGE_SIZE) {
			return rows;
		}
	}
};

// One answer as text for the csv and the pdf: the chosen options, the score, or what was written.
const formatAnswer = (question: SurveyQuestion, answer: SurveyAnswer | undefined): string => {
	if (!answer) {
		return '';
	}

	if (answer.choices) {
		return answer.choices.map((place) => question.options[place]).join(', ');
	}

	if (answer.rating) {
		return String(answer.rating);
	}

	return answer.text_answer ?? '';
};

// Both files are made in the browser: the pdf through the print dialog ("Opslaan als pdf"), the csv as a download. The
// csv uses semicolons, which a Dutch Excel reads as columns.
const ExportDialog = ({
	survey,
	questions,
	numbers,
	open,
	onOpenChange,
}: ExportDialogProps) => {
	const [format, setFormat] = useState<'pdf' | 'csv'>('pdf');
	const [openAnswers, setOpenAnswers] = useState<Map<number, string[]>>();
	const supabase = getSupabase();
	const questionIds = questions.map((question) => question.id);

	const loadAnswers = () => loadInPages<SurveyAnswer>((from, to) => supabase
		.from('survey_answers')
		.select('*')
		.in('question_id', questionIds)
		.order('response_id')
		.order('question_id')
		.range(from, to));

	const downloadCsv = async () => {
		const responses = await loadInPages<SurveyResponse>((from, to) => supabase
			.from('survey_responses')
			.select('id, mode')
			.eq('survey_id', survey.id)
			.order('id')
			.range(from, to));
		const answers = await loadAnswers();
		const names = new Map(numbers.people.map((person) => [person.response, person.name]));
		const lines = [['Ingevuld', 'Naam', ...questions.map((question) => question.title)].map(formatCsvCell).join(';')];

		for (const response of responses) {
			const ownAnswers = answers.filter((answer) => answer.response_id === response.id);
			const cells = [MODE_LABELS[response.mode], names.get(response.id) ?? ''];

			for (const question of questions) {
				cells.push(formatAnswer(question, ownAnswers.find((answer) => answer.question_id === question.id)));
			}

			lines.push(cells.map(formatCsvCell).join(';'));
		}

		// The byte order mark tells Excel the file is UTF-8, so "ê" in Enquête stays "ê".
		const file = new Blob([`﻿${lines.join('\r\n')}`], { type: 'text/csv;charset=utf-8' });
		const link = document.createElement('a');

		link.href = URL.createObjectURL(file);
		link.download = `${makeAddressPart(survey.title)}.csv`;
		link.click();
		URL.revokeObjectURL(link.href);
	};

	// The pdf shows every open answer, so those are read first; mounting the PrintSheet then opens the print dialog.
	const printPdf = async () => {
		const answers = await loadAnswers();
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
				await downloadCsv();
			} else {
				await printPdf();
			}

			onOpenChange(false);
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
				onOpenChange={onOpenChange}
				title="Enquête exporteren"
				text="Een pdf om te lezen, een csv voor een spreadsheet."
				confirmLabel="Exporteren"
				confirmIcon="download"
				onConfirm={handleExport}
				content={(
					<RadioGroup
						ariaLabel="Bestand"
						variant="card"
						columns={2}
						value={format}
						onValueChange={(value) => setFormat(value as 'pdf' | 'csv')}
						options={[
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
				)}
			/>

			{openAnswers && (
				<PrintSheet
					className="survey-print"
					onDone={() => setOpenAnswers(undefined)}
					content={(
						<>
							<h1 className="title is-h2">{survey.title}</h1>
							<p className="body">{`${numbers.responses} antwoorden van ${numbers.members} leden`}</p>
							{questions.map((question) => {
								// By id, not by place: the two lists come from different queries.
								const counts = numbers.questions.find((item) => item.id === question.id);

								return (
									<section
										key={question.id}
										className="survey-print-question"
									>
										<h2 className="title is-h4">{question.title}</h2>
										{question.kind === 'open' && (
											<ul className="survey-print-answers">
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
											<QuestionBars
												question={question}
												counts={counts.counts}
												answered={counts.answered}
											/>
										)}
									</section>
								);
							})}
						</>
					)}
				/>
			)}
		</>
	);
};

export default ExportDialog;
