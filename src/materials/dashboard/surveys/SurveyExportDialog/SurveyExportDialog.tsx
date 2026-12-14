// SurveyExportDialog is "Exporteren" on a sent survey's results: a pdf to read or share, with a cover of figures, the
// results page by page and, when asked, every open answer at the back, shown sheet by sheet before it is made; or a csv
// with every answer, one row per response, for Excel or Sheets. Either can hold only who the results' filters count.

import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';

import { loadResponses, surveyReportAnswersQuery, surveyResultsQuery } from '@/data/surveys/surveys';
import { classNames } from '@/lib/classNames';
import { downloadCsv } from '@/lib/downloadCsv';
import { formatList } from '@/lib/formatList';
import { makeAddressPart } from '@/lib/makeAddressPart';
import { notify } from '@/lib/notify';
import { buildSurveyCsv } from '@/lib/surveys/buildSurveyCsv';
import { describeSurveyFilters } from '@/lib/surveys/describeSurveyCondition';
import { areSurveyConditionsMet } from '@/lib/surveys/findShownSurveyPages';
import { getSurveyQuestionTitle, listSurveyQuestions } from '@/lib/surveys/surveyPages';
import type { StoredSurveyPage, SurveyCondition } from '@/lib/surveys/surveyPages';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Title from '@/materials/basics/Title/Title';
import Modal from '@/materials/components/Modal/Modal';
import PrintSheet from '@/materials/dashboard/PrintSheet/PrintSheet';
import QueryContent from '@/materials/dashboard/QueryContent/QueryContent';
import SegmentedControl from '@/materials/dashboard/SegmentedControl/SegmentedControl';
import SurveyReport, { listSurveyReportFigures } from '@/materials/dashboard/surveys/SurveyReport/SurveyReport';
import type { SurveyReportSheetCount } from '@/materials/dashboard/surveys/SurveyReport/SurveyReport';
import Switch from '@/materials/forms/Switch/Switch';
import type { Tables } from '@/types/database.types';

export type SurveyExportDialogProps = {
	// The sent survey.
	survey: Tables<'surveys'>;
	// Its pages, in order.
	pages: StoredSurveyPage[];
	// The filters on its results, for "Alleen het filter"; empty while there are none.
	filters: SurveyCondition[];
	// Whether the dialog is open.
	open: boolean;
	// Called when it closes.
	onClose: () => void;
};

// The two files it makes.
type SurveyExportFormat = 'pdf' | 'csv';

// Everyone who answered, when "Alleen het filter" is off.
const NO_FILTERS: SurveyCondition[] = [];

// A count with a dot per thousand: "1.204".
const NUMBER_FORMAT = new Intl.NumberFormat('nl-NL');

const describeSheets = (count: number): string => (count === 1 ? '1 pagina' : `${count} pagina’s`);

// How many more sheets the open answers take, after the questions they belong to: " Dat zijn 4 pagina’s meer.", or
// nothing until they have been measured or when there are none.
const describeAnswerSheets = (sheetCount: SurveyReportSheetCount | undefined): string => {
	if (!sheetCount || sheetCount.answerSheets === 0) {
		return '';
	}

	return sheetCount.answerSheets === 1 ? ' Dat is 1 pagina meer.' : ` Dat zijn ${sheetCount.answerSheets} pagina’s meer.`;
};

// Who "Alleen het filter" keeps, with a capital: "Alleen wie Nee zei op vraag 4", or that there is no filter.
const describeFilterChoice = (pages: StoredSurveyPage[], filters: SurveyCondition[]): string => {
	if (filters.length === 0) {
		return 'Er staat nu geen filter aan';
	}

	const text = describeSurveyFilters(pages, filters);

	return text.charAt(0).toUpperCase() + text.slice(1);
};

// What the file holds, under the switches: "A4 · 3 pagina’s · alle 6 vragen", or "Csv · 214 rijen · alle 6 vragen".
const describeExport = (format: SurveyExportFormat, pages: StoredSurveyPage[], sheets: number | undefined, rows: number | undefined): string => {
	const questionCount = pages.flatMap((page) => page.questions).length;
	const questions = questionCount === 1 ? '1 vraag' : `alle ${questionCount} vragen`;

	if (format === 'csv') {
		const rowsText = rows === 1 ? '1 rij' : `${NUMBER_FORMAT.format(rows ?? 0)} rijen`;

		return rows === undefined ? `Csv · ${questions}` : `Csv · ${rowsText} · ${questions}`;
	}

	return sheets === undefined ? `A4 · ${questions}` : `A4 · ${describeSheets(sheets)} · ${questions}`;
};

