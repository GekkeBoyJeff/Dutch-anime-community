'use client';

// 'use client' makes this component also run in the browser: its buttons call the editor's handlers.

import { classNames } from '@/lib/classNames';
import Button from '@/materials/basics/Button/Button';
import type { ButtonProps } from '@/materials/basics/Button/Button';
import type { IconName } from '@/materials/basics/Icon/Icon';
import Tag from '@/materials/basics/Tag/Tag';
import type { TagTone } from '@/materials/basics/Tag/Tag';

import type { PreviewDevice } from '../SitePreview';

// The bar on top of the page editor: back to the pages and the name of the page, the screen to look at it on, then where
// the page stands beside the steps that change that (undo and redo, the gear of the page itself, the eye that shows only
// the page, and the next step).

type EditorBarProps = {
	// The name of the page ("Over DAC").
	title: string;
	// Where the version is: "Concept · opgeslagen 14:02" as quiet text, or a tag ("Wacht op Thijs") when it has a tone.
	status: string;
	// The colour of the status as a tag. Defaults to none: the status is quiet text.
	statusTone?: TagTone;
	// The screen the page in the middle is shown on.
	device: PreviewDevice;
	// Called with the screen chosen in the switch. Defaults to none, which hides the switch.
	onDeviceChange?: (device: PreviewDevice) => void;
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
const EditorBar = ({
	title,
	status,
	statusTone,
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
}: EditorBarProps) => {
	return (
		<header className="editor-bar">
			<div className="editor-bar-page">
				<Button
					variant="outline"
					size="small"
					icon="arrow-left"
					url="/dashboard/inhoud/"
					ariaLabel="Terug naar de pagina’s"
				/>
				<span className="editor-bar-title">
					<span className="title is-h4">{title}</span>
					{/* On a phone the steps sit at the bottom, so the status stays under the name. */}
					<span className="body is-small editor-bar-phone-status">{status}</span>
				</span>
			</div>

			{onDeviceChange && (
				<div
					className="editor-bar-devices"
					role="radiogroup"
					aria-label="Bekijk op"
				>
					{DEVICES.map((option) => (
						<Button
							key={option.device}
							variant="secondary"
							size="small"
							icon={option.icon}
							ariaLabel={option.label}
							ariaPressed={device === option.device}
							onClick={() => onDeviceChange(option.device)}
							className={classNames('editor-bar-device', device === option.device && 'is-on')}
						/>
					))}
				</div>
			)}

			<div className="editor-bar-steps">
				{/* Keyed by its words, so a new status (saved again) fades in and is noticed. */}
				{statusTone && (
					<Tag
						key={status}
						value={status}
						tone={statusTone}
						isPill
						className="editor-bar-status"
					/>
				)}
				{!statusTone && (
					<span
						key={status}
						className="body is-small editor-bar-status"
					>
						{status}
					</span>
				)}
				{onUndo && (
					<span className="editor-bar-history">
						<Button
							variant="secondary"
							size="small"
							icon="undo"
							ariaLabel="Ongedaan maken"
							disabled={!canUndo}
							onClick={onUndo}
						/>
						<Button
							variant="secondary"
							size="small"
							icon="redo"
							ariaLabel="Opnieuw"
							disabled={!canRedo}
							onClick={onRedo}
						/>
					</span>
				)}
				{onSettings && (
					<Button
						variant="outline"
						size="small"
						icon="settings"
						ariaLabel="De pagina zelf: titel, adres, menu en delen"
						ariaPressed={isSettingsOpen}
						onClick={onSettings}
						className={classNames('editor-bar-settings', isSettingsOpen && 'is-on')}
					/>
				)}
				<Button
					variant="outline"
					size="small"
					icon={isPageOnly ? 'eye-off' : 'eye'}
					ariaLabel="Alleen de pagina tonen"
					ariaPressed={isPageOnly}
					onClick={() => onPageOnlyChange(!isPageOnly)}
					className={classNames('editor-bar-page-only', isPageOnly && 'is-on')}
				/>
				<span className="editor-bar-actions">
					{actions.map((action) => (
						<Button
							key={action.value}
							size="small"
							{...action}
						/>
					))}
				</span>
			</div>
		</header>
	);
};

export default EditorBar;
