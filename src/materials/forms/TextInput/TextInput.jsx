'use client';

// 'use client' makes this component also run in the browser: Base UI's input reads the Field around it through React
// context, which Next.js allows only there.
import { Input } from '@base-ui/react/input';

import { classNames } from '@/lib/classNames';
import Icon from '@/materials/basics/Icon/Icon';

// The kinds of field whose value the browser also lets you pick, from a calendar or a clock.
const PICKER_TYPES = new Set(['date', 'time', 'datetime-local']);

/**
 * TextInput is a one-line text box for names, email addresses, amounts and searches. Inside a Field it is labelled,
 * described and marked invalid automatically. `className` goes on the box around the `<input>`, every other attribute
 * on the `<input>` itself. A date or time field opens the browser's calendar or clock when it is clicked, and can still
 * be typed in.
 * As `plain` it is a line of text typed in place, such as the name of a page or the title of a question: no box and no
 * line until the pointer is on it or it has the focus, so it reads as the text it holds.
 * A consumer can set the side the text stands on with --text-input-align (end, for a word at the right end of a scale);
 * not set, the text starts at the start.
 *
 * With `readOnly` the field shows data the member cannot change here (it comes from Discord). It then looks like a
 * bare line, so it never reads as something to fill in.
 */
const TextInput = ({
	size = 'default',
	variant = 'field',
	icon,
	prefix,
	type = 'text',
	className,
	onClick,
	onValueChange,
	...rest
}) => {
	// A click on a date or time field opens its picker, so nobody has to type a date or a time; a field reached with the
	// keyboard opens nothing, so it can be typed in at once. The browser opens a picker only right after a click or a
	// tap, and showPicker() throws where it cannot (a read-only field, a browser without a picker for this kind).
	const handleClick = (event) => {
		onClick?.(event);

		if (!PICKER_TYPES.has(type)) {
			return;
		}

		try {
			event.currentTarget.showPicker();
		} catch {
			// No picker: the field stays as it is, and the date or time is typed in.
		}
	};

	return (
		<span className={classNames('text-input', size !== 'default' && `is-${size}`, variant !== 'field' && `is-${variant}`, className)}>
			{icon && (
				<Icon name={icon} />
			)}
			{prefix && (
				<span className="text-input-prefix">{prefix}</span>
			)}
			<Input
				type={type}
				className="text-input-control"
				onClick={handleClick}
				onValueChange={onValueChange}
				{...rest}
			/>
		</span>
	);
};

export default TextInput;
