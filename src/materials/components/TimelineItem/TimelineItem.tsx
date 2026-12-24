import type { ReactNode } from 'react';

import { classNames } from '@/lib/classNames';
import Button from '@/materials/basics/Button/Button';
import type { ButtonProps } from '@/materials/basics/Button/Button';
import type { IconName } from '@/materials/basics/Icon/Icon';
import IconMark from '@/materials/basics/IconMark/IconMark';
import type { IconMarkTone } from '@/materials/basics/IconMark/IconMark';
import Link from '@/materials/basics/Link/Link';
import type { LinkProps } from '@/materials/basics/Link/Link';
import Menu from '@/materials/components/Menu/Menu';
import type { MenuItem } from '@/materials/components/Menu/Menu';

export type TimelineItemProps = {
	// What happened or happens: 'Ingediend', 'Gele warn · spoilers zonder spoilertag'.
	title: string;
	// When, by whom or what it means, under the title: 'Vandaag 17:42', 'Name · 10 november 2026'.
	sub?: string;
	// A link after that line, such as to the message in Discord it is about.
	link?: LinkProps;
	// More about it in a sentence, such as how long it counts.
	text?: string;
	// The words that came with it, in a box: a note, the reason of a ban.
	quote?: string;
	// The icon in its circle: a tick, a clock, a flag.
	icon: IconName;
	// The colour of the circle (see ICON_MARK_TONES). Defaults to 'muted', for what is still to come.
	tone?: IconMarkTone;
	// Shows it quieter, for what no longer counts. Defaults to false.
	isQuiet?: boolean;
	// Buttons under it ("Intrekken").
	actions?: ButtonProps[];
	// The ⋯ menu at its end.
	menuItems?: MenuItem[];
	// What it opens under itself, such as every change of a version.
	children?: ReactNode;
};

// A moment as a loader or a helper makes it: with a key that stays the same for it.
export type KeyedTimelineItem = TimelineItemProps & {
	// The key React knows the moment by.
	key: string;
};

/**
 * TimelineItem is one moment on a line through time: an icon in a circle, what happened, when or by whom, and what came
 * with it, such as a step of an expense claim, a warn in a member's history or a version of a page. It is an li, so an
 * ol holds it, and it draws the line to the moment under it.
 */
const TimelineItem = ({
	title,
	sub,
	link,
	text,
	quote,
	icon,
	tone = 'muted',
	isQuiet = false,
	actions,
	menuItems,
	children,
}: TimelineItemProps) => (
	<li className={classNames('timeline-item', isQuiet && 'is-quiet')}>
		<IconMark
			icon={icon}
			size={32}
			tone={tone}
		/>
		<div className="timeline-item-body">
			<p className="body is-small timeline-item-title">{title}</p>
			{sub && (
				<p className="body is-small timeline-item-sub">
					{sub}
					{link && ' · '}
					{link && <Link {...link} />}
				</p>
			)}
			{text && <p className="body is-small timeline-item-sub">{text}</p>}
			{quote && <p className="body is-small timeline-item-quote">{quote}</p>}
			{actions && (
				<div className="timeline-item-actions">
					{actions.map((action) => (
						<Button
							key={action.value ?? action.ariaLabel}
							size="compact"
							{...action}
						/>
					))}
				</div>
			)}
			{children}
		</div>
		{menuItems && (
			<Menu
				triggerLabel={`Acties voor ${title}`}
				items={menuItems}
			/>
		)}
	</li>
);

export default TimelineItem;
