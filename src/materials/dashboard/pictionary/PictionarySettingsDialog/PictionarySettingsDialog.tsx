// PictionarySettingsDialog is Anime Pictionary's settings, for everyone who plays that day: the time per round, where
// the player draws (with the "Publieksscherm" to open when it is on this screen, not on a phone), and the event in DAC's
// stamp at the end of a round. A change holds at once.

import { MAX_ROUND_SECONDS, MIN_ROUND_SECONDS } from '@/lib/pictionary/pictionarySettings';
import type { DrawingPlace, PictionarySettings } from '@/lib/pictionary/pictionarySettings';
import Button from '@/materials/basics/Button/Button';
import Modal from '@/materials/components/Modal/Modal';
import Field from '@/materials/forms/Field/Field';
import NumberField from '@/materials/forms/NumberField/NumberField';
import RadioGroup from '@/materials/forms/RadioGroup/RadioGroup';
import type { RadioGroupOption } from '@/materials/forms/RadioGroup/RadioGroup';
import Select from '@/materials/forms/Select/Select';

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
	// Opens the "Publieksscherm", the second window for the audience.
	onScreenOpen: () => void;
	// Called when it closes.
	onClose: () => void;
};

const DRAWING_PLACE_ITEMS: RadioGroupOption[] = [
	{
		value: 'paper',
		label: 'Op papier of een bord',
		description: 'Het publiek kijkt mee op het bord. Dit apparaat toont de tijd en de hints.',
		icon: 'edit',
	},
	{
		value: 'screen',
		label: 'Op dit scherm',
		description: 'Je tekent op dit apparaat. Het publiek ziet de tekening op een tweede scherm of via de beamer.',
		icon: 'brush',
	},
];

// How far − and + move the time per round, in seconds.
const ROUND_SECONDS_STEP = 5;

const PictionarySettingsDialog = ({
	open,
	settings,
	events,
	eventId,
	onSettingsChange,
	onScreenOpen,
	onClose,
}: PictionarySettingsDialogProps) => {
	// An emptied field keeps the last time: a round always has one.
	const handleRoundSecondsChange = (roundSeconds: number | null) => {
		if (roundSeconds === null) {
			return;
		}

		onSettingsChange({
			...settings,
			roundSeconds,
		});
	};

	return (
		<Modal
			open={open}
			title="Instellingen"
			text="Voor iedereen die vandaag speelt. Ze blijven op dit apparaat."
			confirmLabel="Klaar"
			cancelLabel=""
			className="pictionary-settings-dialog"
			onConfirm={onClose}
			onClose={onClose}
		>
			<Field
				label="Tijd per ronde in seconden, voor iedereen"
				description="Geldt voor elke speler. Is de tijd om, dan geef je in de ronde extra tijd."
			>
				<NumberField
					value={settings.roundSeconds}
					min={MIN_ROUND_SECONDS}
					max={MAX_ROUND_SECONDS}
					step={ROUND_SECONDS_STEP}
					onValueChange={handleRoundSecondsChange}
				/>
			</Field>
			<Field label="Waar wordt getekend?">
				<RadioGroup
					items={DRAWING_PLACE_ITEMS}
					value={settings.drawingPlace}
					variant="card"
					ariaLabel="Waar wordt getekend?"
					onValueChange={(value) => onSettingsChange({
						...settings,
						drawingPlace: value as DrawingPlace,
					})}
				/>
			</Field>
			{settings.drawingPlace === 'screen' && (
				<div className="pictionary-settings-dialog-screen">
					<p className="body is-small pictionary-settings-dialog-screen-text">
						<strong>Publieksscherm</strong>
						Een tweede venster met alleen de tekening. Sleep het naar de beamer.
					</p>
					<Button
						variant="outline"
						size="small"
						value="Openen"
						icon="monitor"
						iconPosition="start"
						onClick={onScreenOpen}
					/>
				</div>
			)}
			<Field
				label="Evenement op het eindscherm, met het DAC-logo"
				description={events.length > 0 ? 'Het evenement van vandaag uit Evenementen.' : 'Er staat geen con op de agenda van Evenementen.'}
			>
				<Select
					items={events.map((event) => ({
						value: String(event.id),
						label: event.label,
						icon: 'calendar',
					}))}
					value={eventId === null ? null : String(eventId)}
					placeholder="Geen evenement"
					ariaLabel="Evenement"
					disabled={events.length === 0}
					onValueChange={(value) => onSettingsChange({
						...settings,
						eventId: value === null ? null : Number(value),
					})}
				/>
			</Field>
		</Modal>
	);
};

export default PictionarySettingsDialog;
