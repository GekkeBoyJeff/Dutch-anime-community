import Button from '@/materials/basics/Button/Button';
import Modal from '@/materials/components/Modal/Modal';
import SegmentedControl from '@/materials/dashboard/SegmentedControl/SegmentedControl';
import type { SegmentedControlItem } from '@/materials/dashboard/SegmentedControl/SegmentedControl';
import Field from '@/materials/forms/Field/Field';
import RadioGroup from '@/materials/forms/RadioGroup/RadioGroup';
import type { RadioGroupOption } from '@/materials/forms/RadioGroup/RadioGroup';
import Select from '@/materials/forms/Select/Select';

import { ROUND_SECONDS } from './pictionarySettings';
import type { DrawingPlace, PictionarySettings } from './pictionarySettings';

// Anime Pictionary's settings, for everyone who plays that day: the time per round, where the player draws (with the
// publieksscherm to open when it is on this screen), and the event in DAC's stamp at the end of a round. A change holds
// at once.

// An event the stamp can show: a con from Evenementen, with its first day.
export type PictionaryEvent = {
	id: number;
	name: string;
	// "Dutch Comic Con winter · za 21 november".
	label: string;
	// Whether it is on today, so it is the one the stamp shows when nobody chose.
	isToday: boolean;
};

export type SettingsDialogProps = {
	open: boolean;
	settings: PictionarySettings;
	// The events to choose from.
	events: PictionaryEvent[];
	// The event the stamp shows now, or null.
	eventId: number | null;
	onSettingsChange: (settings: PictionarySettings) => void;
	// Opens the publieksscherm, the second window for the audience.
	onScreenOpen: () => void;
	onOpenChange: (open: boolean) => void;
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

const ROUND_SECONDS_ITEMS: SegmentedControlItem<string>[] = ROUND_SECONDS.map((seconds) => ({
	value: String(seconds),
	label: `${seconds} s`,
}));

const SettingsDialog = ({
	open,
	settings,
	events,
	eventId,
	onSettingsChange,
	onScreenOpen,
	onOpenChange,
}: SettingsDialogProps) => (
	<Modal
		open={open}
		title="Instellingen"
		text="Voor iedereen die vandaag speelt. Ze blijven op dit apparaat."
		confirmLabel="Klaar"
		cancelLabel=""
		className="settings-dialog"
		onConfirm={() => onOpenChange(false)}
		onOpenChange={onOpenChange}
	>
		<Field
			label="Tijd per ronde voor iedereen"
			description="Geldt voor elke speler. Is de tijd om, dan geef je in de ronde extra tijd."
		>
			<SegmentedControl
				items={ROUND_SECONDS_ITEMS}
				value={String(settings.roundSeconds)}
				ariaLabel="Tijd per ronde"
				onValueChange={(value) => onSettingsChange({
					...settings,
					roundSeconds: Number(value),
				})}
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
			<div className="settings-dialog-screen">
				<p className="body is-small settings-dialog-screen-text">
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

export default SettingsDialog;
