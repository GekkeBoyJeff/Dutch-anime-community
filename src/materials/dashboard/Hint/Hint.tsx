import Icon from '@/materials/basics/Icon/Icon';
import type { IconName } from '@/materials/basics/Icon/Icon';

export type HintProps = {
	// The line itself ("Naam, Discord-naam en rang komen uit Discord.").
	text: string;
	// An icon before it that says where it comes from, such as Discord or a lock.
	icon?: IconName;
};

/**
 * Hint is one muted line under a list or a form field that says where something comes from or what happens next
 * ("Alleen wie het meeneemt, vinkt het af."). For something that needs more attention, use Note.
 */
const Hint = ({
	text,
	icon,
}: HintProps) => {
	return (
		<p className="hint">
			{icon && <Icon name={icon} />}
			{text}
		</p>
	);
};

export default Hint;
