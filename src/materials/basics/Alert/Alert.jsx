import { classNames } from '@/lib/classNames';
import Button from '@/materials/basics/Button/Button';
import Icon from '@/materials/basics/Icon/Icon';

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
}) => {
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
