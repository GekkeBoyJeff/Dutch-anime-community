'use client';

// SendSurveyDialog is "Enquête versturen", under "Inhoud" and after a con: the survey, who gets a push, and the link to
// share yourself. It runs in the browser ('use client': React code that also runs on the visitor's device) because it
// remembers which group you chose.

import { useState } from 'react';

import Icon from '@/materials/basics/Icon/Icon';
import type { IconName } from '@/materials/basics/Icon/Icon';
import Modal from '@/materials/components/Modal/Modal';
import CopyLink from '@/materials/dashboard/CopyLink/CopyLink';
import RadioGroup from '@/materials/forms/RadioGroup/RadioGroup';
import type { Database } from '@/types/database.types';

type SurveyAudience = Database['public']['Enums']['survey_audience'];
type SurveyFillMode = Database['public']['Enums']['survey_fill_mode'];

// One group that can get the push.
export type SendSurveyAudience = {
	// Who it is to the database: 'everyone', 'scanned' and so on.
	value: SurveyAudience;
	// The name on the card: 'Alle leden'.
	label: string;
	// The line under it: 'Iedereen', '10 mensen'.
	description: string;
	// The icon on the card.
	icon: IconName;
};

export type SendSurveyDialogProps = {
	// The survey's title.
	title: string;
	// How many questions it has, for the line under the title: '6 vragen'.
	questionCount: number;
	// Said after the number of questions: 'de vaste vragen na een con'. Defaults to none: only the number.
	questionsNote?: string;
	// Who can get the push, as cards. The first is chosen when the dialog opens.
	items: SendSurveyAudience[];
	// The address of the fill-in page, to copy and share.
	url: string;
	// The ways it can be filled in, for the line under the link.
	fillModes: SurveyFillMode[];
	// The day it closes, as the page that opens the dialog writes it: 'zondag 29 november' after a con, '30 november'
	// under "Inhoud".
	closingDay: string;
	// Whether the dialog is open.
	open: boolean;
	// Whether the survey is being sent: "Versturen" is off then. Defaults to false.
	isPending?: boolean;
	// Called with the new state when it opens or closes.
	onOpenChange: (open: boolean) => void;
	// Called with who gets the push, when "Versturen" is pressed.
	onSend?: (audience: SurveyAudience) => void;
};

// "a, b of c".
const OR_LIST_FORMAT = new Intl.ListFormat('nl-NL', { type: 'disjunction' });

// The ways a survey can be filled in, as the line under the link says them: "Anoniem, met je Discord-naam of na
// inloggen."
const describeWays = (fillModes: SurveyFillMode[]): string => {
	const ways: string[] = [];

	if (fillModes.includes('anonymous')) {
		ways.push('anoniem');
	}

	if (fillModes.includes('discord_name')) {
		ways.push('met je Discord-naam');
	}

	if (fillModes.includes('account')) {
		ways.push('na inloggen');
	}

	const sentence = OR_LIST_FORMAT.format(ways);

	return `${sentence.charAt(0).toUpperCase()}${sentence.slice(1)}.`;
};

// After it is sent nobody can change it, so everyone answers the same questions. How many get the push nobody can know
// (only those with the dashboard as an app on their phone do), so the dialog says so instead of a number. "Niet
// versturen" keeps the survey as a draft.
const SendSurveyDialog = ({
	title,
	questionCount,
	questionsNote,
	items,
	url,
	fillModes,
	closingDay,
	open,
	isPending = false,
	onOpenChange,
	onSend,
}: SendSurveyDialogProps) => {
	const [audience, setAudience] = useState(items[0]?.value);
	const questions = questionCount === 1 ? '1 vraag' : `${questionCount} vragen`;

	const handleConfirm = () => {
		if (audience) {
			onSend?.(audience);
		}
	};

	return (
		<Modal
			open={open}
			onOpenChange={onOpenChange}
			title="Enquête versturen"
			text="Daarna kan hij niet meer veranderen: iedereen beantwoordt dezelfde vragen."
			confirmLabel="Versturen"
			cancelLabel="Niet versturen"
			isConfirmDisabled={isPending}
			onConfirm={handleConfirm}
			size="wide"
			className="send-survey-dialog"
		>
			<p className="send-survey-dialog-summary">
				<span className="send-survey-dialog-icon">
					<Icon name="list" />
				</span>
				<span className="send-survey-dialog-text">
					<span className="body">{title}</span>
					<span className="body is-small">{questionsNote ? `${questions} · ${questionsNote}` : questions}</span>
				</span>
			</p>

			<div className="send-survey-dialog-part">
				<p className="send-survey-dialog-label">Een push naar</p>
				<RadioGroup
					ariaLabel="Een push naar"
					variant="card"
					columns={3}
					value={audience ?? ''}
					onValueChange={(value) => setAudience(value as SurveyAudience)}
					items={items}
				/>
				<p className="body is-small">
					Alleen wie het dashboard als app op de telefoon heeft, krijgt de push. Hoeveel dat er zijn, weten we niet.
				</p>
			</div>

			<div className="send-survey-dialog-part">
				<p className="send-survey-dialog-label">De link</p>
				<CopyLink url={url} />
				<p className="body is-small">
					{`${describeWays(fillModes)} Deel hem zelf, bijvoorbeeld in #aankondigingen of op de site.`}
				</p>
			</div>

			<p className="send-survey-dialog-closing body is-small">
				<Icon name="clock" />
				{`Sluit ${closingDay} om 23:59.`}
			</p>
		</Modal>
	);
};

export default SendSurveyDialog;
