import { classNames } from '@/lib/classNames';
import { ICONS } from '@/materials/basics/Icon/icons';

/**
 * Icon is one icon as an inline SVG, in one line style: 1.8 wide with round ends. It is decorative (hidden from screen
 * readers), takes the text colour and scales with the font size, so the button or link around it carries the
 * accessible name.
 * An icon that another component draws (the icon of a Button) can be moved by setting --icon-translate (a distance,
 * such as 0.125rem 0), to and back in a short transition, or animated by setting --icon-animation (an animation) on
 * that component; none set, the icon does not move.
 */
const Icon = ({
	name,
	className,
}) => {
	const Glyph = ICONS[name];

	return (
		<Glyph
			className={classNames('icon', className)}
			strokeWidth={1.8}
			aria-hidden="true"
		/>
	);
};

export default Icon;
