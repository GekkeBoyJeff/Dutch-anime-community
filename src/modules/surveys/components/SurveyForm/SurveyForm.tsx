// SurveyForm is one survey being filled in: first how, then its pages one by one with the pages an earlier answer skips
// left out, up to "Versturen". The page around it keeps where the member is and their answers, and decides what sending
// does and what follows: the survey page (SurveyFill) sends them to the database, "Doorlopen" in the editor keeps
// nothing.

import { useState } from 'react';

import { buildSurveyFillUrl } from '@/lib/urls/buildSurveyUrls';
import Button from '@/materials/basics/Button/Button';
import Media from '@/materials/basics/Media/Media';
import Progress from '@/materials/basics/Progress/Progress';
import Title from '@/materials/basics/Title/Title';
import Field from '@/materials/forms/Field/Field';
import RadioGroup from '@/materials/forms/RadioGroup/RadioGroup';
import TextInput from '@/materials/forms/TextInput/TextInput';
import SurveyPageStep from '@/modules/surveys/components/SurveyPageStep/SurveyPageStep';
import type { SurveyFillData } from '@/modules/surveys/data/surveyFill';
import { FILL_MODES } from '@/modules/surveys/lib/fillModes';
import { findShownSurveyPageKeys, findShownSurveyPages, isSurveyAnswerGiven } from '@/modules/surveys/lib/findShownSurveyPages';
import type { StoredSurveyPage, SurveyAnswer, SurveyAnswers } from '@/modules/surveys/lib/surveyPages';
import type { Enums } from '@/types/database.types';

// Where the member is: choosing how, or at a page (its place among the pages that show, from 0). The pages before it
// no longer change: a rule only looks at earlier pages, which the member left.
export type SurveyFormProgress =
	| { name: 'choose' }
	| { name: 'page'; place: number };

type FillMode = Enums<'survey_fill_mode'>;

export type SurveyFormProps = {
	// The survey with its pages, and the signed-in member with their own answers, when there is one.
	fill: SurveyFillData;
	// Where the member is.
	progress: SurveyFormProgress;
	// Called by "Beginnen", "Vorige" and "Volgende" with where the member goes next.
	onProgressChange: (progress: SurveyFormProgress) => void;
	// The answers so far, by question key.
	answers: SurveyAnswers;
	// Called with all the answers on every change; a cleared answer leaves its question out.
	onAnswersChange: (answers: SurveyAnswers) => void;
	// Called by "Versturen" on the last page that shows, with how it was filled in and, in discord_name mode, the typed
	// name. The page around it draws what follows.
	onSend: (mode: FillMode, discordName: string | undefined) => void;
	// Whether the answers are being sent: "Versturen" shows a spinner then. Defaults to false.
	isPending?: boolean;
	// Why sending went wrong, under the page. Defaults to none.
	sendError?: string;
	// Called by "Weghalen", which a signed-in member with answers of their own gets. Defaults to none.
	onRemove?: () => void;
	// Why "Weghalen" went wrong, under the note. Defaults to none.
	removeError?: string;
};

// "4 vragen · 2 minuten": half a minute per question, at least one, the same rule as the push.
const formatSurveyLength = (questionCount: number): string => {
	const minutes = Math.max(1, Math.ceil(questionCount / 2));
	const questionWords = questionCount === 1 ? '1 vraag' : `${questionCount} vragen`;
	const minuteWords = minutes === 1 ? '1 minuut' : `${minutes} minuten`;

	return `${questionWords} · ${minuteWords}`;
};

// For every question and follow-up question that shuffles its choices, the places of its items in a random order, each
// order as likely as any other. "Iets anders" is not among them: it always comes last.
const shuffleChoiceOrders = (pages: StoredSurveyPage[]): Record<string, number[]> => {
	const orders: Record<string, number[]> = {};
	const questions = pages.flatMap((page) => page.questions);
	const asked = questions.flatMap((question) => [question, ...question.followUps]);

	for (const question of asked) {
		if (question.isShuffled) {
			const ranked = question.items.map((_item, place) => ({
				place,
				rank: Math.random(),
			}));
			const sorted = ranked.toSorted((first, second) => first.rank - second.rank);

			orders[question.key] = sorted.map((entry) => entry.place);
		}
	}

	return orders;
};

// Who the answers are from, in the line above a question: "anoniem", "als <typed name>" or "als <member's name>".
const getWhoLine = (mode: FillMode | undefined, discordName: string, memberName: string | undefined): string => {
	if (mode === 'discord_name') {
		return `als ${discordName.trim()}`;
	}

	if (mode === 'account') {
		return `als ${memberName ?? ''}`;
	}

	return 'anoniem';
};

