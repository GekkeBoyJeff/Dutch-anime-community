import { useRouter } from 'next/navigation';
import { useState } from 'react';

import { buildSiteUrl } from '@/lib/buildSiteUrl';
import { formatDate } from '@/lib/formatDates';
import { notify } from '@/lib/notify';
import { buildSurveyFillUrl, buildSurveyPageUrl } from '@/lib/urls/buildSurveyUrls';
import Icon from '@/materials/basics/Icon/Icon';
import ListItem from '@/materials/components/ListItem/ListItem';
import Modal from '@/materials/components/Modal/Modal';
import CopyLink from '@/materials/dashboard/CopyLink/CopyLink';
import RadioGroup from '@/materials/forms/RadioGroup/RadioGroup';
import type { SendSurveyAudience } from '@/modules/surveys/data/surveys';
import { useSendSurvey } from '@/modules/surveys/data/surveys';
import { describeFillModes } from '@/modules/surveys/lib/fillModes';
import type { StoredSurveyPage } from '@/modules/surveys/lib/surveyPages';
import { describeSurveySize } from '@/modules/surveys/lib/surveyPages';
import type { Enums, Tables } from '@/types/database.types';

export type SendSurveyDialogProps = {
	// The draft: its title, its id for the link to its fill-in page, the ways it can be filled in, and the day it closes
	// ('2026-11-30'), at the end of that day.
	survey: Tables<'surveys'>;
	// Its pages as they are on screen, for the line under the title: '6 vragen · 3 pagina’s'.
	pages: StoredSurveyPage[];
	// Who can get the push, as cards, in the order they show. The first is chosen when the dialog opens.
	items: SendSurveyAudience[];
	// Whether the pages are being saved, which "Versturen" waits for: it shows a spinner then, as while it sends.
	isSaving: boolean;
	// Called when it closes without sending.
	onClose: () => void;
	// Saves what is on screen, and says whether it is saved.
	onFlush: () => Promise<boolean>;
};

/**
 * SendSurveyDialog is "Enquête versturen" in a draft's editor: the survey, who gets a push, and the link to share
 * yourself.
 *
 * After it is sent nobody can change it, so everyone answers the same questions. How many get the push nobody can know
 * (only those with the dashboard as an app on their phone do), so the dialog says so instead of a number. "Niet
 * versturen" keeps the survey as a draft. The page opens it by drawing it, with the groups it loaded for it.
 *
 * It sends the survey itself: send_survey() checks the saved pages, so "Versturen" saves what is on screen first, and
 * once sent the survey opens at its results.
 */
const SendSurveyDialog = ({
	survey,
	pages,
	items,
	isSaving,
	onClose,
	onFlush,
}: SendSurveyDialogProps) => {
	const router = useRouter();
	const send = useSendSurvey();
	const [audience, setAudience] = useState(items[0]?.value);
	// Whether "Versturen" is saving what is on screen (onFlush) before it sends: the button shows its spinner then too,
	// so a second press cannot send twice.
	const [isFlushing, setIsFlushing] = useState(false);

	// While it saves the pages and sends, the dialog stays open: closed, it would seem to stop the sending, while the
	// survey is sent all the same.
	const handleClose = () => {
		if (!isFlushing && !send.isPending) {
			onClose();
		}
	};

	const handleConfirm = async () => {
		if (!audience) {
			return;
		}

		setIsFlushing(true);
		const isSaved = await onFlush();
		setIsFlushing(false);

		if (!isSaved) {
			notify({
				title: 'Je laatste wijziging is niet opgeslagen. Probeer het opnieuw.',
				type: 'error',
			});
			return;
		}

		// Awaited, not a callback given to mutate(): the refresh after sending shows the survey as sent, so the page stops
		// drawing the editor and this dialog, often before the send has finished, and TanStack Query runs such a callback
		// only while its component is drawn.
		try {
			await send.mutateAsync({
				surveyId: survey.id,
				audience,
			});
		} catch {
			// useSendSurvey says in a toast that it was not sent; the dialog stays open to try again.
			return;
		}

		router.push(buildSurveyPageUrl(survey.id));
	};

	return (
		<Modal
			open
			onClose={handleClose}
			title="Enquête versturen"
			text="Daarna kan hij niet meer veranderen: iedereen beantwoordt dezelfde vragen."
			confirmLabel="Versturen"
			cancelLabel="Niet versturen"
			isConfirmPending={send.isPending || isSaving || isFlushing}
			onConfirm={handleConfirm}
			size="wide"
			className="send-survey-dialog"
		>
			<ul>
				<ListItem
					mark={{
						icon: 'list',
						tone: 'muted',
					}}
					title={survey.title}
					sub={describeSurveySize(pages)}
				/>
			</ul>

			<div className="send-survey-dialog-part">
				<p className="send-survey-dialog-label">Een push naar</p>
				<RadioGroup
					ariaLabel="Een push naar"
					variant="card"
					columns={3}
					value={audience ?? ''}
					onValueChange={(value) => setAudience(value as Enums<'survey_audience'>)}
					items={items}
				/>
				<p className="body is-small">
					Alleen wie het dashboard als app op de telefoon heeft, krijgt de push. Hoeveel dat er zijn, weten we niet.
				</p>
			</div>

			<div className="send-survey-dialog-part">
				<p className="send-survey-dialog-label">De link</p>
				<CopyLink url={buildSiteUrl(buildSurveyFillUrl(survey.id))} />
				<p className="body is-small">
					{`${describeFillModes(survey.fill_modes, 'phrase')}. Deel hem zelf, bijvoorbeeld in #aankondigingen of op de site.`}
				</p>
			</div>

			<p className="send-survey-dialog-closing body is-small">
				<Icon name="clock" />
				{`Sluit ${formatDate(survey.closes_on, 'day')} om 23:59.`}
			</p>
		</Modal>
	);
};

export default SendSurveyDialog;
