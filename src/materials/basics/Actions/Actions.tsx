// Actions is a row of buttons, such as "Word lid" and "Lees meer" under a heading. It renders nothing when there
// are none.
// A consumer that wants the buttons to share the row sets --actions-button-flex (the flex of each button; not set,
// each button keeps its own width).

import { classNames } from '@/lib/classNames';
import Button from '@/materials/basics/Button/Button';
import type { ButtonVariant } from '@/materials/basics/Button/Button';
import type { IconName } from '@/materials/basics/Icon/Icon';

// One button in a row of actions, as plain data. It holds only what you write in content (no click
// handlers or class names), so it can come from a page's stored data.
export type Action = {
	// The button text.
	value: string;
	// Where the button links to. Without one the button stands there disabled: where it goes is not known yet.
	url?: string;
	// How the button looks. Defaults to the row's defaultVariant.
	variant?: ButtonVariant;
	// The link target, e.g. "_blank" to open a new tab.
	target?: string;
	// An icon after the text.
	icon?: IconName;
};

export type ActionsProps = {
	// The buttons, in order. Defaults to none.
	actions?: Action[];
	// The look of every button that does not set its own variant. Defaults to primary.
	defaultVariant?: 'primary' | 'secondary' | 'outline';
	// Extra class names on the root element, for the consumer's own styling.
	className?: string;
};

const Actions = ({
	actions = [],
	defaultVariant = 'primary',
	className,
}: ActionsProps) => {
	if (actions.length === 0) {
		return null;
	}

	return (
		<div className={classNames('actions', className)}>
			{actions.map((action, index) => (
				<Button
					key={`${action.value}-${index}`}
					variant={action.variant ?? defaultVariant}
					url={action.url}
					disabled={!action.url}
					target={action.target}
					value={action.value}
					icon={action.icon}
				/>
			))}
		</div>
	);
};

export default Actions;
