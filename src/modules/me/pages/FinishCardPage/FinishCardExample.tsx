import { classNames } from '@/lib/classNames';
import Icon from '@/materials/basics/Icon/Icon';
import type { IconName } from '@/materials/basics/Icon/Icon';
import Media from '@/materials/basics/Media/Media';

// What it shows: two notifications a member gets, or two someone in the team gets; the menu of Safari with "Zet op
// beginscherm"; or the settings of a phone with the switch of notifications.
type FinishCardExampleKind = 'member-notifications' | 'team-notifications' | 'share-menu' | 'phone-settings';

export type FinishCardExampleProps = {
	example: FinishCardExampleKind;
};

// A notification as a phone shows it.
type NotificationExample = {
	title: string;
	text: string;
	// How long ago it came: "nu".
	time: string;
};

const NOTIFICATIONS: Record<'member-notifications' | 'team-notifications', NotificationExample[]> = {
	'member-notifications': [
		{
			title: 'Spelletjesmiddag',
			text: 'Er is een plek vrij. Wil je hem? Je hebt tot 18:00.',
			time: 'nu',
		},
		{
			title: 'Morgen: Samen naar de bios',
			text: '14:30 bij Pathé Leiden. Je staat op de lijst.',
			time: '1 u',
		},
	],
	'team-notifications': [
		{
			title: 'Je blok begint over 30 minuten',
			text: 'Stand F12, Hal 7 · 10:00 – 12:00',
			time: 'nu',
		},
		{
			title: 'Je bent ingepland',
			text: 'Zondag 14:00 – 16:00 op de stand.',
			time: '1 u',
		},
	],
};

// The lines of Safari's menu around the one to press.
const SHARE_MENU: { label: string; icon: IconName; isChosen?: boolean }[] = [
	{
		label: 'Kopieer',
		icon: 'copy',
	},
	{
		label: 'Zet op beginscherm',
		icon: 'square-plus',
		isChosen: true,
	},
	{
		label: 'Voeg bladwijzer toe',
		icon: 'bookmark',
	},
];

// DAC's app icon, as a phone shows it.
const AppIcon = () => (
	<div className="finish-card-app">
		<Media
			variant="plain"
			src="/media/dac-logo.svg"
			alt=""
			ratio="1by1"
			size={28}
		/>
	</div>
);

/**
 * FinishCardExample is what stands on the stage in place of the card while "Kaart afmaken" asks about notifications:
 * two notifications as a phone shows them, or the menu of a phone with the line to press. It is a picture of something,
 * so a screen reader skips it: the words of the step say the same.
 */
const FinishCardExample = ({ example }: FinishCardExampleProps) => {
	if (example === 'share-menu') {
		return (
			<div
				className="finish-card-menu"
				aria-hidden="true"
			>
				{SHARE_MENU.map((line) => (
					<p
						key={line.label}
						className={classNames('body', 'finish-card-menu-line', line.isChosen && 'is-chosen')}
					>
						<Icon name={line.icon} />
						{line.label}
					</p>
				))}
			</div>
		);
	}

	if (example === 'phone-settings') {
		return (
			<div
				className="finish-card-menu"
				aria-hidden="true"
			>
				<div className="body finish-card-menu-line">
					<AppIcon />
					<strong>DAC</strong>
				</div>
				<p className="body finish-card-menu-line is-chosen">
					Sta meldingen toe
					<span className="finish-card-menu-switch" />
				</p>
			</div>
		);
	}

	return (
		<div
			className="finish-card-notifications"
			aria-hidden="true"
		>
			{NOTIFICATIONS[example].map((notification) => (
				<div
					key={notification.title}
					className="finish-card-notification"
				>
					<AppIcon />
					<div className="finish-card-notification-text">
						<p className="body is-caption finish-card-notification-head">
							<strong>DAC</strong>
							{notification.time}
						</p>
						<p className="body is-small finish-card-notification-title">{notification.title}</p>
						<p className="body is-small">{notification.text}</p>
					</div>
				</div>
			))}
		</div>
	);
};

export default FinishCardExample;
