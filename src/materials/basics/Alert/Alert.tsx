// Alert is a message box that stays in the page, such as a note or a warning above a form.

import { classNames } from '@/lib/classNames';
import Content from '@/materials/basics/Content/Content';
import Icon from '@/materials/basics/Icon/Icon';
import type { IconName } from '@/materials/basics/Icon/Icon';

export type AlertProps = {
	// How serious the message is; it sets the colour. Defaults to info.
	variant?: 'info' | 'warning' | 'error';
	// A bold title above the message.
	title?: string;
	// The message, as plain text (HTML is not read).
	value?: string;
	// An icon before the title and the message, in the colour of the variant's dot ("warning"). Defaults to none.
	icon?: IconName;
	// Extra class names on the root element, for the consumer's own styling.
	className?: string;
};

const Alert = ({
	variant = 'info',
	title,
	value,
	icon,
	className,
}: AlertProps) => {
	// Screen readers read role="alert" out straight away, so only warnings and errors get it;
	// the rest are "status", which waits until the reader is done.
	const role = variant === 'warning' || variant === 'error' ? 'alert' : 'status';

	return (
		<div
			role={role}
			className={classNames('alert', `is-${variant}`, className)}
		>
			{icon && <Icon name={icon} />}
			<div className="alert-body">
				{title && (
					<Content
						element="p"
						value={title}
					/>
				)}
				{value}
			</div>
		</div>
	);
};

export default Alert;
