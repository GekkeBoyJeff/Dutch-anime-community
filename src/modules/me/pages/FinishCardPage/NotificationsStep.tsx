// NotificationsStep is the last step of "Kaart afmaken": whether someone wants notifications on this device, with what
// DAC sends them for. Where a device cannot give them yet it says how, step by step: an iPhone or iPad in the browser
// gives them only to the app on the home screen, and a phone may refuse after a yes. Every answer ends the steps.

import { useState } from 'react';

import { PHONE_QUERY } from '@/design-system/breakpoints.mjs';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { isInstalledApp } from '@/lib/isInstalledApp';
import type { ButtonProps } from '@/materials/basics/Button/Button';
import Content from '@/materials/basics/Content/Content';
import Icon from '@/materials/basics/Icon/Icon';
import type { IconName } from '@/materials/basics/Icon/Icon';
import IconMark from '@/materials/basics/IconMark/IconMark';
import Card from '@/materials/components/Card/Card';
import type { PushDevice } from '@/modules/me/data/push';
import { tellPushResult, useSubscribeToPush } from '@/modules/me/data/push';

import FinishCardFrame from './FinishCardFrame';
import type { FinishCardFrameProps, FinishCardPosition } from './FinishCardFrame';

// Where the question stands: 'ask', before an answer; 'home_screen', an iPhone or iPad in the browser; 'blocked', after a
// yes that the phone or the browser refused; 'unsupported', a browser without notifications.
type NotificationsView = 'ask' | 'home_screen' | 'blocked' | 'unsupported';

// One thing to do, with the words to look for in bold (HTML) and the icon to look for.
type HowToStep = {
	text: string;
	icon?: IconName;
};

type NotificationsWords = {
	title: string;
	text: string;
	// The button that goes on without notifications.
	decline: string;
	// What to do on the device first. Defaults to nothing.
	howTo?: HowToStep[];
	// A line under the buttons. Defaults to none.
	note?: string;
};

// What DAC sends a notification for. Someone in the team is reminded of their blocks on the stand as well.
const buildReasons = (isInTeam: boolean): { text: string; icon: IconName }[] => [
	{
		text: 'Een nieuwe meetup, avond online of con',
		icon: 'calendar',
	},
	{
		text: isInTeam ? 'Een herinnering de dag ervoor, en voor je blok' : 'Een herinnering de dag ervoor',
		icon: 'clock',
	},
	{
		text: 'Een plek vrij op de wachtlijst',
		icon: 'list',
	},
	{
		text: 'Een enquête voor jou',
		icon: 'clipboard',
	},
];

const ASK_PHONE: NotificationsWords = {
	title: 'Wil je meldingen van DAC?',
	text: 'Als push op deze telefoon, alleen als je hier ja zegt. Je telefoon vraagt het daarna nog één keer.',
	decline: 'Nee, liever niet',
};

const ASK_COMPUTER: NotificationsWords = {
	...ASK_PHONE,
	text: 'Als melding van je browser op deze computer. Alleen als je hier ja zegt.',
	note: 'Je browser vraagt het daarna nog één keer. Aanpassen kan altijd onder Jij › Meldingen.',
};

// For whoever put DAC on their home screen for this question, and signed in there.
const ASK_BACK: NotificationsWords = {
	...ASK_PHONE,
	text: 'DAC staat nu op je beginscherm. Nog deze vraag, dan is je kaart af.',
};

const HOME_SCREEN: NotificationsWords = {
	title: 'Zet DAC eerst op je beginscherm',
	text: 'Op een iPhone kan DAC alleen meldingen sturen vanaf je beginscherm.',
	decline: 'Nee, liever geen meldingen',
	howTo: [
		{
			text: 'Tik onderaan op <strong>Deel</strong>',
			icon: 'share',
		},
		{
			text: 'Kies <strong>Zet op beginscherm</strong>',
			icon: 'square-plus',
		},
		{
			text: 'Open DAC vanaf je beginscherm en log daar één keer opnieuw in. Je gaat dan hier verder.',
		},
	],
};

const BLOCKED_PHONE: NotificationsWords = {
	title: 'Je telefoon houdt meldingen tegen',
	text: 'Je zei ja, maar je telefoon staat ze niet toe. Dat zet je in je instellingen.',
	decline: 'Verder zonder meldingen',
	howTo: [
		{
			text: 'Open <strong>Instellingen</strong> › <strong>Meldingen</strong>',
			icon: 'settings',
		},
		{
			text: 'Kies <strong>DAC</strong> en zet <strong>Sta meldingen toe</strong> aan',
		},
	],
};