// The pdf comes from the browser's print window ("Opslaan als pdf"), from the same report the dialog shows small: it
// is printed once the dialog has closed. The csv loads every response when "Csv downloaden" is pressed, and keeps those
// the filters count when "Alleen het filter" is on.
const SurveyExportDialog = ({
	survey,
	pages,
	filters,
	open,
	onClose,
}: SurveyExportDialogProps) => {
	const [format, setFormat] = useState<SurveyExportFormat>('pdf');
	const [hasCover, setHasCover] = useState(true);
	const [hasAnswerSheets, setHasAnswerSheets] = useState(false);
	const [isFiltered, setIsFiltered] = useState(false);
	const [sheetCount, setSheetCount] = useState<SurveyReportSheetCount>();
	const [isPrinting, setIsPrinting] = useState(false);
	const [isDownloading, setIsDownloading] = useState(false);
	const hasFilters = filters.length > 0;
	const exportFilters = isFiltered && hasFilters ? filters : NO_FILTERS;
	const filteredText = exportFilters.length > 0 ? describeSurveyFilters(pages, exportFilters) : undefined;
	const results = useQuery(surveyResultsQuery(survey.id, exportFilters));
	const answers = useQuery({
		...surveyReportAnswersQuery(survey.id, exportFilters),
		enabled: (open && format === 'pdf') || isPrinting,
	});
	const listed = listSurveyQuestions(pages);
	const openTitles = listed.filter(({ asked }) => asked.kind === 'open').map(({ asked }) => getSurveyQuestionTitle(asked));
	// In one sentence after the first: "Antwoorden, helemaal ingevuld, hoe vond je de stand? en …".
	const figureNames = listSurveyReportFigures(pages).map((name, place) => (place === 0 ? name : name.charAt(0).toLowerCase() + name.slice(1)));
	const isPdf = format === 'pdf';

	// The responses load when "Csv downloaden" is pressed; with "Alleen het filter", only those the filters count stay.
	const handleDownloadCsv = async () => {
		const names = new Map((results.data?.numbers.people ?? []).map((person) => [person.response, person.name]));

		setIsDownloading(true);

		try {
			const responses = await loadResponses(survey.id);
			const counted = responses.filter((response) => areSurveyConditionsMet(response.answers, exportFilters));
			const rows = counted.map((response) => ({
				mode: response.mode,
				name: names.get(response.id) ?? null,
				answers: response.answers,
			}));

			downloadCsv(buildSurveyCsv(listed.map(({ asked }) => asked), rows), `${makeAddressPart(survey.title)}.csv`);
			onClose();
		} catch {
			notify({
				title: 'Exporteren lukte niet. Probeer het opnieuw.',
				type: 'error',
			});
		} finally {
			setIsDownloading(false);
		}
	};

	const handleDownload = async () => {
		if (isPdf) {
			setIsPrinting(true);
			onClose();

			return;
		}

		await handleDownloadCsv();
	};

	return (
		<>
			<Modal
				open={open}
				onClose={onClose}
				title="Exporteren"
				confirmLabel={isPdf ? 'Pdf downloaden' : 'Csv downloaden'}
				confirmIcon="download"
				isConfirmDisabled={isPdf && (!results.data || (hasAnswerSheets && !answers.data))}
				isConfirmPending={isDownloading}
				onConfirm={handleDownload}
				className={classNames('survey-export-dialog', isPdf && 'has-preview')}
			>
				<Columns>
					<Column
						span={{
							default: 12,
							tablet: isPdf ? 5 : 12,
						}}
					>
						<Title
							value="Bestand"
							size="caption"
						/>
						<SegmentedControl
							ariaLabel="Bestand"
							value={format}
							onValueChange={setFormat}
							items={[
								{
									value: 'pdf',
									label: 'Pdf, om te lezen',
								},
								{
									value: 'csv',
									label: 'Csv, voor Excel',
								},
							]}
						/>
						<Title
							value="Wat gaat mee"
							size="caption"
						/>
						{isPdf && (
							<Switch
								label="Een voorkant met de cijfers"
								description={formatList(figureNames)}
								checked={hasCover}
								onCheckedChange={setHasCover}
							/>
						)}
						{isPdf && openTitles.length > 0 && (
							<Switch
								label="Alle open antwoorden achteraan"
								description={`${formatList(openTitles)}${answers.data ? describeAnswerSheets(sheetCount) : ''}`}
								checked={hasAnswerSheets}
								onCheckedChange={setHasAnswerSheets}
							/>
						)}
						<Switch
							label="Alleen het filter"
							description={describeFilterChoice(pages, filters)}
							checked={isFiltered && hasFilters}
							disabled={!hasFilters}
							onCheckedChange={setIsFiltered}
						/>
						<p className="survey-export-dialog-summary">{describeExport(format, pages, sheetCount?.sheets, results.data?.numbers.responses)}</p>
					</Column>
					{isPdf && (
						<Column
							span={{
								default: 12,
								tablet: 7,
							}}
						>
							<div
								className="survey-export-dialog-preview"
								data-colorset="secondary"
							>
								<QueryContent
									query={results}
									failedText="De resultaten zijn niet geladen."
								>
									{({ numbers, resultPages }) => (
										<SurveyReport
											survey={survey}
											pages={pages}
											numbers={numbers}
											items={resultPages}
											filteredText={filteredText}
											hasCover={hasCover}
											answers={answers.data}
											hasAnswerSheets={hasAnswerSheets}
											variant="preview"
											onSheetCountChange={setSheetCount}
										/>
									)}
								</QueryContent>
							</div>
						</Column>
					)}
				</Columns>
			</Modal>

			{isPrinting && results.data && (
				<PrintSheet onDone={() => setIsPrinting(false)}>
					<SurveyReport
						survey={survey}
						pages={pages}
						numbers={results.data.numbers}
						items={results.data.resultPages}
						filteredText={filteredText}
						hasCover={hasCover}
						answers={answers.data}
						hasAnswerSheets={hasAnswerSheets}
					/>
				</PrintSheet>
			)}
		</>
	);
};

export default SurveyExportDialog;
