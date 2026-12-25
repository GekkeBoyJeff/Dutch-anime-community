import { SITE_PAGES_URL } from '@/lib/urls/buildContentUrls';
import Button from '@/materials/basics/Button/Button';
import EditorBar from '@/materials/dashboard/EditorBar/EditorBar';
import { PREVIEW_DEVICES } from '@/modules/content/components/SitePreview/SitePreview';

/**
 * PageEditorBar is the bar on top of the page editor: back to the pages and the name of the page, the screen to look at
 * it on, then where the page stands beside the steps that change that (undo and redo, the gear of the page itself, the
 * eye that shows only the page, and the next step).
 *
 * On a phone the steps sit at the bottom of the screen.
 */
const PageEditorBar = ({
	// The name of the page ("Over DAC").
	title,
	// Where the version is: a tag ("Wacht op <naam>") when it has a tone, quiet text ("Concept · opgeslagen 14:02")
	// without one.
	status,
	// The screen the page in the middle is shown on.
	// A key of PREVIEW_DEVICES.
	device,
	// Called with the screen chosen in the switch. Below the width of a computer the switch is hidden: the page then
	// shows as it does on the screen it is edited on.
	onDeviceChange,
	// Whether there is a step to undo. Defaults to false.
	canUndo = false,
	// Whether there is a step to redo. Defaults to false.
	canRedo = false,
	// Called by the undo arrow. Defaults to none, which hides undo and redo, for a page that cannot be changed.
	onUndo,
	// Called by the redo arrow.
	onRedo,
	// Whether the settings of the page are open, which marks the gear. Defaults to false.
	isSettingsOpen = false,
	// Called by the gear that opens or closes the settings. Defaults to none, which hides the gear.
	onSettings,
	// Whether only the page shows, with the blocks and the fields slid aside.
	isPageOnly,
	// Called by the eye with whether only the page should show.
	onPageOnlyChange,
	// The next steps, last the main one: "Ter goedkeuring", "Publiceren", or "Terugsturen" and "Goedkeuren en
	// publiceren".
	actions,
}) => {
	const tools = [{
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
				{Object.keys(PREVIEW_DEVICES).map((option) => (
					<Button
						key={option}
						variant="secondary"
						icon={PREVIEW_DEVICES[option].icon}
						ariaLabel={PREVIEW_DEVICES[option].label}
						ariaPressed={device === option}
						onClick={() => onDeviceChange(option)}
					/>
				))}
			</div>
		</EditorBar>
	);
};

export default PageEditorBar;
