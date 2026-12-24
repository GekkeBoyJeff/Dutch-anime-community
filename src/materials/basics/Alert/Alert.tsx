import { classNames } from '@/lib/classNames';
import Button from '@/materials/basics/Button/Button';
import type { ButtonProps } from '@/materials/basics/Button/Button';
import Icon from '@/materials/basics/Icon/Icon';
import type { IconName } from '@/materials/basics/Icon/Icon';

// What the message asks: neutral (the card colour) and info (blue) nothing, open (purple) something to do or to wait
// for, good (green) nothing because it is good news, warning (yellow) to look again, and error (red) to act.
export const ALERT_TONES = ['neutral', 'info', 'open', 'good', 'warning', 'error'] as const;

export type AlertTone = (typeof ALERT_TONES)[number];

export type AlertProps = {
	// What the message asks; it sets the colour (see ALERT_TONES). Defaults to 'info'.
	tone?: AlertTone;
	// A bold title above the message.
	title?: string;
	// The message.
	text: string;
	// An icon before the title and the message ("warning", a clock, a lock).
	icon?: IconName;
	// A button at the end, under the message where there is no room beside it.
	action?: ButtonProps;
};

/**
 * Alert is a message that stays in the page, with its colour for what it asks of the reader: a warning above a form,
 * what the event team answered, or an offer with the button that takes it. Screen readers read a warning and an error
 * out at once.
 */
const Alert = ({
	tone = 'info',
	title,
	text,
	icon,
	action,
}: AlertProps) => {
	// Screen readers read role="alert" out straight away, so only warnings and errors get it;
	// the rest are "status", which waits until the reader is done.
	const role = tone === 'warning' || tone === 'error' ? 'alert' : 'status';

	return (
		<div
			role={role}
			className={classNames('alert', `is-${tone}`)}
		>
			{icon && <Icon name={icon} />}
			<div className="alert-body">
				{title && <p className="alert-title">{title}</p>}
				<p>{text}</p>
			</div>
			{action && <Button {...action} />}
		</div>
	);
};

export default Alert;