type SurveyFormStartProps = {
	// The survey, its pages, and the signed-in member with their own answers.
	fill: SurveyFillData;
	mode: FillMode | undefined;
	onModeChange: (mode: FillMode) => void;
	discordName: string;
	onDiscordNameChange: (discordName: string) => void;
	onStart: () => void;
	onRemove: (() => void) | undefined;
	// What went wrong with "Weghalen", shown under the note; none while it has not failed.
	removeError: string | undefined;
};

// The first screen of a survey: its title and length, and how to fill it in; or, for a signed-in member who already
// did, the way to come back and change or remove their answers.
const SurveyFormStart = ({
	fill,
	mode,
	onModeChange,
	discordName,
	onDiscordNameChange,
	onStart,
	onRemove,
	removeError,
}: SurveyFormStartProps) => {
	const { survey } = fill;
	// The follow-up questions only show after some answers, so they do not count, as in the push.
	const questionCount = fill.pages.flatMap((page) => page.questions).length;
	const hasOwnAnswers = Object.keys(fill.ownAnswers).length > 0;
	// The chosen way is signing in, and nobody is: the button leads to signing in first.
	const isSignInNeeded = mode === 'account' && !fill.member;

	// Changing their answers is always as the member who gave them.
	const handleEdit = () => {
		onModeChange('account');
		onStart();
	};

	return (
		<>
			<div className="survey-form-body">
				<Media
					variant="plain"
					src="/media/amelia-gluurt.webp"
					alt=""
					size={120}
					ratio="1by1"
				/>
				<p className="survey-form-meta">{`Enquête · ${formatSurveyLength(questionCount)}`}</p>
				<Title
					value={survey.title}
					size={2}
					element="h1"
				/>

				{hasOwnAnswers && (
					<p className="body is-small survey-form-note">Je hebt hem al ingevuld. Je kunt je antwoorden aanpassen of weghalen.</p>
				)}

				{removeError && <p className="body is-small survey-form-error">{removeError}</p>}

				{!hasOwnAnswers && (
					<>
						<p
							id="survey-form-how"
							className="body is-small"
						>
							Hoe vul je hem in?
						</p>
						<RadioGroup
							aria-labelledby="survey-form-how"
							variant="card"
							value={mode ?? ''}
							onValueChange={(value) => onModeChange(value as FillMode)}
							items={FILL_MODES.filter((fillMode) => survey.fill_modes.includes(fillMode.value))}
						/>
						{mode === 'discord_name' && (
							<Field label="Je Discord-naam">
								<TextInput
									required
									maxLength={100}
									autoComplete="username"
									value={discordName}
									onChange={(change) => onDiscordNameChange(change.target.value)}
								/>
							</Field>
						)}
					</>
				)}
			</div>

			<div className="survey-form-foot">
				{hasOwnAnswers && (
					<>
						<Button
							variant="outline"
							value="Weghalen"
							onClick={onRemove}
						/>
						<Button
							value="Antwoorden aanpassen"
							onClick={handleEdit}
						/>
					</>
				)}
				{!hasOwnAnswers && isSignInNeeded && (
					<Button
						value="Inloggen"
						url={`/login/?terug=${encodeURIComponent(buildSurveyFillUrl(survey.id))}`}
					/>
				)}
				{!hasOwnAnswers && !isSignInNeeded && (
					<Button
						value="Beginnen"
						disabled={questionCount === 0 || (mode === 'discord_name' && discordName.trim() === '')}
						onClick={onStart}
					/>
				)}
			</div>
		</>
	);
};

type SurveyFormStepProps = {
	// The survey's title, the page's heading for a screen reader.
	title: string;
	page: StoredSurveyPage;
	// How far someone is, as the line above the page says it ("Pagina 2 van 3", or "Vraag 2 van 4"): the page's place
	// among the pages that show, from 1, how many pages show, and what the line counts.
	place: number;
	count: number;
	unit: 'Pagina' | 'Vraag';
	whoLine: string;
	answers: SurveyAnswers;
	// The order of the shuffled choices, by question key (see SurveyPageStep).
	choiceOrders: Record<string, number[]>;
	onAnswerChange: (questionKey: string, answer: SurveyAnswer | undefined) => void;
	sendError: string | undefined;
	// Whether this is the last page that shows: it sends the answers instead of going on.
	isLast: boolean;
	isNextDisabled: boolean;
	// Whether the answers are being sent: "Versturen" shows a spinner then.
	isNextPending: boolean;
	onBack: () => void;
	onNext: () => void;
};

