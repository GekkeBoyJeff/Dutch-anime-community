// RosterNotice is the line about a con's roster above it for the con's staff: an icon, a bold title and a sentence, such
// as until when you choose your own blocks, or that the roster is fixed. While the roster is open it is purple.

import { classNames } from '@/lib/classNames';
import Icon from '@/materials/basics/Icon/Icon';
import type { IconName } from '@/materials/basics/Icon/Icon';

export type RosterNoticeProps = {
	// The icon before the words: a clock while choosing is open, a lock once it is fixed.
	icon: IconName;
	// The bold first words ("Het rooster staat vast").
	title: string;
	// The sentence after it.
	text: string;
	// Whether the roster is open for choosing: then the notice is purple. Defaults to false.
	isOpen?: boolean;
};

const RosterNotice = ({
	icon,
	title,
	text,
	isOpen = false,
}: RosterNoticeProps) => (
	<div className={classNames('roster-notice', isOpen && 'is-open')}>
		<Icon name={icon} />
		<p className="body is-small roster-notice-text">
			<strong className="roster-notice-title">{title}</strong>
			{text}
		</p>
	</div>
);

export default RosterNotice;
