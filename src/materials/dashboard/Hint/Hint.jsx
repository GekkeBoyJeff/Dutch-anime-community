import Icon from '@/materials/basics/Icon/Icon';

/**
 * Hint is one muted line under a list or a form field that says where something comes from or what happens next
 * ("Alleen wie het meeneemt, vinkt het af."). For something that needs more attention, use Note.
 */
const Hint = ({
	text,
	icon,
}) => {
	return (
		<p className="hint">
			{icon && <Icon name={icon} />}
			{text}
		</p>
	);
};

export default Hint;
