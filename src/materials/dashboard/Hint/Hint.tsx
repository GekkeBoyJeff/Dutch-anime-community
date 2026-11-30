// Hint is one muted line under a list or a form field that says where something comes from or what happens next
// ("Alleen wie het meeneemt, vinkt het af."). For something that needs more attention, use Note.

import { classNames } from '@/lib/classNames';
import Icon from '@/materials/basics/Icon/Icon';
import type { IconName } from '@/materials/basics/Icon/Icon';

export type HintProps = {
	// The line itself ("Amelia zet ze hier zodra Ticket Tool een ticket sluit.").
	text: string;
	// An icon before it that says where it comes from, such as Discord or a lock.
	icon?: IconName;
	// Extra classes on the root element.
	className?: string;
};

const Hint = ({
	text,
	icon,
	className,
}: HintProps) => {
	return (
		<p className={classNames('hint', className)}>
			{icon && <Icon name={icon} />}
			{text}
		</p>
	);
};

export default Hint;
