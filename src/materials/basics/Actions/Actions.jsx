import Button from '@/materials/basics/Button/Button';
import type { Action } from '@/types/shapes';

export type ActionsProps = {
	// The buttons, in order.
	actions?: Action[];
	// The look of every button that does not set its own variant. Defaults to primary.
	defaultVariant?: 'primary' | 'secondary' | 'outline';
};

/**
 * Actions is a row of buttons, such as "Word lid" and "Lees meer" under a heading. It renders nothing when there
 * are none.
 * A consumer that wants the buttons to share the row sets --actions-button-flex (the flex of each button; not set,
 * each button keeps its own width).
 */
const Actions = ({
	actions = [],
	defaultVariant = 'primary',
}: ActionsProps) => {
	if (actions.length === 0) {
		return null;
	}

	return (
		<div className="actions">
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
