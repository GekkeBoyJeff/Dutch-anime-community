// PageEditorBar is the bar on top of the page editor: back to the pages and the name of the page, the screen to look at
// it on, then where the page stands beside the steps that change that (undo and redo, the gear of the page itself, the
// eye that shows only the page, and the next step).

import { SITE_PAGES_URL } from '@/lib/content/buildContentUrls';
import Button from '@/materials/basics/Button/Button';
import type { ButtonProps } from '@/materials/basics/Button/Button';
import type { IconName } from '@/materials/basics/Icon/Icon';
import type { TagProps } from '@/materials/basics/Tag/Tag';
import type { PreviewDevice } from '@/materials/dashboard/content/SitePreview/SitePreview';
import EditorBar from '@/materials/dashboard/EditorBar/EditorBar';
import type { EditorBarTool } from '@/materials/dashboard/EditorBar/EditorBar';

export type PageEditorBarProps = {
	// The name of the page ("Over DAC").
	title: string;
	// Where the version is: a tag ("Wacht op <naam>") when it has a tone, quiet text ("Concept · opgeslagen 14:02")
	// without one.
	status: TagProps;
	// The screen the page in the middle is shown on.
	device: PreviewDevice;
	// Called with the screen chosen in the switch. Below the width of a computer the switch is hidden: the page then
	// shows as it does on the screen it is edited on.
	onDeviceChange: (device: PreviewDevice) => void;
	// Whether there is a step to undo. Defaults to false.
	canUndo?: boolean;
	// Whether there is a step to redo. Defaults to false.
	canRedo?: boolean;
	// Called by the undo arrow. Defaults to none, which hides undo and redo, for a page that cannot be changed.
	onUndo?: () => void;
	// Called by the redo arrow. Defaults to none.
	onRedo?: () => void;
	// Whether the settings of the page are open, which marks the gear. Defaults to false.
	isSettingsOpen?: boolean;
	// Called by the gear that opens or closes the settings. Defaults to none, which hides the gear.
	onSettings?: () => void;
	// Whether only the page shows, with the blocks and the fields slid aside.
	isPageOnly: boolean;
	// Called by the eye with whether only the page should show.
	onPageOnlyChange: (isPageOnly: boolean) => void;
	// The next steps, last the main one: "Ter goedkeuring", "Publiceren", or "Terugsturen" and "Goedkeuren en
	// publiceren".
	actions: ButtonProps[];
};

// The three screens a page can be looked at on, with their icons and names.
const DEVICES: { device: PreviewDevice; icon: IconName; label: string }[] = [
	{
		device: 'computer',
		icon: 'monitor',
		label: 'Computer',
	},
	{
		device: 'tablet',
		icon: 'tablet',
		label: 'Tablet',
	},
	{
		device: 'phone',
		icon: 'smartphone',
		label: 'Telefoon',
	},
];

// On a phone the steps sit at the bottom of the screen.
const PageEditorBar = ({
	title,
	status,
	device,
	onDeviceChange,
	canUndo = false,
	canRedo = false,
	onUndo,
	onRedo,
	isSettingsOpen = false,
	onSettings,
	isPageOnly,
	onPageOnlyChange,
	actions,
}: PageEditorBarProps) => {
	const tools: EditorBarTool[] = [{
		variant: 'outline',
		icon: isPageOnly ? 'eye-off' : 'eye',
		ariaLabel: 'Alleen de pagina tonen',
		ariaPressed: isPageOnly,
		onClick: () => onPageOnlyChange(!isPageOnly),
	}];

	if (onSettings) {
		tools.unshift({
			variant: 'outline',
			icon: 'settings',
			ariaLabel: 'De pagina zelf: titel, adres, menu en delen',
			ariaPressed: isSettingsOpen,
			isDesktopOnly: true,
			onClick: onSettings,
		});
	}

	if (onUndo) {
		tools.unshift(
			{
				variant: 'secondary',
				icon: 'undo',
				ariaLabel: 'Ongedaan maken',
				disabled: !canUndo,
				isDesktopOnly: true,
				onClick: onUndo,
			},
			{
				variant: 'secondary',
				icon: 'redo',
				ariaLabel: 'Opnieuw',
				disabled: !canRedo,
				isDesktopOnly: true,
				onClick: onRedo,
			},
		);
	}

	return (
		<EditorBar
			backUrl={SITE_PAGES_URL}
			backLabel="Terug naar de pagina’s"
			title={title}
			status={status.value}
			tag={status.tone ? status : undefined}
			tools={tools}
			actions={actions}
		>
			<div
				className="page-editor-bar-devices"
				role="group"
				aria-label="Bekijk op"
			>
				{DEVICES.map((option) => (
					<Button
						key={option.device}
						variant="secondary"
						icon={option.icon}
						ariaLabel={option.label}
						ariaPressed={device === option.device}
						onClick={() => onDeviceChange(option.device)}
					/>
				))}
			</div>
		</EditorBar>
	);
};

export default PageEditorBar;
