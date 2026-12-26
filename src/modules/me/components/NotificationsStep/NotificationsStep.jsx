import { useState } from 'react';

import { PHONE_QUERY } from '@/design-system/breakpoints.mjs';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { isInstalledApp } from '@/lib/isInstalledApp';
import Content from '@/materials/basics/Content/Content';
import Icon from '@/materials/basics/Icon/Icon';
import IconMark from '@/materials/basics/IconMark/IconMark';
import Card from '@/materials/components/Card/Card';
import FinishCardFrame from '@/modules/me/components/FinishCardFrame/FinishCardFrame';
import { rememberPushAnswer, tellPushResult, useSubscribeToPush } from '@/modules/me/data/push';

// What DAC sends a notification for. Someone in the team is reminded of their blocks on the stand as well.
const buildReasons = (isInTeam) => [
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
	{
		text: 'Nieuws van het team',
		icon: 'volume',
	},
];

// decline: The button that goes on without notifications.
// howTo: What to do on the device first, each step with the words to look for in bold (HTML) and the icon to look for.
//   Defaults to nothing.
// note: A line under the buttons.
const ASK_PHONE = {
	title: 'Wil je meldingen van DAC?',
	text: 'Als push op deze telefoon, alleen als je hier ja zegt. Je telefoon vraagt het daarna nog één keer.',
	decline: 'Nee, liever niet',
};

const ASK_COMPUTER = {
	...ASK_PHONE,
	text: 'Als melding van je browser op deze computer. Alleen als je hier ja zegt.',
	note: 'Je browser vraagt het daarna nog één keer. Aanpassen kan altijd onder Jij › Meldingen.',
};

// For whoever put DAC on their home screen for this question, and signed in there.
const ASK_BACK = {
	...ASK_PHONE,
	text: 'DAC staat nu op je beginscherm. Nog deze vraag, dan is je kaart af.',
};

const HOME_SCREEN = {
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

const BLOCKED_PHONE = {
	title: 'Je telefoon houdt meldingen tegen',
	text: 'Je zet ze aan in je instellingen.',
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

const BLOCKED_COMPUTER = {
	title: 'Je browser houdt meldingen tegen',
	text: 'Klik op het slotje naast het webadres en zet Meldingen aan.',
	decline: 'Verder zonder meldingen',
};

const UNSUPPORTED = {
	title: 'Deze browser heeft geen meldingen',
	text: 'Wil je ze wel? Open DAC in een andere browser en zet ze aan onder Jij › Meldingen.',
	decline: 'Verder zonder meldingen',
};

// Where the question stands: 'ask', before an answer; 'home_screen', an iPhone or iPad in the browser; 'blocked', when
// the phone or the browser blocks notifications, from before or after a yes here; 'unsupported', a browser without
// notifications.
const getView = (device, isBlocked) => {
	if (isBlocked || device === 'denied') {
		return 'blocked';
	}

	return device === 'home_screen' || device === 'unsupported' ? device : 'ask';
};

const getWords = (view, isPhone, isBack) => {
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

const getExample = (view, isInTeam) => {
	if (view === 'home_screen') {
		return 'share-menu';
	}

	if (view === 'blocked') {
		return 'phone-settings';
	}

	return isInTeam ? 'team-notifications' : 'member-notifications';
};

/**
 * NotificationsStep is the question whether someone wants notifications on this device, with what DAC sends them for:
 * the last step of "Kaart afmaken", and what the dashboard can open with (PushQuestion). Where a device cannot give
 * them yet it says how, step by step: an iPhone or iPad in the browser gives them only to the app on the home screen,
 * and a phone may block them, from before or after a yes. Every answer is kept on this device (rememberPushAnswer).
 */
const NotificationsStep = ({
	// What the frame shows around the question (FinishCardFrame): the card, and in "Kaart afmaken" where they are in the
	// steps and the way back.
	frame,
	// Whether this phone or browser gets notifications, a PushDevice of push.ts.
	device,
	// Whether this is someone in the team: they also hear from the stand.
	isInTeam,
	// Whether "Kaart afmaken" opened on this step by itself, as after signing in.
	isOpenedHere,
	// Whether the answer is being saved.
	isSaving,
	// Called with every answer, also a no or going on from a view that only explains, once it is kept on this device.
	onAnswer,
}) => {
	const isPhone = useMediaQuery(PHONE_QUERY);
	// Whether the phone or the browser refused notifications after a yes.
	const [isBlocked, setIsBlocked] = useState(false);

	const handleAnswer = () => {
		rememberPushAnswer();
		onAnswer();
	};

	const subscribe = useSubscribeToPush((result) => {
		if (result === 'subscribed') {
			handleAnswer();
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
	const yesButtons = view === 'ask' || view === 'blocked'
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
			className="notifications-step"
			position={frame.position && {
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
					onClick: handleAnswer,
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
								className="body is-small notifications-step-reason"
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
								className="notifications-step-how-to"
							>
								<IconMark
									value={index + 1}
									size={32}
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
