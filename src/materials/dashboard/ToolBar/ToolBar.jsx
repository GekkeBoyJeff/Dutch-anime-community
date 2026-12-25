'use client';

import { BELOW_DESKTOP_QUERY } from '@/design-system/breakpoints.mjs';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { classNames } from '@/lib/classNames';
import Button from '@/materials/basics/Button/Button';
import Interactive from '@/materials/basics/Interactive/Interactive';
import Media from '@/materials/basics/Media/Media';
import Tag from '@/materials/basics/Tag/Tag';
import Menu from '@/materials/components/Menu/Menu';

// The width of DAC's logo on a phone; an SVG, so the stylesheet sets its width from the tablet up.
const LOGO_SIZE = 26;

// The ring before the clock: a full track, and over it the time left as an arc that starts at the top. Its length is
// 1 (pathLength), so the time left is the arc's length as it is; with no time left there is no arc, as its round end
// would still draw a dot.
const ToolBarClockRing = ({
	// How much of the time is left, from 1 to 0, or none for an empty ring.
	left,
}) => (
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

/**
 * ToolBar is the bar on top of a screen that covers the whole dashboard (Anime Pictionary, a camera such as "Kaart
 * scannen"): a round button that leaves it, DAC's logo with the screen's name or the clock of what runs on it, a pill
 * about its state and its own buttons, so every such screen's bar looks the same. Every control in it is as high as a
 * finger's tap.
 *
 * Every button is the design system's control: white on a light screen, see-through on a dark one.
 */
const ToolBar = ({
	action,
	title,
	clock,
	tag,
	tagAction,
	actions = [],
	menuItems,
	logoUrl = '/media/dac-logo-cutout.svg',
}) => {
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