const BLOCKED_COMPUTER: NotificationsWords = {
	title: 'Je browser houdt meldingen tegen',
	text: 'Je zei ja, maar je browser staat ze niet toe. Klik op het slotje naast het webadres en zet Meldingen aan.',
	decline: 'Verder zonder meldingen',
};

const UNSUPPORTED: NotificationsWords = {
	title: 'Deze browser heeft geen meldingen',
	text: 'Wil je ze wel? Open DAC in een andere browser en zet ze aan onder Jij › Meldingen.',
	decline: 'Verder zonder meldingen',
};

const getView = (device: PushDevice, isBlocked: boolean): NotificationsView => {
	if (isBlocked) {
		return 'blocked';
	}

	return device === 'home_screen' || device === 'unsupported' ? device : 'ask';
};

const getWords = (view: NotificationsView, isPhone: boolean, isBack: boolean): NotificationsWords => {
	if (view === 'home_screen') {
		return HOME_SCREEN;
	}

	if (view === 'unsupported') {
		return UNSUPPORTED;
	}

	if (view === 'blocked') {
		return isPhone ? BLOCKED_PHONE : BLOCKED_COMPUTER;
	}

	if (isBack) {
		return ASK_BACK;
	}

	return isPhone ? ASK_PHONE : ASK_COMPUTER;
};

const getExample = (view: NotificationsView, isInTeam: boolean): FinishCardFrameProps['example'] => {
	if (view === 'home_screen') {
		return 'share-menu';
	}

	if (view === 'blocked') {
		return 'phone-settings';
	}

	return isInTeam ? 'team-notifications' : 'member-notifications';
};

export type NotificationsStepProps = {
	// What every step has alike: the card, where they are in the steps and the way back.
	frame: Pick<FinishCardFrameProps, 'card' | 'caption' | 'backUrl' | 'canLeave'> & { position: FinishCardPosition };
	// Whether this phone or browser gets notifications.
	device: PushDevice;
	// Whether this is someone in the team: they also hear from the stand.
	isInTeam: boolean;
	// Whether the page opened on this step by itself, as after signing in.
	isOpenedHere: boolean;
	// Whether the answer is being saved.
	isSaving: boolean;
	// Called with every answer, also a no.
	onAnswer: () => void;
};

const NotificationsStep = ({
	frame,
	device,
	isInTeam,
	isOpenedHere,
	isSaving,
	onAnswer,
}: NotificationsStepProps) => {
	const isPhone = useMediaQuery(PHONE_QUERY);
	// Whether the phone or the browser refused notifications after a yes.
	const [isBlocked, setIsBlocked] = useState(false);
	const subscribe = useSubscribeToPush((result) => {
		if (result === 'subscribed') {
			onAnswer();
		} else if (result === 'denied') {
			setIsBlocked(true);
		} else {
			tellPushResult(result);
		}
	});
	const view = getView(device, isBlocked);
	// From the app on the home screen, back for this question alone.
	const isBack = view === 'ask' && isOpenedHere && isInstalledApp();
	const words = getWords(view, isPhone, isBack);
	const isYesSaving = isSaving && subscribe.data === 'subscribed';
	const yesButtons: ButtonProps[] = view === 'ask' || view === 'blocked'
		? [{
			value: view === 'ask' ? 'Ja, meldingen toestaan' : 'Opnieuw proberen',
			icon: view === 'ask' ? 'bell' : 'rotate',
			iconPosition: 'start',
			isPending: subscribe.isPending || isYesSaving,
			onClick: () => subscribe.mutate(),
		}]
		: [];

	return (
		<FinishCardFrame
			{...frame}
			position={{
				...frame.position,
				note: isBack ? 'welkom terug' : undefined,
			}}
			example={getExample(view, isInTeam)}
			title={words.title}
			text={words.text}
			note={words.note}
			actions={[
				...yesButtons,
				{
					variant: 'outline',
					value: words.decline,
					isPending: isSaving && !isYesSaving,
					onClick: onAnswer,
				},
			]}
		>
			{view === 'ask' && (
				<Card
					variant="filled"
					title="Je krijgt een melding bij"
				>
					<ul>
						{buildReasons(isInTeam).map((reason) => (
							<li
								key={reason.text}
								className="body is-small finish-card-reason"
							>
								<Icon name={reason.icon} />
								{reason.text}
							</li>
						))}
					</ul>
				</Card>
			)}
			{words.howTo && (
				<Card variant="filled">
					<ol>
						{words.howTo.map((step, index) => (
							<li
								key={step.text}
								className="finish-card-how-to"
							>
								<IconMark
									value={index + 1}
									size="s"
								/>
								<Content
									value={step.text}
									className="body"
								/>
								{step.icon && <Icon name={step.icon} />}
							</li>
						))}
					</ol>
				</Card>
			)}
		</FinishCardFrame>
	);
};

export default NotificationsStep;
