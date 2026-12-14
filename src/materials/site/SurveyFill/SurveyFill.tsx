'use client';

// SurveyFill is filling in one survey at /enquete/?id=: first how, then page by page, the pages an earlier answer skips
// left out. The editors share its link and the push leads here; anyone can fill it in, also without an account: fully
// anonymous, with a typed Discord name, or signed in. 'use client': it reads the address and loads in the browser,
// under a route the build renders.

import { useQuery } from '@tanstack/react-query';
import type { UseQueryResult } from '@tanstack/react-query';
import { useSearchParams } from 'next/navigation';
import { useState } from 'react';

import { surveyFillQuery, useRemoveOwnSurveyResponse, useSubmitSurveyResponse } from '@/data/surveys/surveyFill';
import type { SurveyFillData } from '@/data/surveys/surveyFill';
import { buildSurveyFillUrl } from '@/lib/surveys/buildSurveyUrls';
import { FILL_MODES } from '@/lib/surveys/fillModes';
import { findShownSurveyPages, isSurveyAnswerGiven } from '@/lib/surveys/findShownSurveyPages';
import type { StoredSurveyPage, SurveyAnswer, SurveyAnswers } from '@/lib/surveys/surveyPages';
import { isSurveyOpen } from '@/lib/surveys/surveyStatus';
import Button from '@/materials/basics/Button/Button';
import Interactive from '@/materials/basics/Interactive/Interactive';
import Media from '@/materials/basics/Media/Media';
import Progress from '@/materials/basics/Progress/Progress';
import Title from '@/materials/basics/Title/Title';
import EmptyState from '@/materials/components/EmptyState/EmptyState';
import InlineError from '@/materials/components/InlineError/InlineError';
import Modal from '@/materials/components/Modal/Modal';
import Field from '@/materials/forms/Field/Field';
import RadioGroup from '@/materials/forms/RadioGroup/RadioGroup';
import TextInput from '@/materials/forms/TextInput/TextInput';
import SurveyPageStep from '@/materials/site/SurveyPageStep/SurveyPageStep';
import type { Enums } from '@/types/database.types';

// The steps that show a message instead of the survey: it did not load, does not exist, is closed, was already
// answered, or was just sent.
type SurveyMessageName = 'failed' | 'missing' | 'closed' | 'already-answered' | 'done';

// How far the member is: choosing how, at a page (its place among the pages that show, from 0), or sent. The pages
// before it no longer change: a rule only looks at earlier pages, which the member left.
type SurveyProgress =
	| { name: 'choose' }
	| { name: 'page'; place: number }
	| { name: 'done' };

// Where the page is: loading, one of those messages, choosing how, or a page of the survey.
type SurveyStep =
	| { name: 'loading' }
	| { name: SurveyMessageName }
	| SurveyProgress;

type FillMode = Enums<'survey_fill_mode'>;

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

