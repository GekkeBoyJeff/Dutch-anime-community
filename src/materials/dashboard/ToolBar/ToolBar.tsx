'use client';

// ToolBar is the bar on top of a screen that covers the whole dashboard (Anime Pictionary, a camera such as "Kaart
// scannen"): a round button that leaves it, DAC's logo with the screen's name, a pill about its state and its own round
// buttons, so every such screen's bar looks the same.

import { BELOW_DESKTOP_QUERY } from '@/design-system/breakpoints.mjs';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import Button from '@/materials/basics/Button/Button';
import type { ButtonProps } from '@/materials/basics/Button/Button';
import Media from '@/materials/basics/Media/Media';
import Tag from '@/materials/basics/Tag/Tag';
import type { TagProps } from '@/materials/basics/Tag/Tag';

export type ToolBarProps = {
	// The round button at the start that leaves the screen ("Terug naar Apps", "Sluiten"), with its icon and its name for
	// a screen reader, and a url or an onClick. Its look is always the bar's.
	action: ButtonProps;
	// The screen's name, beside DAC's logo ("Anime Pictionary").
	title: string;
	// A pill about the screen's state ("Publieksscherm verbonden"): on a row under the bar below the computer width,
	// before the round buttons from there. Defaults to none.
	tag?: TagProps;
	// The screen's own round buttons at the end, each with its icon and its name for a screen reader; their look is
	// always the bar's, and each of the bar's own round buttons fades and grows in when it is drawn. One with words of its
	// own (`value`) shows them from the computer width up ("Publieksscherm"). Defaults to none.
	actions?: ButtonProps[];
	// The address of DAC's logo. Defaults to the dark cut-out, for a light screen; a dark screen passes the light one
	// ('/media/dac-logo-cutout-white.svg').
	logoUrl?: string;
};

// The width of DAC's logo on a phone; an SVG, so the stylesheet sets its width from the tablet up.
const LOGO_SIZE = 26;

// Every round button is the design system's control: white on a light screen, see-through on a dark one.
const ToolBar = ({
	action,
	title,
	tag,
	actions = [],
	logoUrl = '/media/dac-logo-cutout.svg',
}: ToolBarProps) => {
	const isBelowDesktop = useMediaQuery(BELOW_DESKTOP_QUERY);

	return (
		<header className="tool-bar">
			<Button
				{...action}
				variant="secondary"
			/>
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
			{tag && (
				<span className="tool-bar-tag">
					<Tag
						{...tag}
						isPill
					/>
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
		</header>
	);
};

export default ToolBar;
