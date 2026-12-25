'use client';

// 'use client': it reads the address and loads in the browser, under a route the build renders.

import { useQuery } from '@tanstack/react-query';
import type { UseQueryResult } from '@tanstack/react-query';
import { useSearchParams } from 'next/navigation';
import { useState } from 'react';

import { hasErrorCode } from '@/data/hasErrorCode';
import Interactive from '@/materials/basics/Interactive/Interactive';
import Media from '@/materials/basics/Media/Media';
import EmptyState from '@/materials/components/EmptyState/EmptyState';
import InlineError from '@/materials/components/InlineError/InlineError';
import Modal from '@/materials/components/Modal/Modal';
import SurveyForm from '@/modules/surveys/components/SurveyForm/SurveyForm';
import type { SurveyFormProgress } from '@/modules/surveys/components/SurveyForm/SurveyForm';
import type { SurveyFillData } from '@/modules/surveys/data/surveyFill';
import { surveyFillQuery, useRemoveOwnSurveyResponse, useSubmitSurveyResponse } from '@/modules/surveys/data/surveyFill';
import type { SurveyAnswers } from '@/modules/surveys/lib/surveyPages';
import { isSurveyOpen } from '@/modules/surveys/lib/surveyStatus';
import type { Enums } from '@/types/database.types';

// What the page says instead of the survey: it did not load, does not exist, is closed, was already answered, or was
// just sent.
type SurveyMessageName = 'failed' | 'missing' | 'closed' | 'already-answered' | 'sent';

// Where the member is: in the survey (SurveyForm), or past it once the answers were sent, in the way they chose.
type SurveyFillProgress =
	| SurveyFormProgress
	| { name: 'sent'; mode: Enums<'survey_fill_mode'> };

// The database's refusal of the answers in words: PT429 is the limit per internet address, 23505 a member who already
// answered. A failed connection has no code.
const getSendErrorText = (error: Error): string => {
	if (hasErrorCode(error, 'PT429')) {
		return 'Er kwamen net te veel antwoorden van deze verbinding. Probeer het over een uur opnieuw.';
	}

	if (hasErrorCode(error, '23505')) {
		return 'Je hebt deze enquête al ingevuld.';
	}

	return 'Versturen lukte niet. Probeer het opnieuw.';
};

// What the page says instead of the survey once it has loaded, or none. Once the member has started, what the survey
// said when it opened holds: the database checks again when they send.
const getSurveyMessage = (fill: UseQueryResult<SurveyFillData | null>, progress: SurveyFillProgress): SurveyMessageName | undefined => {
	if (fill.isError) {
		return 'failed';
	}

	if (!fill.data) {
		return 'missing';
	}

	if (progress.name === 'sent') {
		return 'sent';
	}

	if (progress.name === 'page') {
		return undefined;
	}

	if (!isSurveyOpen(fill.data.survey)) {
		return 'closed';
	}

	if (fill.data.hasAnswered && Object.keys(fill.data.ownAnswers).length === 0) {
		return 'already-answered';
	}

	return undefined;
};

type SurveyFillMessageProps = {
	message: SurveyMessageName;
	// How the answers were sent, which "Bedankt!" words; none before they are.
	mode: Enums<'survey_fill_mode'> | undefined;
	onRetry: () => void;
};

// What the panel says when there is no survey to fill in: it did not load, does not exist, is closed, was already
// answered, or was just sent.
const SurveyFillMessage = ({
	message,
	mode,
	onRetry,
}: SurveyFillMessageProps) => {
	if (message === 'failed') {
		return (
			<InlineError
				text="De enquête is niet geladen."
				onRetry={onRetry}
			/>
		);
	}

	if (message === 'missing') {
		return (
			<EmptyState
				size="page"
				amelia="peeking"
				text="Deze enquête bestaat niet (meer)."
			/>
		);
	}

	if (message === 'closed') {
		return (
			<EmptyState
				size="page"
				amelia="peeking"
				title="Deze enquête is gesloten"
				text="Er komen geen antwoorden meer bij. Bedankt voor je interesse."
			/>
		);
	}

	if (message === 'already-answered') {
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

/**
 * SurveyFill is the page of one sent survey at /enquete/?id=: the survey to fill in (SurveyForm), or what stands in its
 * way. The editors share its link and the push leads here; anyone can fill it in, also without an account: fully
 * anonymous, with a typed Discord name, or signed in. A signed-in member can come back to change or remove their
 * answers.
 *
 * The database decides what counts: it refuses a closed survey, a second answer from a member, and too many answers
 * from one internet address. This page only words its refusal.
 */
const SurveyFill = () => {
	const searchParams = useSearchParams();
	const surveyId = Number(searchParams.get('id'));
	const fill = useQuery(surveyFillQuery(surveyId));
	const loaded = fill.data;
	const [progress, setProgress] = useState<SurveyFillProgress>({ name: 'choose' });
	// The member's answers, over their own answers as loaded: until they change one, those.
	const [answersDraft, setAnswersDraft] = useState<SurveyAnswers>();
	const [sendError, setSendError] = useState<string>();
	const [isRemoving, setIsRemoving] = useState(false);
	const submit = useSubmitSurveyResponse();
	const remove = useRemoveOwnSurveyResponse();
	const answers = answersDraft ?? loaded?.ownAnswers ?? {};

	if (fill.isPending) {
		return <main className="survey-fill" />;
	}

	const message = getSurveyMessage(fill, progress);
	const sentMode = progress.name === 'sent' ? progress.mode : undefined;
	// Where the member is in the survey; none once it is sent.
	const formProgress = progress.name === 'sent' ? undefined : progress;

	// A new step starts at its top, also after scrolling down through a long page.
	const handleProgressChange = (nextProgress: SurveyFillProgress) => {
		window.scrollTo(0, 0);
		setProgress(nextProgress);
	};

	const handleSend = (mode: Enums<'survey_fill_mode'>, discordName: string | undefined) => {
		setSendError(undefined);
		submit.mutate({
			surveyId,
			mode,
			answers,
			discordName,
		}, {
			onSuccess: () => handleProgressChange({
				name: 'sent',
				mode,
			}),
			onError: (error) => setSendError(getSendErrorText(error)),
		});
	};

	const handleRemove = () => {
		remove.mutate(surveyId, {
			onSuccess: () => {
				setAnswersDraft(undefined);
				fill.refetch();
			},
			onSettled: () => setIsRemoving(false),
		});
	};

	return (
		<main className="survey-fill">
			<title>{`${loaded?.survey.title ?? 'Enquête'} · Dutch Anime Community`}</title>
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
				{message && (
					<SurveyFillMessage
						message={message}
						mode={sentMode}
						onRetry={() => fill.refetch()}
					/>
				)}

				{!message && loaded && formProgress && (
					<SurveyForm
						// The survey loads again after "Weghalen": the fill-in then starts over from what it holds now.
						key={fill.dataUpdatedAt}
						fill={loaded}
						progress={formProgress}
						onProgressChange={handleProgressChange}
						answers={answers}
						onAnswersChange={setAnswersDraft}
						onSend={handleSend}
						isPending={submit.isPending}
						sendError={sendError}
						onRemove={() => setIsRemoving(true)}
						removeError={remove.isError ? 'Weghalen lukte niet. Probeer het opnieuw.' : undefined}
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
