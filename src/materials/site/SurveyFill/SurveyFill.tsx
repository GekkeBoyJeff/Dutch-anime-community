import { useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';

import { loadFill, removeOwnSurveyResponse, submitSurveyResponse } from '@/data/surveys/surveyFill';
import type { SurveyFillData } from '@/data/surveys/surveyFill';
import { buildSurveyFillUrl } from '@/lib/surveys/buildSurveyUrls';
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
import type { Enums } from '@/types/database.types';

// The page a survey is filled in on, at /enquete/?id=: the link the editors share and the push both lead here. Anyone can
// fill it in, also without an account: first how (fully anonymous, with a typed Discord name, or logged in), then one
// question at a time. Logged in, a member can come back to change or remove their answers.

// Where the page is: loading, a reason it cannot be filled in, choosing how, a question, or done.
type SurveyStep =
	| { name: 'loading' }
	| { name: 'failed' }
	| { name: 'missing' }
	| { name: 'closed' }
	| { name: 'already-answered' }
	| { name: 'choose' }
	| { name: 'question'; index: number }
	| { name: 'done' };

const FILL_MODES: {
	mode: Enums<'survey_fill_mode'>;
	label: string;
	description: string;
}[] = [
	{
		mode: 'anonymous',
		label: 'Helemaal anoniem',
		description: 'Niemand ziet wie je bent, ook de redactie niet',
	},
	{
		mode: 'discord_name',
		label: 'Met je Discord-naam',
		description: 'Je antwoorden staan op die naam',
	},
	{
		mode: 'account',
		label: 'Inloggen',
		description: 'Je kunt je antwoorden later aanpassen of weghalen',
	},
];

// "4 vragen · 2 minuten": half a minute per question, at least one, the same rule as the push.
const formatSurveyLength = (questionCount: number): string => {
	const minutes = Math.max(1, Math.ceil(questionCount / 2));

	return `${questionCount === 1 ? '1 vraag' : `${questionCount} vragen`} · ${minutes === 1 ? '1 minuut' : `${minutes} minuten`}`;
};

// The database decides what counts: it refuses a closed survey, a second answer from a member, and too many answers
// from one internet address. This page only words its refusal.
const SurveyFill = () => {
	const searchParams = useSearchParams();
	const surveyId = Number(searchParams.get('id'));
	const [loaded, setLoaded] = useState<SurveyFillData>();
	const [step, setStep] = useState<SurveyStep>({ name: 'loading' });
	const [mode, setMode] = useState<Enums<'survey_fill_mode'>>();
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

		// PT429 is the limit per internet address, 23505 a member who already answered.
		if (error.code === 'PT429') {
			setSendError('Er kwamen net te veel antwoorden van deze verbinding. Probeer het over een uur opnieuw.');
		} else if (error.code === '23505') {
			setSendError('Je hebt deze enquête al ingevuld.');
		} else {
			setSendError('Versturen lukte niet. Probeer het opnieuw.');
		}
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
	const member = loaded?.member;
	const isPreview = survey?.status === 'draft';
	const offeredModes = FILL_MODES.filter((fillMode) => survey?.fill_modes.includes(fillMode.mode));
	const isSignInNeeded = mode === 'account' && !member;
	const hasOwnAnswers = (loaded?.ownAnswers.size ?? 0) > 0;
	const question = step.name === 'question' ? questions[step.index] : undefined;
	const isLastQuestion = step.name === 'question' && step.index === questions.length - 1;
	let whoLine = 'anoniem';

	if (mode === 'discord_name') {
		whoLine = `als ${discordName.trim()}`;
	} else if (mode === 'account') {
		whoLine = `als ${member?.name ?? ''}`;
	}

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
				{step.name === 'failed' && (
					<InlineError
						text="De enquête is niet geladen."
						onRetry={showSurvey}
					/>
				)}

				{step.name === 'missing' && (
					<EmptyState
						size="page"
						amelia="peeking"
						text="Deze enquête bestaat niet (meer)."
					/>
				)}

				{step.name === 'closed' && (
					<EmptyState
						size="page"
						amelia="peeking"
						title="Deze enquête is gesloten"
						text="Er komen geen antwoorden meer bij. Bedankt voor je interesse."
					/>
				)}

				{step.name === 'already-answered' && (
					<EmptyState
						size="page"
						amelia="peeking"
						title="Je hebt hem al ingevuld"
						text="Iedereen vult een enquête één keer in. Bedankt!"
					/>
				)}

				{step.name === 'done' && (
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
				)}

				{step.name === 'choose' && survey && (
					<>
						<div className="survey-fill-body">
							<Media
								variant="plain"
								src="/media/amelia-gluurt.webp"
								alt=""
								size={120}
								ratio="1by1"
							/>
							<p className="survey-fill-meta">{`Enquête · ${formatSurveyLength(questions.length)}`}</p>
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
										onValueChange={(value) => setMode(value as Enums<'survey_fill_mode'>)}
										items={offeredModes.map((fillMode) => ({
											value: fillMode.mode,
											label: fillMode.label,
											description: fillMode.description,
										}))}
									/>
									{mode === 'discord_name' && (
										<Field label="Je Discord-naam">
											<TextInput
												required
												maxLength={100}
												autoComplete="username"
												value={discordName}
												onChange={(change) => setDiscordName(change.target.value)}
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
										onClick={() => setIsRemoving(true)}
									/>
									<Button
										value="Antwoorden aanpassen"
										onClick={() => {
											setMode('account');
											setStep({
												name: 'question',
												index: 0,
											});
										}}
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
									disabled={questions.length === 0 || (mode === 'discord_name' && discordName.trim() === '')}
									onClick={() => setStep({
										name: 'question',
										index: 0,
									})}
								/>
							)}
						</div>
					</>
				)}

				{step.name === 'question' && question && (
					<>
						<div className="survey-fill-body">
							<Progress
								value={step.index + 1}
								max={questions.length}
								ariaLabel={`Vraag ${step.index + 1} van ${questions.length}`}
							/>
							<p className="body is-small survey-fill-step">
								{[
									`Vraag ${step.index + 1} van ${questions.length}`,
									whoLine,
									question.is_required ? undefined : 'niet verplicht',
								].filter(Boolean).join(' · ')}
							</p>
							<Title
								id="survey-fill-question"
								value={question.title}
								size={3}
								element="h1"
							/>
							<SurveyQuestionStep
								question={question}
								answer={answers.get(question.id)}
								onAnswerChange={(answer) => setAnswers(new Map(answers).set(question.id, answer))}
							/>
							{sendError && <p className="body is-small survey-fill-error">{sendError}</p>}
						</div>

						<div className="survey-fill-foot">
							<Button
								variant="outline"
								value="Vorige"
								onClick={() => setStep(step.index === 0
									? { name: 'choose' }
									: {
										name: 'question',
										index: step.index - 1,
									})}
							/>
							<Button
								value={isLastQuestion ? 'Versturen' : 'Volgende'}
								disabled={(question.is_required && !isAnswered(answers.get(question.id))) || (isLastQuestion && isPreview)}
								onClick={() => (isLastQuestion
									? handleSend()
									: setStep({
										name: 'question',
										index: step.index + 1,
									}))}
							/>
						</div>
					</>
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
