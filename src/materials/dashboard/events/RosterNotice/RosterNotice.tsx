// RosterNotice is what there is to know about a con's roster, above it: an icon, a bold title and a sentence, such as
// until when you choose your own blocks, what the event team answered, or that the roster is fixed. Its colour says what
// it asks (see RosterNoticeTone).

import { classNames } from '@/lib/classNames';
import Icon from '@/materials/basics/Icon/Icon';
import type { IconName } from '@/materials/basics/Icon/Icon';

// What the notice asks of its reader: nothing (neutral, cream), something to do or to wait for (open, purple), nothing
// because it is good news (good, green), or to look again (attention, yellow).
export type RosterNoticeTone = 'neutral' | 'open' | 'good' | 'attention';

export type RosterNoticeProps = {
	// The icon before the words: a clock while choosing is open, a lock once it is fixed.
	icon: IconName;
	// The bold first words ("Het rooster staat vast").
	title: string;
	// The sentence after it.
	text: string;
	// What it asks (see RosterNoticeTone). Defaults to neutral.
	tone?: RosterNoticeTone;
};

const RosterNotice = ({
	icon,
	title,
	text,
	tone = 'neutral',
}: RosterNoticeProps) => (
	<div className={classNames('roster-notice', tone !== 'neutral' && `is-${tone}`)}>
		<Icon name={icon} />
		<p className="body is-small roster-notice-text">
			<strong className="roster-notice-title">{title}</strong>
			{text}
		</p>
	</div>
);

export default RosterNotice;
