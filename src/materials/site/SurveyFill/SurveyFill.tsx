import { useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';

import { loadFill, removeOwnSurveyResponse, submitSurveyResponse } from '@/data/surveys/surveyFill';
import type { SurveyFillData } from '@/data/surveys/surveyFill';
import { buildSurveyFillUrl } from '@/lib/surveys/buildSurveyUrls';
import { FILL_MODES } from '@/lib/surveys/fillModes';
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
import type { QuestionAnswer } from '@/materials/site/SurveyQuestionStep/SurveyQuestionStep';
import SurveyQuestionStep, { isAnswered } from '@/materials/site/SurveyQuestionStep/SurveyQuestionStep';
import type { Enums, Tables } from '@/types/database.types';

// SurveyFill is filling in one survey at /enquete/?id=: first how, then one question at a time. The editors share its
// link and the push leads here; anyone can fill it in, also without an account: fully anonymous, with a typed Discord
// name, or signed in. Signed in, a member can come back to change or remove their answers.

// The steps that show a message instead of the survey: it did not load, does not exist, is closed, was already
// answered, or was just sent.
type SurveyMessageName = 'failed' | 'missing' | 'closed' | 'already-answered' | 'done';

// Where the page is: loading, one of those messages, choosing how, or a question.
type SurveyStep =
	| { name: 'loading' }
	| { name: SurveyMessageName }
	| { name: 'choose' }
	| { name: 'question'; index: number };

type FillMode = Enums<'survey_fill_mode'>;

// "4 vragen · 2 minuten": half a minute per question, at least one, the same rule as the push.
const formatSurveyLength = (questionCount: number): string => {
	const minutes = Math.max(1, Math.ceil(questionCount / 2));
	const questionWords = questionCount === 1 ? '1 vraag' : `${questionCount} vragen`;
	const minuteWords = minutes === 1 ? '1 minuut' : `${minutes} minuten`;

	return `${questionWords} · ${minuteWords}`;
};

// The database's refusal of the answers in words: PT429 is the limit per internet address, 23505 a member who already
// answered.
const getSendErrorText = (code: string): string => {
	if (code === 'PT429') {
		return 'Er kwamen net te veel antwoorden van deze verbinding. Probeer het over een uur opnieuw.';
	}

	if (code === '23505') {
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
	// The survey, its questions, and the signed-in member with their own answers, as loaded.
	fill: SurveyFillData;
	mode: FillMode | undefined;
	onModeChange: (mode: FillMode) => void;
	discordName: string;
	onDiscordNameChange: (discordName: string) => void;
	onStart: () => void;
	onRemove: () => void;
};

// The first screen of a survey: its title and length, and how to fill it in; or, for a member who already did, the way
// to change or remove their answers.
const SurveyFillStart = ({
	fill,
	mode,
	onModeChange,
	discordName,
	onDiscordNameChange,
	onStart,
	onRemove,
}: SurveyFillStartProps) => {
	const { survey } = fill;
	const questionCount = fill.questions.length;
	const isPreview = survey.status === 'draft';
	const hasOwnAnswers = fill.ownAnswers.size > 0;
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

type SurveyFillQuestionProps = {
	question: Tables<'survey_questions'>;
	// Its place among the questions, from 0, and how many there are.
	index: number;
	count: number;
	whoLine: string;
	answer: QuestionAnswer | undefined;
	onAnswerChange: (answer: QuestionAnswer) => void;
	sendError: string | undefined;
	isNextDisabled: boolean;
	onBack: () => void;
	onNext: () => void;
};

// One question on its own screen: how far someone is, the question and its field, and "Vorige" and "Volgende" (or
// "Versturen" on the last one).
const SurveyFillQuestion = ({
	question,
	index,
	count,
	whoLine,
	answer,
	onAnswerChange,
	sendError,
	isNextDisabled,
	onBack,
	onNext,
}: SurveyFillQuestionProps) => (
	<>
		<div className="survey-fill-body">
			<Progress
				value={index + 1}
				max={count}
				ariaLabel={`Vraag ${index + 1} van ${count}`}
			/>
			<p className="body is-small survey-fill-step">
				{[
					`Vraag ${index + 1} van ${count}`,
					whoLine,
					question.is_required ? undefined : 'niet verplicht',
				].filter(Boolean).join(' · ')}
			</p>
			<SurveyQuestionStep
				question={question}
				answer={answer}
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
				// The last question sends the answers instead of going on.
				value={index === count - 1 ? 'Versturen' : 'Volgende'}
				disabled={isNextDisabled}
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
	const [loaded, setLoaded] = useState<SurveyFillData>();
	const [step, setStep] = useState<SurveyStep>({ name: 'loading' });
	const [mode, setMode] = useState<FillMode>();
	const [discordName, setDiscordName] = useState('');
	const [answers, setAnswers] = useState<Map<number, QuestionAnswer>>(new Map());
	const [sendError, setSendError] = useState<string>();
	const [isRemoving, setIsRemoving] = useState(false);

	const showSurvey = useCallback(() => {
		loadFill(surveyId)
			.then((result) => {
				if (!result) {
					setStep({ name: 'missing' });
					return;
				}

				setLoaded(result);
				setMode(result.survey.fill_modes[0]);
				setDiscordName(result.member?.discordHandle ?? '');
				setAnswers(new Map(result.ownAnswers));

				// A draft opens too, as the editor's preview; only a sent survey can be closed.
				if (result.survey.status !== 'draft' && !isSurveyOpen(result.survey)) {
					setStep({ name: 'closed' });
				} else if (result.hasAnswered && result.ownAnswers.size === 0) {
					setStep({ name: 'already-answered' });
				} else {
					setStep({ name: 'choose' });
				}
			})
			.catch(() => setStep({ name: 'failed' }));
	}, [surveyId]);

	useEffect(() => {
		showSurvey();
	}, [showSurvey]);

	const handleSend = async () => {
		if (!loaded || !mode) {
			return;
		}

		setSendError(undefined);

		const { error } = await submitSurveyResponse(
			loaded.survey.id,
			mode,
			Object.fromEntries(answers),
			mode === 'discord_name' ? discordName : undefined,
		);

		if (!error) {
			setStep({ name: 'done' });
			return;
		}

		setSendError(getSendErrorText(error.code));
	};

	const handleRemove = async () => {
		const { error } = await removeOwnSurveyResponse(surveyId);

		setIsRemoving(false);

		if (error) {
			setSendError('Weghalen lukte niet. Probeer het opnieuw.');
			return;
		}

		showSurvey();
	};

	if (step.name === 'loading') {
		return <main className="survey-fill" />;
	}

	const survey = loaded?.survey;
	const questions = loaded?.questions ?? [];
	const isPreview = survey?.status === 'draft';
	const question = step.name === 'question' ? questions[step.index] : undefined;
	const isLastQuestion = step.name === 'question' && step.index === questions.length - 1;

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
				{step.name !== 'choose' && step.name !== 'question' && (
					<SurveyFillMessage
						step={step.name}
						mode={mode}
						onRetry={showSurvey}
					/>
				)}

				{step.name === 'choose' && loaded && (
					<SurveyFillStart
						fill={loaded}
						mode={mode}
						onModeChange={setMode}
						discordName={discordName}
						onDiscordNameChange={setDiscordName}
						onStart={() => setStep({
							name: 'question',
							index: 0,
						})}
						onRemove={() => setIsRemoving(true)}
					/>
				)}

				{step.name === 'question' && question && (
					<SurveyFillQuestion
						question={question}
						index={step.index}
						count={questions.length}
						whoLine={getWhoLine(mode, discordName, loaded?.member?.name)}
						answer={answers.get(question.id)}
						onAnswerChange={(answer) => setAnswers(new Map(answers).set(question.id, answer))}
						sendError={sendError}
						isNextDisabled={(question.is_required && !isAnswered(answers.get(question.id))) || (isLastQuestion && isPreview)}
						onBack={() => setStep(step.index === 0
							? { name: 'choose' }
							: {
								name: 'question',
								index: step.index - 1,
							})}
						onNext={() => (isLastQuestion
							? handleSend()
							: setStep({
								name: 'question',
								index: step.index + 1,
							}))}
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
				onConfirm={handleRemove}
			/>
		</main>
	);
};

export default SurveyFill;
