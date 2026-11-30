'use client';

import { useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';

import { getSupabase } from '@/lib/supabase';
import { isSurveyOpen } from '@/lib/surveyStatus';
import Button from '@/materials/basics/Button/Button';
import Interactive from '@/materials/basics/Interactive/Interactive';
import Media from '@/materials/basics/Media/Media';
import Progress from '@/materials/basics/Progress/Progress';
import Modal from '@/materials/components/Modal/Modal';
import EmptyState from '@/materials/dashboard/EmptyState/EmptyState';
import InlineError from '@/materials/dashboard/InlineError/InlineError';
import Field from '@/materials/forms/Field/Field';
import RadioGroup from '@/materials/forms/RadioGroup/RadioGroup';
import TextInput from '@/materials/forms/TextInput/TextInput';
import type { Database } from '@/types/database.types';

import type { QuestionAnswer } from './QuestionStep';
import QuestionStep, { isAnswered } from './QuestionStep';

import './SurveyFill.scss';

// The page a survey is filled in on, at /e/?id=: the link the editors share and the push both lead here. Anyone can
// fill it in, also without an account: first how (fully anonymous, with a typed Discord name, or logged in), then one
// question at a time. Logged in, a member can come back to change or remove their answers.

type SurveyQuestion = Database['public']['Tables']['survey_questions']['Row'];
type FillMode = Database['public']['Enums']['survey_fill_mode'];

// The columns a visitor may read of a survey: the fill-in page needs no more.
type PublicSurvey = {
	id: number;
	title: string;
	status: Database['public']['Enums']['survey_status'];
	fill_modes: FillMode[];
	closes_on: string;
};

// The signed-in member, when there is one: who they are and the Discord name to start the field with.
type SignedInMember = {
	id: number;
	discordHandle: string | null;
	name: string;
};

type SurveyFillData = {
	survey: PublicSurvey;
	questions: SurveyQuestion[];
	member?: SignedInMember;
	// Whether this member already took part, whichever way.
	hasAnswered: boolean;
	// The member's own linked answers (account mode), to change or remove; empty when there are none.
	ownAnswers: Map<number, QuestionAnswer>;
};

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

const FILL_CHOICES: {
	mode: FillMode;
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

// A stored answer back in the shape the page keeps (see QuestionAnswer).
const buildAnswer = (question: SurveyQuestion, stored: Database['public']['Tables']['survey_answers']['Row']): QuestionAnswer => {
	if (stored.choices) {
		return question.kind === 'single' ? stored.choices[0] ?? 0 : stored.choices;
	}

	return stored.rating ?? stored.text_answer ?? '';
};

// Everything the page needs: the survey and its questions, and for a signed-in member whether they answered and their
// own linked answers. RLS gives a visitor only a sent survey; the editor of a concept also sees it, as a preview.
const loadFill = async (surveyId: number): Promise<SurveyFillData | undefined> => {
	const supabase = getSupabase();
	const [survey, questions, session] = await Promise.all([
		supabase.from('surveys').select('id, title, status, fill_modes, closes_on').eq('id', surveyId).maybeSingle(),
		supabase.from('survey_questions').select('*').eq('survey_id', surveyId).order('position').order('id'),
		supabase.auth.getSession(),
	]);

	if (survey.error || questions.error) {
		throw survey.error ?? questions.error;
	}

	if (!survey.data) {
		return undefined;
	}

	const loaded: SurveyFillData = {
		survey: survey.data,
		questions: questions.data,
		hasAnswered: false,
		ownAnswers: new Map(),
	};
	const userId = session.data.session?.user.id;

	if (!userId) {
		return loaded;
	}

	const member = await supabase
		.from('members')
		.select('id, discord_handle, discord_name')
		.eq('auth_user_id', userId)
		.maybeSingle();

	if (member.error) {
		throw member.error;
	}

	if (!member.data) {
		return loaded;
	}

	loaded.member = {
		id: member.data.id,
		discordHandle: member.data.discord_handle,
		name: member.data.discord_name,
	};

	const [participation, ownResponse] = await Promise.all([
		supabase.from('survey_participants').select('survey_id').eq('survey_id', surveyId).maybeSingle(),
		supabase.from('survey_responses').select('id').eq('survey_id', surveyId).eq('member_id', member.data.id).maybeSingle(),
	]);

	if (participation.error || ownResponse.error) {
		throw participation.error ?? ownResponse.error;
	}

	loaded.hasAnswered = participation.data !== null;

	if (ownResponse.data) {
		const stored = await supabase.from('survey_answers').select('*').eq('response_id', ownResponse.data.id);

		if (stored.error) {
			throw stored.error;
		}

		for (const answer of stored.data) {
			const question = questions.data.find((each) => each.id === answer.question_id);

			if (question) {
				loaded.ownAnswers.set(question.id, buildAnswer(question, answer));
			}
		}
	}

	return loaded;
};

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

				// A concept opens too, as the editor's preview; only a sent survey can be closed.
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

		const { error } = await getSupabase().rpc('submit_survey_response', {
			target_survey: loaded.survey.id,
			fill_mode: mode,
			answers: Object.fromEntries(answers),
			discord_name: mode === 'discord_name' ? discordName : undefined,
		});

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
		const { error } = await getSupabase().rpc('delete_my_survey_response', { target_survey: surveyId });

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
	const choices = FILL_CHOICES.filter((choice) => survey?.fill_modes.includes(choice.mode));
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
			{/* React puts <title> and <meta> in the page's <head>. A page that runs in the browser cannot set them the
			Next.js way (metadata), and a survey's title is only known once it is loaded. */}
			<title>{`${survey?.title ?? 'Enquête'} · Dutch Anime Community`}</title>
			<meta
				name="robots"
				content="noindex"
			/>

			<Interactive
				url="/"
				className="survey-fill-brand"
			>
				<Media
					variant="plain"
					src="/media/dac-logo.svg"
					alt=""
					size={40}
					ratio="1by1"
					className="survey-fill-logo"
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
								className="survey-fill-amelia"
							/>
							<p className="survey-fill-meta">{`Enquête · ${formatSurveyLength(questions.length)}`}</p>
							<h1 className="title is-h2">{survey.title}</h1>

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
										onValueChange={(value) => setMode(value as FillMode)}
										options={choices.map((choice) => ({
											value: choice.mode,
											label: choice.label,
											description: choice.description,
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

						{/* On a phone the buttons stay at the bottom of the screen, above the questions that scroll. */}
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
									url={`/login/?terug=${encodeURIComponent(`/e/?id=${survey.id}`)}`}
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
								className="survey-fill-progress"
							/>
							<p className="body is-small survey-fill-step">
								{[
									`Vraag ${step.index + 1} van ${questions.length}`,
									whoLine,
									question.is_required ? undefined : 'niet verplicht',
								].filter(Boolean).join(' · ')}
							</p>
							<h1
								id="survey-fill-question"
								className="title is-h3"
							>
								{question.title}
							</h1>
							<QuestionStep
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
				onOpenChange={setIsRemoving}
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
