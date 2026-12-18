// SendSurveyDialog is "Enquête versturen" in a draft's editor: the survey, who gets a push, and the link to share
// yourself.

import { useState } from 'react';

import { formatDate } from '@/lib/formatDates';
import { describeFillModes } from '@/lib/surveys/fillModes';
import { describeSurveySize } from '@/lib/surveys/surveyPages';
import type { StoredSurveyPage } from '@/lib/surveys/surveyPages';
import Icon from '@/materials/basics/Icon/Icon';
import IconMark from '@/materials/basics/IconMark/IconMark';
import Modal from '@/materials/components/Modal/Modal';
import CopyLink from '@/materials/dashboard/CopyLink/CopyLink';
import RadioGroup from '@/materials/forms/RadioGroup/RadioGroup';
import type { RadioGroupOption } from '@/materials/forms/RadioGroup/RadioGroup';
import type { Database } from '@/types/database.types';

type SurveyAudience = Database['public']['Enums']['survey_audience'];
type SurveyFillMode = Database['public']['Enums']['survey_fill_mode'];

// One group that can get the push, as a card: its name ('Alle leden'), the line under it ('Iedereen', the con's name,
// '38 mensen') and its icon, with who it is to the database as its value ('everyone', 'scanned' and so on).
export type SendSurveyAudience = RadioGroupOption & {
	value: SurveyAudience;
};

export type SendSurveyDialogProps = {
	// The survey's title.
	title: string;
	// Its pages, for the line under the title: '6 vragen · 3 pagina’s'.
	pages: StoredSurveyPage[];
	// Who can get the push, as cards, in the order they show. The first is chosen when the dialog opens.
	items: SendSurveyAudience[];
	// The address of the fill-in page, to copy and share.
	url: string;
	// The ways it can be filled in, for the line under the link.
	fillModes: SurveyFillMode[];
	// The day it closes, as the surveys table holds it ('2026-11-30'); it closes at the end of that day.
	closesOn: string;
	// Whether the survey is being sent: "Versturen" shows a spinner then. Defaults to false.
	isPending?: boolean;
	// Called when it closes.
	onClose: () => void;
	// Called with who gets the push, when "Versturen" is pressed.
	onSend?: (audience: SurveyAudience) => void;
};

// After it is sent nobody can change it, so everyone answers the same questions. How many get the push nobody can know
// (only those with the dashboard as an app on their phone do), so the dialog says so instead of a number. "Niet
// versturen" keeps the survey as a draft. The page opens it by drawing it, with the groups it loaded for it.
const SendSurveyDialog = ({
	title,
	pages,
	items,
	url,
	fillModes,
	closesOn,
	isPending = false,
	onClose,
	onSend,
}: SendSurveyDialogProps) => {
	const [audience, setAudience] = useState(items[0]?.value);

	const handleConfirm = () => {
		if (audience) {
			onSend?.(audience);
		}
	};

	return (
		<Modal
			open
			onClose={onClose}
			title="Enquête versturen"
			text="Daarna kan hij niet meer veranderen: iedereen beantwoordt dezelfde vragen."
			confirmLabel="Versturen"
			cancelLabel="Niet versturen"
			isConfirmPending={isPending}
			onConfirm={handleConfirm}
			size="wide"
			className="send-survey-dialog"
		>
			<p className="send-survey-dialog-summary">
				<IconMark
					icon="list"
					size="s"
					tone="muted"
					shape="square"
				/>
				<span className="send-survey-dialog-text">
					<span className="body">{title}</span>
					<span className="body is-small">{describeSurveySize(pages)}</span>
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
					{`${describeFillModes(fillModes, 'phrase')}. Deel hem zelf, bijvoorbeeld in #aankondigingen of op de site.`}
				</p>
			</div>

			<p className="send-survey-dialog-closing body is-small">
				<Icon name="clock" />
				{`Sluit ${formatDate(closesOn, 'day')} om 23:59.`}
			</p>
		</Modal>
	);
};

export default SendSurveyDialog;
