// PictionaryBar is the bar on top of Anime Pictionary (a ToolBar): a back arrow to leave what is open, DAC's logo with
// the app's name, whether the "Publieksscherm" is connected with a button to open it (when the player draws on this
// screen, not on a phone), the library (for whoever may change "Apps") and the settings.

import type { ButtonProps } from '@/materials/basics/Button/Button';
import ToolBar from '@/materials/dashboard/ToolBar/ToolBar';

export type PictionaryBarProps = {
	// The back arrow at the start: a link back to "Apps" while choosing, a button that ends the round during one.
	action: ButtonProps;
	// Whether the "Publieksscherm" answers.
	isScreenConnected: boolean;
	// Opens the "Publieksscherm"; without it (drawing on paper) the bar shows nothing about it. Defaults to none.
	onScreenOpen?: () => void;
	// Opens the library of hints; without it the bar shows no button for it. Defaults to none.
	onLibraryOpen?: () => void;
	// Opens the settings.
	onSettingsOpen: () => void;
};

const PictionaryBar = ({
	action,
	isScreenConnected,
	onScreenOpen,
	onLibraryOpen,
	onSettingsOpen,
}: PictionaryBarProps) => {
	const actions: ButtonProps[] = [];

	if (onScreenOpen) {
		actions.push({
			value: 'Publieksscherm',
			icon: 'monitor',
			iconPosition: 'start',
			ariaLabel: 'Publieksscherm openen',
			onClick: onScreenOpen,
		});
	}

	if (onLibraryOpen) {
		actions.push({
			icon: 'book',
			ariaLabel: 'Bibliotheek',
			onClick: onLibraryOpen,
		});
	}

	actions.push({
		icon: 'sliders',
		ariaLabel: 'Instellingen',
		onClick: onSettingsOpen,
	});

	return (
		<ToolBar
			action={{
				...action,
				icon: 'arrow-left',
			}}
			title="Anime Pictionary"
			tag={onScreenOpen
				? {
					value: isScreenConnected ? 'Publieksscherm verbonden' : 'Zonder publieksscherm',
					tone: isScreenConnected ? 'good' : 'default',
				}
				: undefined}
			actions={actions}
		/>
	);
};

export default PictionaryBar;