// The database's refusal of the answers in words: PT429 is the limit per internet address, 23505 a member who already
// answered. A failed connection has no code.
const getSendErrorText = (error: Error): string => {
	if ('code' in error && error.code === 'PT429') {
		return 'Er kwamen net te veel antwoorden van deze verbinding. Probeer het over een uur opnieuw.';
	}

	if ('code' in error && error.code === '23505') {
		return 'Je hebt deze enquête al ingevuld.';
	}

	return 'Versturen lukte niet. Probeer het opnieuw.';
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

// Where the page is, from the load and the member's progress. Once the member has started, what the survey said when it
// opened holds: the database checks again when they send.
const getSurveyStep = (fill: UseQueryResult<SurveyFillData | null>, progress: SurveyProgress): SurveyStep => {
	if (fill.isPending) {
		return { name: 'loading' };
	}

	if (fill.isError) {
		return { name: 'failed' };
	}

	if (!fill.data) {
		return { name: 'missing' };
	}

	if (progress.name !== 'choose') {
		return progress;
	}

	const { survey } = fill.data;

	// A draft opens too, as the editor's preview; only a sent survey can be closed.
	if (survey.status !== 'draft' && !isSurveyOpen(survey)) {
		return { name: 'closed' };
	}

	if (fill.data.hasAnswered && Object.keys(fill.data.ownAnswers).length === 0) {
		return { name: 'already-answered' };
	}

	return progress;
};

type SurveyFillMessageProps = {
	step: SurveyMessageName;
	mode: FillMode | undefined;
	onRetry: () => void;
};

// What the panel says when there is no survey to fill in: it did not load, does not exist, is closed, was already
// answered, or was just sent.
const SurveyFillMessage = ({
	step,
	mode,
	onRetry,
}: SurveyFillMessageProps) => {
	if (step === 'failed') {
		return (
			<InlineError
				text="De enquête is niet geladen."
				onRetry={onRetry}
			/>
		);
	}

	if (step === 'missing') {
		return (
			<EmptyState
				size="page"
				amelia="peeking"
				text="Deze enquête bestaat niet (meer)."
			/>
		);
	}

	if (step === 'closed') {
		return (
			<EmptyState
				size="page"
				amelia="peeking"
				title="Deze enquête is gesloten"
				text="Er komen geen antwoorden meer bij. Bedankt voor je interesse."
			/>
		);
	}

	if (step === 'already-answered') {
		return (
			<EmptyState
				size="page"
				amelia="peeking"
				title="Je hebt hem al ingevuld"
				text="Iedereen vult een enquête één keer in. Bedankt!"
			/>
		);
	}

	return (
		<EmptyState
			size="page"
			amelia="peeking"
			title="Bedankt!"
			text={mode === 'account'
				? 'Je antwoorden zijn opgeslagen. Via deze link kun je ze later nog aanpassen of weghalen.'
				: 'Je antwoorden zijn opgeslagen.'}
			action={{
				variant: 'outline',
				value: 'Naar de site',
				url: '/',
			}}
		/>
	);
};

type SurveyFillStartProps = {
	// The survey, its pages, and the signed-in member with their own answers, as loaded.
	fill: SurveyFillData;
	mode: FillMode | undefined;
	onModeChange: (mode: FillMode) => void;
	discordName: string;
	onDiscordNameChange: (discordName: string) => void;
	onStart: () => void;
	onRemove: () => void;
	// What went wrong with "Weghalen", shown under the note; none while it has not failed.
	removeError: string | undefined;
};

// The first screen of a survey: its title and length, and how to fill it in; or, for a signed-in member who already
// did, the way to come back and change or remove their answers.
const SurveyFillStart = ({
	fill,
	mode,
	onModeChange,
	discordName,
	onDiscordNameChange,
	onStart,
	onRemove,
	removeError,
}: SurveyFillStartProps) => {
	const { survey } = fill;
	// The follow-up questions only show after some answers, so they do not count, as in the push.
	const questionCount = fill.pages.flatMap((page) => page.questions).length;
	const isPreview = survey.status === 'draft';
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
		<div className="survey-fill-body">
			<Media
				variant="plain"
				src="/media/amelia-gluurt.webp"
				alt=""
				size={120}
				ratio="1by1"
			/>
			<p className="survey-fill-meta">{`Enquête · ${formatSurveyLength(questionCount)}`}</p>
			<Title
				value={survey.title}
				size={2}
				element="h1"
			/>

			{isPreview && (
				<p className="body is-small survey-fill-note">Voorbeeld: zo krijgen leden hem. Antwoorden worden niet opgeslagen.</p>
			)}

			{hasOwnAnswers && (
				<p className="body is-small survey-fill-note">Je hebt hem al ingevuld. Je kunt je antwoorden aanpassen of weghalen.</p>
			)}

			{removeError && <p className="body is-small survey-fill-error">{removeError}</p>}

			{!hasOwnAnswers && (
				<>
					<p
						id="survey-fill-how"
						className="body is-small"
					>
						Hoe vul je hem in?
					</p>
					<RadioGroup
						aria-labelledby="survey-fill-how"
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

		<div className="survey-fill-foot">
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

type SurveyFillStepProps = {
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
const SurveyFillStep = ({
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
}: SurveyFillStepProps) => (
	<>
		<div className="survey-fill-body">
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
			<p className="body is-small survey-fill-step">{`${unit} ${place} van ${count} · ${whoLine}`}</p>
			<SurveyPageStep
				page={page}
				answers={answers}
				choiceOrders={choiceOrders}
				onAnswerChange={onAnswerChange}
			/>
			{sendError && <p className="body is-small survey-fill-error">{sendError}</p>}
		</div>

		<div className="survey-fill-foot">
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

// The database decides what counts: it refuses a closed survey, a second answer from a member, and too many answers
// from one internet address. This page only words its refusal.
const SurveyFill = () => {
	const searchParams = useSearchParams();
	const surveyId = Number(searchParams.get('id'));
	const fill = useQuery(surveyFillQuery(surveyId));
	const loaded = fill.data;
	const [progress, setProgress] = useState<SurveyProgress>({ name: 'choose' });
	// What the member chose and typed, over the loaded survey: until they change it, the first way to fill it in, their
	// Discord handle and their own answers.
	const [modeDraft, setModeDraft] = useState<FillMode>();
	const [discordNameDraft, setDiscordNameDraft] = useState<string>();
	const [answersDraft, setAnswersDraft] = useState<SurveyAnswers>();
	// The order of the shuffled choices, made once when the member starts, so it holds as they go back and forth.
	const [choiceOrders, setChoiceOrders] = useState<Record<string, number[]>>();
	const [sendError, setSendError] = useState<string>();
	const [isRemoving, setIsRemoving] = useState(false);
	const submit = useSubmitSurveyResponse();
	const remove = useRemoveOwnSurveyResponse();
	const step = getSurveyStep(fill, progress);
	const mode = modeDraft ?? loaded?.survey.fill_modes[0];
	const discordName = discordNameDraft ?? loaded?.member?.discordHandle ?? '';
	const answers = answersDraft ?? loaded?.ownAnswers ?? {};
	const pages = loaded?.pages ?? [];
	// What shows with the answers so far, and so which pages: an answer can skip a later page or bring it back.
	const shown = findShownSurveyPages(pages, answers);
	const shownPageKeys = [...new Set(shown.map((row) => row.pageKey))];

	const handleSend = () => {
		if (!loaded || !mode) {
			return;
		}

		setSendError(undefined);
		submit.mutate({
			surveyId: loaded.survey.id,
			mode,
			answers,
			discordName: mode === 'discord_name' ? discordName : undefined,
		}, {
			onSuccess: () => setProgress({ name: 'done' }),
			onError: (error) => setSendError(getSendErrorText(error)),
		});
	};

	const handleRemove = () => {
		remove.mutate(surveyId, {
			onSuccess: () => {
				// The survey loads again without the removed answers, and what was chosen starts over from it.
				setModeDraft(undefined);
				setDiscordNameDraft(undefined);
				setAnswersDraft(undefined);
				fill.refetch();
			},
			onSettled: () => setIsRemoving(false),
		});
	};

	if (step.name === 'loading') {
		return <main className="survey-fill" />;
	}

	// A new page starts at its top, also after scrolling down through a long one.
	const goToPage = (nextPlace: number) => {
		window.scrollTo(0, 0);
		setProgress({
			name: 'page',
			place: nextPlace,
		});
	};

	const handleStart = () => {
		if (!choiceOrders) {
			setChoiceOrders(shuffleChoiceOrders(pages));
		}

		goToPage(0);
	};

	// A cleared answer leaves the question out, as a question nobody answered.
	const handleAnswerChange = (questionKey: string, answer: SurveyAnswer | undefined) => {
		const otherAnswers = Object.fromEntries(Object.entries(answers).filter(([key]) => key !== questionKey));

		setAnswersDraft(answer === undefined ? otherAnswers : {
			...otherAnswers,
			[questionKey]: answer,
		});
	};

	const survey = loaded?.survey;
	const isPreview = survey?.status === 'draft';
	const place = step.name === 'page' ? step.place : 0;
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

	return (
		<main className="survey-fill">
			<title>{`${survey?.title ?? 'Enquête'} · Dutch Anime Community`}</title>
			<meta
				name="robots"
				content="noindex"
			/>

			<Interactive url="/">
				<Media
					variant="plain"
					src="/media/dac-logo.svg"
					alt=""
					size={40}
					ratio="1by1"
				/>
				<span className="survey-fill-name">Dutch Anime Community</span>
			</Interactive>

			<div
				className="survey-fill-panel"
				data-colorset="white"
			>
				{step.name !== 'choose' && step.name !== 'page' && (
					<SurveyFillMessage
						step={step.name}
						mode={mode}
						onRetry={() => fill.refetch()}
					/>
				)}

				{step.name === 'choose' && loaded && (
					<SurveyFillStart
						fill={loaded}
						mode={mode}
						onModeChange={setModeDraft}
						discordName={discordName}
						onDiscordNameChange={setDiscordNameDraft}
						onStart={handleStart}
						onRemove={() => setIsRemoving(true)}
						removeError={remove.isError ? 'Weghalen lukte niet. Probeer het opnieuw.' : undefined}
					/>
				)}

				{step.name === 'page' && survey && page && (
					<SurveyFillStep
						title={survey.title}
						page={page}
						place={place + 1}
						count={shownPageKeys.length}
						unit={unit}
						whoLine={getWhoLine(mode, discordName, loaded?.member?.name)}
						answers={answers}
						choiceOrders={choiceOrders ?? {}}
						onAnswerChange={handleAnswerChange}
						sendError={sendError}
						isLast={isLastPage}
						isNextDisabled={isAnswerMissing || (isLastPage && isPreview)}
						isNextPending={isLastPage && submit.isPending}
						onBack={() => (place === 0 ? setProgress({ name: 'choose' }) : goToPage(place - 1))}
						onNext={() => (isLastPage ? handleSend() : goToPage(place + 1))}
					/>
				)}
			</div>

			<Modal
				open={isRemoving}
				onClose={() => setIsRemoving(false)}
				variant="danger"
				title="Je antwoorden weghalen?"
				text="Ze verdwijnen uit de resultaten. Zolang de enquête loopt, kun je hem opnieuw invullen."
				confirmLabel="Weghalen"
				isConfirmPending={remove.isPending}
				onConfirm={handleRemove}
			/>
		</main>
	);
};

export default SurveyFill;
