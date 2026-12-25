import { PICTIONARY_URL } from '@/lib/urls/buildPictionaryUrls';
import type { ButtonProps } from '@/materials/basics/Button/Button';
import StatusBarFill from '@/materials/basics/StatusBarFill/StatusBarFill';
import type { TagProps } from '@/materials/basics/Tag/Tag';
import type { MenuItem } from '@/materials/components/Menu/Menu';
import ToolBar from '@/materials/dashboard/ToolBar/ToolBar';
import type { ToolBarClock } from '@/materials/dashboard/ToolBar/ToolBar';
import { ADD_TIME_BUTTON } from '@/modules/pictionary/lib/savedRound';

// What the "Publieksscherm" does now: 'closed' while no screen answers; 'connected' while one waits between rounds;
// 'chosen' while a round is chosen and the screen waits for its time to start; 'drawing' while it shows the drawing as
// it is made; 'answer' while it shows how the round ended.
export type PublicScreenStatus = 'closed' | 'connected' | 'chosen' | 'drawing' | 'answer';

// The pill for each status: green while a screen is ready, red while the audience sees the round, grey otherwise.
const SCREEN_PILLS: Record<PublicScreenStatus, TagProps> = {
	closed: {
		value: 'Publieksscherm niet verbonden',
		tone: 'expired',
	},
	connected: {
		value: 'Publieksscherm verbonden',
		tone: 'good',
	},
	chosen: {
		value: 'Publieksscherm wacht',
		tone: 'expired',
	},
	drawing: {
		value: 'Live op het publieksscherm',
		tone: 'red',
	},
	answer: {
		value: 'Het publiek ziet het antwoord',
		tone: 'red',
	},
};

// The round button at the start of the bar of the library and of one anime's hints: the way back to the game.
const BACK_TO_GAME: ButtonProps = {
	icon: 'arrow-left',
	ariaLabel: 'Terug naar het spel',
	url: PICTIONARY_URL,
};

export type PictionaryBarProps = {
	// The round button at the start, with its icon, its name for a screen reader and a url or an onClick: ← "Terug naar
	// het dashboard" on the stack, × "Ronde stoppen" in a round and × "Terug naar Anime Pictionary" on its result.
	// Defaults to ← "Terug naar het spel" (BACK_TO_GAME), as in the library and on the page of one anime's hints.
	action?: ButtonProps;
	// Whether a round is on screen, from choosing its hint to its result: the bar then leaves out the logo and the
	// app's name, and puts the settings and opening the "Publieksscherm" again under ⋯. Defaults to false.
	isRound?: boolean;
	// The round's clock, while the player draws on this screen.
	clock?: ToolBarClock;
	// Adds ADD_SECONDS to the round: "+ 30 sec" beside the clock, so only with a clock.
	onTimeAdd?: () => void;
	// What the "Publieksscherm" does now, for the pill (PublicScreenStatus).
	screenStatus: PublicScreenStatus;
	// Opens the "Publieksscherm", or brings it to the front: the pill off a round, an item under ⋯ in one. Defaults to
	// none.
	onScreenOpen?: () => void;
	// The address of the library of hints; without it the bar shows no link to it.
	libraryUrl?: string;
	// Opens the settings: a button off a round, an item under ⋯ in one. Defaults to none: off a round no button, as in
	// the library and on the page of one anime's hints, which have no round.
	onSettingsOpen?: () => void;
};

// The settings, and opening the "Publieksscherm" again, out of the way under ⋯ during a round.
const getRoundMenu = (onSettingsOpen?: () => void, onScreenOpen?: () => void): MenuItem[] => {
	const items: MenuItem[] = [
		{
			label: 'Instellingen',
			icon: 'sliders',
			onClick: onSettingsOpen,
		},
	];

	if (onScreenOpen) {
		items.push({
			label: 'Publieksscherm opnieuw openen',
			icon: 'monitor',
			onClick: onScreenOpen,
		});
	}

	return items;
};

// The round's clock, with "+ 30 sec" beside it while time can be added.
const attachTimeButton = (clock?: ToolBarClock, onTimeAdd?: () => void): ToolBarClock | undefined => {
	if (!clock || !onTimeAdd) {
		return clock;
	}

	return {
		...clock,
		action: {
			...ADD_TIME_BUTTON,
			onClick: onTimeAdd,
		},
	};
};

// The library and the settings, each when there is one, at the end of the bar off a round.
const getAppActions = (libraryUrl?: string, onSettingsOpen?: () => void): ButtonProps[] => {
	const actions: ButtonProps[] = [];

	if (libraryUrl) {
		actions.push({
			value: 'Bibliotheek',
			icon: 'book',
			iconPosition: 'start',
			ariaLabel: 'Bibliotheek',
			url: libraryUrl,
		});
	}

	if (onSettingsOpen) {
		actions.push({
			icon: 'sliders',
			ariaLabel: 'Instellingen',
			onClick: onSettingsOpen,
		});
	}

	return actions;
};

/**
 * PictionaryBar is the bar on top of Anime Pictionary (a ToolBar). Off a round it shows the way back, DAC's logo with
 * the app's name, a pill about the "Publieksscherm" that opens it, the link to the library (for whoever may change
 * "Apps") and the settings; in a round the button that stops it, the clock with "+ 30 sec", what the "Publieksscherm"
 * shows, and the settings under ⋯. In the library and on the page of one anime's hints the way back to the game, the
 * app's name and the pill. With it comes the strip behind a phone's status bar, as these screens have no
 * DashboardShell.
 */
const PictionaryBar = ({
	action = BACK_TO_GAME,
	isRound = false,
	clock,
	onTimeAdd,
	screenStatus,
	onScreenOpen,
	libraryUrl,
	onSettingsOpen,
}: PictionaryBarProps) => {
	const pill = SCREEN_PILLS[screenStatus];
	// Off a round the pill opens the "Publieksscherm"; its name says the state and what a tap does.
	const canOpenFromPill = onScreenOpen && !isRound;

	return (
		<>
			<StatusBarFill />
			<ToolBar
				action={action}
				title={isRound ? undefined : 'Anime Pictionary'}
				clock={attachTimeButton(clock, onTimeAdd)}
				tag={{
					...pill,
					look: 'control',
				}}
				tagAction={canOpenFromPill
					? {
						ariaLabel: `${pill.value}, openen`,
						onClick: onScreenOpen,
					}
					: undefined}
				actions={isRound ? [] : getAppActions(libraryUrl, onSettingsOpen)}
				menuItems={isRound ? getRoundMenu(onSettingsOpen, onScreenOpen) : undefined}
			/>
		</>
	);
};

export default PictionaryBar;
