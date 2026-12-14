'use client';

// ToolBar is the bar on top of a screen that covers the whole dashboard (Anime Pictionary, a camera such as "Kaart
// scannen"): a round button that leaves it, DAC's logo with the screen's name or the clock of what runs on it, a pill
// about its state and its own buttons, so every such screen's bar looks the same. Every control in it is as high as a
// finger's tap.

import { BELOW_DESKTOP_QUERY } from '@/design-system/breakpoints.mjs';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { classNames } from '@/lib/classNames';
import Button from '@/materials/basics/Button/Button';
import type { ButtonProps } from '@/materials/basics/Button/Button';
import Interactive from '@/materials/basics/Interactive/Interactive';
import Media from '@/materials/basics/Media/Media';
import Tag from '@/materials/basics/Tag/Tag';
import type { TagProps } from '@/materials/basics/Tag/Tag';
import Menu from '@/materials/components/Menu/Menu';
import type { MenuItem } from '@/materials/components/Menu/Menu';

// The clock of a screen that runs against the time, such as a round of Anime Pictionary.
export type ToolBarClock = {
	// The time as the clock shows it ("1:12").
	value: string;
	// How much of the time is left, from 1 (all of it) to 0; the ring before the time empties with it. Defaults to none:
	// an empty ring, before the time starts or while it has no limit.
	left?: number;
	// How the clock looks: 'waiting' in grey before the time starts, 'running' while it runs, and 'ending' in red in the
	// last seconds. Defaults to 'running'.
	tone?: 'waiting' | 'running' | 'ending';
	// A button beside the clock that changes it ("+ 30 sec"), with its words on every width. Defaults to none.
	action?: ButtonProps;
};

export type ToolBarProps = {
	// The round button at the start that leaves the screen or stops what runs on it ("Terug naar het dashboard",
	// "Sluiten", "Ronde stoppen"), with its icon and its name for a screen reader, and a url or an onClick. Its look is
	// always the bar's.
	action: ButtonProps;
	// The screen's name, beside DAC's logo ("Anime Pictionary"). Defaults to none: a screen in the middle of a task shows
	// only its controls.
	title?: string;
	// The clock of what runs on the screen, after the round button at the start. Defaults to none.
	clock?: ToolBarClock;
	// A pill about the screen's state ("Publieksscherm verbonden"): on a row under the bar below the computer width,
	// before the buttons at the end from there. Defaults to none.
	tag?: TagProps;
	// What tapping the pill does, which makes it a button: the click, and its name for a screen reader, which says the
	// state and what a tap does ("Publieksscherm verbonden, openen"). Defaults to none: the pill is only a label.
	tagAction?: {
		ariaLabel: string;
		onClick: () => void;
	};
	// The screen's own round buttons at the end, each with its icon and its name for a screen reader; their look is
	// always the bar's, and each of the bar's own round buttons fades and grows in when it is drawn. One with words of its
	// own (`value`) shows them from the computer width up ("Bibliotheek"). Defaults to none.
	actions?: ButtonProps[];
	// The actions under ⋯ at the very end, for what a screen in the middle of a task keeps out of the way
	// ("Instellingen"). Defaults to none.
	menuItems?: MenuItem[];
	// The address of DAC's logo. Defaults to the dark cut-out, for a light screen; a dark screen passes the light one
	// ('/media/dac-logo-cutout-white.svg').
	logoUrl?: string;
};

// The width of DAC's logo on a phone; an SVG, so the stylesheet sets its width from the tablet up.
const LOGO_SIZE = 26;

type ToolBarClockRingProps = {
	// How much of the time is left, from 1 to 0, or none for an empty ring.
	left?: number;
};

// The ring before the clock: a full track, and over it the time left as an arc that starts at the top. Its length is
// 1 (pathLength), so the time left is the arc's length as it is; with no time left there is no arc, as its round end
// would still draw a dot.
const ToolBarClockRing = ({ left }: ToolBarClockRingProps) => (
	<svg
		className="tool-bar-clock-ring"
		viewBox="0 0 36 36"
		aria-hidden="true"
	>
		<circle
			className="tool-bar-clock-track"
			cx="18"
			cy="18"
			r="14"
		/>
		{Boolean(left) && (
			<circle
				className="tool-bar-clock-left"
				cx="18"
				cy="18"
				r="14"
				pathLength={1}
				strokeDasharray={`${left} 1`}
				transform="rotate(-90 18 18)"
			/>
		)}
	</svg>
);

// Every button is the design system's control: white on a light screen, see-through on a dark one.
const ToolBar = ({
	action,
	title,
	clock,
	tag,
	tagAction,
	actions = [],
	menuItems,
	logoUrl = '/media/dac-logo-cutout.svg',
}: ToolBarProps) => {
	const isBelowDesktop = useMediaQuery(BELOW_DESKTOP_QUERY);

	return (
		<header className="tool-bar">
			<Button
				{...action}
				variant="secondary"
			/>
			<div className="tool-bar-start">
				{title && (
					<div className="tool-bar-name">
						<Media
							variant="plain"
							src={logoUrl}
							alt=""
							size={LOGO_SIZE}
							ratio="1by1"
							mode="fit"
						/>
						<span className="tool-bar-title">{title}</span>
					</div>
				)}
				{clock && (
					<span className={classNames('tool-bar-clock', `is-${clock.tone ?? 'running'}`)}>
						<ToolBarClockRing left={clock.left} />
						{clock.value}
					</span>
				)}
				{clock?.action && (
					<Button
						{...clock.action}
						variant="secondary"
					/>
				)}
			</div>
			{tag && (
				<span className="tool-bar-tag">
					{tagAction ? (
						<Interactive
							ariaLabel={tagAction.ariaLabel}
							onClick={tagAction.onClick}
						>
							<Tag
								{...tag}
								isPill
							/>
						</Interactive>
					) : (
						<Tag
							{...tag}
							isPill
						/>
					)}
				</span>
			)}
			{actions.map((button) => (
				<Button
					key={button.ariaLabel}
					{...button}
					variant="secondary"
					value={isBelowDesktop ? undefined : button.value}
					className="tool-bar-action"
				/>
			))}
			{menuItems && <Menu items={menuItems} />}
		</header>
	);
};

export default ToolBar;