// One page of the survey on its own screen: how far someone is, the page's questions with their fields, and "Vorige"
// and "Volgende" (or "Versturen" on the last one).
const SurveyFormStep = ({
	title,
	page,
	place,
	count,
	unit,
	whoLine,
	answers,
	choiceOrders,
	onAnswerChange,
	sendError,
	isLast,
	isNextDisabled,
	isNextPending,
	onBack,
	onNext,
}: SurveyFormStepProps) => (
	<>
		<div className="survey-form-body">
			<Title
				value={title}
				element="h1"
				className="sr-only"
			/>
			<Progress
				value={place}
				max={count}
				ariaLabel={`${unit} ${place} van ${count}`}
			/>
			<p className="body is-small survey-form-step">{`${unit} ${place} van ${count} · ${whoLine}`}</p>
			<SurveyPageStep
				page={page}
				answers={answers}
				choiceOrders={choiceOrders}
				onAnswerChange={onAnswerChange}
			/>
			{sendError && <p className="body is-small survey-form-error">{sendError}</p>}
		</div>

		<div className="survey-form-foot">
			<Button
				variant="outline"
				value="Vorige"
				onClick={onBack}
			/>
			<Button
				value={isLast ? 'Versturen' : 'Volgende'}
				disabled={isNextDisabled}
				isPending={isNextPending}
				onClick={onNext}
			/>
		</div>
	</>
);

// How the member fills it in, the Discord name they type and the order of the shuffled choices stay here: the page
// around it gets them with "Versturen".
const SurveyForm = ({
	fill,
	progress,
	onProgressChange,
	answers,
	onAnswersChange,
	onSend,
	isPending = false,
	sendError,
	onRemove,
	removeError,
}: SurveyFormProps) => {
	// What the member chose and typed: until they change it, the first way to fill it in and their Discord handle.
	const [modeDraft, setModeDraft] = useState<FillMode>();
	const [discordNameDraft, setDiscordNameDraft] = useState<string>();
	// The order of the shuffled choices, made once when the member starts, so it holds as they go back and forth.
	const [choiceOrders, setChoiceOrders] = useState<Record<string, number[]>>();
	const { survey, pages } = fill;
	const mode = modeDraft ?? survey.fill_modes[0];
	const discordName = discordNameDraft ?? fill.member?.discordHandle ?? '';
	// What shows with the answers so far, and so which pages: an answer can skip a later page or bring it back.
	const shown = findShownSurveyPages(pages, answers);
	const shownPageKeys = findShownSurveyPageKeys(pages, answers);
	const place = progress.name === 'page' ? progress.place : 0;
	const page = pages.find((surveyPage) => surveyPage.key === shownPageKeys[place]);
	const isLastPage = place === shownPageKeys.length - 1;
	// Whether a required question on this page that showed, follow-up questions included, has no answer yet: what did
	// not show is not required.
	const isAnswerMissing = shown.some((row) => {
		const isOnPage = row.pageKey === page?.key;

		return isOnPage && row.question.isRequired && !isSurveyAnswerGiven(answers[row.question.key]);
	});
	// Every page holds one question: the line counts questions instead of pages.
	const unit = pages.every((surveyPage) => surveyPage.questions.length === 1) ? 'Vraag' : 'Pagina';

	const handleStart = () => {
		if (!choiceOrders) {
			setChoiceOrders(shuffleChoiceOrders(pages));
		}

		onProgressChange({
			name: 'page',
			place: 0,
		});
	};

	// A cleared answer leaves the question out, as a question nobody answered.
	const handleAnswerChange = (questionKey: string, answer: SurveyAnswer | undefined) => {
		const otherAnswers = Object.fromEntries(Object.entries(answers).filter(([key]) => key !== questionKey));

		onAnswersChange(answer === undefined ? otherAnswers : {
			...otherAnswers,
			[questionKey]: answer,
		});
	};

	const handleBack = () => {
		if (place === 0) {
			onProgressChange({ name: 'choose' });
			return;
		}

		onProgressChange({
			name: 'page',
			place: place - 1,
		});
	};

	const handleNext = () => {
		if (!isLastPage) {
			onProgressChange({
				name: 'page',
				place: place + 1,
			});
			return;
		}

		if (mode) {
			onSend(mode, mode === 'discord_name' ? discordName : undefined);
		}
	};

	return (
		<div className="survey-form">
			{progress.name === 'choose' && (
				<SurveyFormStart
					fill={fill}
					mode={mode}
					onModeChange={setModeDraft}
					discordName={discordName}
					onDiscordNameChange={setDiscordNameDraft}
					onStart={handleStart}
					onRemove={onRemove}
					removeError={removeError}
				/>
			)}

			{progress.name === 'page' && page && (
				<SurveyFormStep
					title={survey.title}
					page={page}
					place={place + 1}
					count={shownPageKeys.length}
					unit={unit}
					whoLine={getWhoLine(mode, discordName, fill.member?.name)}
					answers={answers}
					choiceOrders={choiceOrders ?? {}}
					onAnswerChange={handleAnswerChange}
					sendError={sendError}
					isLast={isLastPage}
					isNextDisabled={isAnswerMissing}
					isNextPending={isLastPage && isPending}
					onBack={handleBack}
					onNext={handleNext}
				/>
			)}
		</div>
	);
};

export default SurveyForm;
