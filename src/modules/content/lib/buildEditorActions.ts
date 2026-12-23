// The next steps in the bar: "Ter goedkeuring" for an editor; "Publiceren" for the web developer's own change;
// "Terugsturen" and "Goedkeuren en publiceren" for a version that waits for them.

import type { ButtonProps } from '@/materials/basics/Button/Button';

// What decides the next steps in the bar.
type EditorActionsSource = {
	isReview: boolean;
	isWebDeveloper: boolean;
	hasChanges: boolean;
	isDraftMine: boolean;
	onSend: () => void;
	onReturn: () => void;
	onApprove: () => void;
};

export const buildEditorActions = ({
	isReview,
	isWebDeveloper,
	hasChanges,
	isDraftMine,
	onSend,
	onReturn,
	onApprove,
}: EditorActionsSource): ButtonProps[] => {
	if (isReview) {
		return [
			{
				value: 'Terugsturen',
				variant: 'outline',
				onClick: onReturn,
			},
			{
				value: 'Goedkeuren en publiceren',
				onClick: onApprove,
			},
		];
	}

	if (isWebDeveloper) {
		return [
			{
				value: 'Publiceren',
				disabled: !hasChanges || !isDraftMine,
				onClick: onSend,
			},
		];
	}

	return [
		{
			value: 'Ter goedkeuring',
			icon: 'send',
			iconPosition: 'end',
			disabled: !hasChanges,
			onClick: onSend,
		},
	];
};
