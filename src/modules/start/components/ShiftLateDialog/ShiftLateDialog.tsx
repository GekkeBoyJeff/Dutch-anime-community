import { useState } from 'react';

import { capitalize } from '@/lib/capitalize';
import { MILLISECONDS_PER_MINUTE } from '@/lib/durations';
import { formatDate, getDutchTime } from '@/lib/formatDates';
import Modal from '@/materials/components/Modal/Modal';
import Field from '@/materials/forms/Field/Field';
import RadioGroup from '@/materials/forms/RadioGroup/RadioGroup';
import SegmentedControl from '@/materials/forms/SegmentedControl/SegmentedControl';
import Select from '@/materials/forms/Select/Select';
import TextInput from '@/materials/forms/TextInput/TextInput';
import { buildTimeChoices } from '@/modules/events/lib/buildTimeChoices';
import { getConDayMoment } from '@/modules/events/lib/calculateConDay';
import type { OwnShift } from '@/modules/events/lib/calculateRoster';

// What someone says about their shift: later, on time after all, or not today.
type LateChoice = 'later' | 'on-time' | 'absent';

// How much later, in minutes, or a time of their own.
type Delay = '15' | '30' | '60' | 'other';

const DELAYS: { value: Delay; label: string }[] = [
	{
		value: '15',
		label: '15 min',
	},
	{
		value: '30',
		label: '30 min',
	},
	{
		value: '60',
		label: '1 uur',
	},
	{
		value: 'other',
		label: 'Andere tijd',
	},
];

export type ShiftLateDialogProps = {
	// The shift, which has not started.
	shift: OwnShift;
	// Whether they said before that they are later: then they can take it back. Defaults to false.
	isLate?: boolean;
	// Who hears it. Defaults to none: the viewer made the con, so only the roster says it.
	contactName?: string;
	// Whether it is being sent.
	isPending: boolean;
	// Called by "Versturen" with from when they are there, or without a moment when they are on time after all.
	onReport: (arrivesAt: Date | undefined, note: string) => void;
	// Called by "Versturen" when they cannot come today.
	onAskOut: (reason: string) => void;
	// Called when the dialog closes without sending.
	onClose: () => void;
};

/**
 * ShiftLateDialog is "Lukt 10:00 niet?" on Start on a con day: someone on the staff says how much later they are for
 * their shift, that they are on time after all, or that they cannot come today, with a line for who hears it. It only
 * asks; the card of the shift saves.
 */
const ShiftLateDialog = ({
	shift,
	isLate = false,
	contactName,
	isPending,
	onReport,
	onAskOut,
	onClose,
}: ShiftLateDialogProps) => {
	const { day, startsAt, endsAt } = shift;
	const [choice, setChoice] = useState<LateChoice>('later');
	// The choices that fall within the shift: a short one has no room for an hour.
	const delays = DELAYS.filter((item) => item.value === 'other' || startsAt.getTime() + Number(item.value) * MILLISECONDS_PER_MINUTE < endsAt.getTime());
	const [delay, setDelay] = useState<Delay>(() => (delays.some((item) => item.value === '30') ? '30' : 'other'));
	const [otherTime, setOtherTime] = useState('');
	const [note, setNote] = useState('');
	const delayedStart = new Date(startsAt.getTime() + Number(delay) * MILLISECONDS_PER_MINUTE);
	const otherStart = otherTime ? getConDayMoment(day.day, otherTime) : undefined;
	const arrivesAt = delay === 'other' ? otherStart : delayedStart;
	const contact = contactName && capitalize(contactName);

	const handleConfirm = () => {
		if (choice === 'absent') {
			onAskOut(note);
			return;
		}

		onReport(choice === 'later' ? arrivesAt : undefined, note);
	};

	return (
		<Modal
			open
			title={`Lukt ${formatDate(startsAt, 'time')} niet?`}
			confirmLabel="Versturen"
			isConfirmDisabled={choice === 'later' && !arrivesAt}
			isConfirmPending={isPending}
			onConfirm={handleConfirm}
			onClose={onClose}
		>
			<RadioGroup
				variant="card"
				ariaLabel="Wat is er?"
				value={choice}
				onValueChange={(value) => setChoice(value as LateChoice)}
				items={[
					{
						value: 'later',
						label: 'Ik ben later',
						description: 'Je blok blijft van jou',
					},
					...(isLate
						? [{
							value: 'on-time',
							label: 'Ik ben toch op tijd',
							description: 'Dan vervalt wat je eerder doorgaf',
						}]
						: []),
					{
						value: 'absent',
						label: 'Ik kan vandaag niet',
						description: contact ? `${contact} beslist, zoals bij “Ik kan toch niet”` : 'Dan staat het bij “Te regelen vandaag”',
					},
				]}
			/>
			{choice === 'later' && (
				<>
					<SegmentedControl
						items={delays}
						value={delay}
						ariaLabel="Hoeveel later"
						onValueChange={setDelay}
					/>
					{delay === 'other' && (
						<Field label="Vanaf hoe laat ben je er">
							<Select
								placeholder="Kies een tijd"
								items={buildTimeChoices(day.day, {
									after: getDutchTime(startsAt),
									before: getDutchTime(endsAt),
								})}
								value={otherTime}
								onValueChange={(time) => setOtherTime(time ?? '')}
							/>
						</Field>
					)}
					{arrivesAt && <p className="body is-small">{`Je bent er rond ${formatDate(arrivesAt, 'time')}.`}</p>}
				</>
			)}
			{contactName && (
				<Field
					label={`Bericht aan ${contactName} (niet verplicht)`}
					description={`${contact} krijgt een melding.`}
				>
					<TextInput
						maxLength={200}
						placeholder="Mijn trein heeft vertraging."
						value={note}
						onChange={(change) => setNote(change.target.value)}
					/>
				</Field>
			)}
			{!contactName && <p className="body is-small">Jij regelt deze con, dus niemand krijgt een melding. Het rooster laat het wel zien.</p>}
		</Modal>
	);
};

export default ShiftLateDialog;
