// PictionarySettingsDialog is Anime Pictionary's settings, for everyone who plays that day, as a list of rows: the time
// per round, where the player draws, opening the "Publieksscherm" again (not on a phone), and the event in DAC's stamp
// at the end of a round. A change holds at once.

import Button from '@/materials/basics/Button/Button';
import Modal from '@/materials/components/Modal/Modal';
import SegmentedControl from '@/materials/dashboard/SegmentedControl/SegmentedControl';
import type { SegmentedControlItem } from '@/materials/dashboard/SegmentedControl/SegmentedControl';
import Field from '@/materials/forms/Field/Field';
import Select from '@/materials/forms/Select/Select';
import type { DrawingPlace, PictionarySettings } from '@/modules/pictionary/lib/pictionarySettings';
import { MAX_ROUND_SECONDS, MIN_ROUND_SECONDS, ROUND_SECONDS_STEP } from '@/modules/pictionary/lib/pictionarySettings';
import { formatRoundTime } from '@/modules/pictionary/lib/savedRound';

// An event the stamp can show: a con from "Evenementen", with its first day.
export type PictionaryEvent = {
	// The event's id, which the settings keep.
	id: number;
	// Its name, as the stamp shows it.
	name: string;
	// "Dutch Comic Con winter · za 21 nov".
	label: string;
	// Whether it is on today, so it is the one the stamp shows when nobody chose.
	isToday: boolean;
};

export type PictionarySettingsDialogProps = {
	// Whether the dialog is open.
	open: boolean;
	// The settings that hold now.
	settings: PictionarySettings;
	// The events to choose from.
	events: PictionaryEvent[];
	// The event the stamp shows now, or null.
	eventId: number | null;
	// Called with the settings after every change; a change holds at once.
	onSettingsChange: (settings: PictionarySettings) => void;
	// Opens the "Publieksscherm", the second window for the audience, or brings it to the front.
	onScreenOpen: () => void;
	// Called when it closes.
	onClose: () => void;
};

const DRAWING_PLACE_ITEMS: SegmentedControlItem<DrawingPlace>[] = [
	{
		value: 'screen',
		label: 'Op dit scherm',
	},
	{
		value: 'paper',
		label: 'Op papier',
	},
];

// What each place to draw means for the audience, in one sentence beside the choice.
const DRAWING_PLACE_TEXTS: Record<DrawingPlace, string> = {
	screen: 'Het publieksscherm laat de tekening live zien.',
	paper: 'Het publiek kijkt mee op het papier; dit scherm toont de tijd en de hints.',
};

// The time per round one step further, never past the shortest or longest time.
const stepRoundSeconds = (roundSeconds: number, direction: 1 | -1): number => {
	const nextSeconds = roundSeconds + direction * ROUND_SECONDS_STEP;

	return Math.min(MAX_ROUND_SECONDS, Math.max(MIN_ROUND_SECONDS, nextSeconds));
};

const PictionarySettingsDialog = ({
	open,
	settings,
	events,
	eventId,
	onSettingsChange,
	onScreenOpen,
	onClose,
}: PictionarySettingsDialogProps) => {
	const handleRoundSecondsStep = (direction: 1 | -1) => onSettingsChange({
		...settings,
		roundSeconds: stepRoundSeconds(settings.roundSeconds, direction),
	});

	return (
		<Modal
			open={open}
			title="Instellingen"
			confirmLabel="Klaar"
			cancelLabel=""
			className="pictionary-settings-dialog"
			onConfirm={onClose}
			onClose={onClose}
		>
			<div className="pictionary-settings-dialog-rows">
				<Field
					label="Tijd per ronde"
					description="Voor elke ronde vandaag"
					layout="row"
				>
					<div className="pictionary-settings-dialog-time">
						<Button
							variant="secondary"
							size="small"
							icon="minus"
							ariaLabel="Minder tijd"
							disabled={settings.roundSeconds <= MIN_ROUND_SECONDS}
							onClick={() => handleRoundSecondsStep(-1)}
						/>
						<output className="pictionary-settings-dialog-time-value">{formatRoundTime(settings.roundSeconds)}</output>
						<Button
							variant="secondary"
							size="small"
							icon="plus"
							ariaLabel="Meer tijd"
							disabled={settings.roundSeconds >= MAX_ROUND_SECONDS}
							onClick={() => handleRoundSecondsStep(1)}
						/>
					</div>
				</Field>
				<Field
					label="Waar wordt er getekend?"
					description={DRAWING_PLACE_TEXTS[settings.drawingPlace]}
					layout="row"
				>
					<SegmentedControl<DrawingPlace>
						items={DRAWING_PLACE_ITEMS}
						value={settings.drawingPlace}
						ariaLabel="Plek"
						onValueChange={(drawingPlace) => onSettingsChange({
							...settings,
							drawingPlace,
						})}
					/>
				</Field>
				<Field
					label="Publieksscherm"
					description="In een tweede venster, voor de beamer"
					layout="row"
					className="pictionary-settings-dialog-screen"
				>
					<Button
						variant="outline"
						value="Opnieuw openen"
						icon="monitor"
						iconPosition="start"
						onClick={onScreenOpen}
					/>
				</Field>
				<Field
					label="Evenement"
					description={events.length > 0 ? 'Op het stempel van elke tekening' : 'Er staat geen con op de agenda van Evenementen.'}
					layout="row"
				>
					<Select
						items={events.map((event) => ({
							value: String(event.id),
							label: event.label,
							icon: 'calendar',
						}))}
						value={eventId === null ? null : String(eventId)}
						placeholder="Geen evenement"
						disabled={events.length === 0}
						onValueChange={(value) => onSettingsChange({
							...settings,
							eventId: value === null ? null : Number(value),
						})}
					/>
				</Field>
			</div>
		</Modal>
	);
};

export default PictionarySettingsDialog;
