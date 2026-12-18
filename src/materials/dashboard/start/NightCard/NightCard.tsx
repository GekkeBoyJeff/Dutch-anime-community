// NightCard is "Vannacht mee naar huis" on Start for the event team, on a con of more days: per thing on the packing list
// who takes it home tonight, or that it stays at the stand. "Laten weten" saves it and tells them.

import { useState } from 'react';

import type { ConEditionDay, LoadedConEdition } from '@/data/events/conEdition';
import { useArrangeNight } from '@/data/events/packing';
import { formatTimeOfDay, formatWeekday } from '@/lib/formatDates';
import { formatList } from '@/lib/formatList';
import { getFirstName } from '@/lib/members/getFirstName';
import Button from '@/materials/basics/Button/Button';
import Card from '@/materials/components/Card/Card';
import Field from '@/materials/forms/Field/Field';
import Select from '@/materials/forms/Select/Select';

export type NightCardProps = {
	// The con, with its packing list and its staff.
	edition: LoadedConEdition;
	// The day the night comes after.
	day: ConEditionDay;
	// The con's next day, when everything has to be back.
	nextDay: ConEditionDay;
};

// What stays at the stand in the choice of who takes a thing.
const AT_STAND = '';

const NightCard = ({
	edition,
	day,
	nextDay,
}: NightCardProps) => {
	const arrangeNight = useArrangeNight();
	const { packing, packingNights, staff } = edition;
	const savedPicks = new Map(packingNights.filter((night) => night.day_id === day.id).map((night) => [night.item_id, night.staff_id]));
	// Who takes each thing, by the thing's id, while it is being chosen. Undefined until something changes.
	const [draft, setDraft] = useState<Map<number, number>>();
	const picks = draft ?? savedPicks;
	const takers = staff.filter((person) => [...picks.values()].includes(person.id));
	const names = takers.map((person) => getFirstName(person.name));
	const told = takers.filter((person) => person.memberId !== undefined && !person.isMe).map((person) => getFirstName(person.name));
	const toTell = takers.filter((person) => person.memberId === undefined).map((person) => getFirstName(person.name));
	let hint = 'Alles blijft op de stand.';

	if (told.length > 0) {
		hint = `${formatList(told)} ${told.length === 1 ? 'krijgt' : 'krijgen'} een melding.`;
	} else if (takers.length > 0) {
		hint = 'Er gaat iets mee naar huis.';
	}

	if (toTell.length > 0) {
		hint = `${hint} ${formatList(toTell)} ${toTell.length === 1 ? 'heeft' : 'hebben'} geen account: laat het zelf weten.`;
	}

	const handleChange = (itemId: number, staffId: string | null) => {
		const next = new Map(picks);

		if (staffId) {
			next.set(itemId, Number(staffId));
		} else {
			next.delete(itemId);
		}

		setDraft(next);
	};

	return (
		<Card
			variant="filled"
			title="Vannacht mee naar huis"
			note={`${formatWeekday(nextDay)} ${formatTimeOfDay(nextDay.opensAt)} terug`}
		>
			{packing.map((item) => {
				const owner = staff.find((person) => person.id === item.staff_id);

				return (
					<Field
						key={item.id}
						layout="row"
						label={item.name}
						description={owner ? `Van ${getFirstName(owner.name)}` : undefined}
					>
						<Select
							size="small"
							items={[
								{
									value: AT_STAND,
									label: 'Blijft op de stand',
								},
								...staff.map((person) => ({
									value: String(person.id),
									label: getFirstName(person.name),
								})),
							]}
							value={String(picks.get(item.id) ?? AT_STAND)}
							onValueChange={(staffId) => handleChange(item.id, staffId)}
						/>
					</Field>
				);
			})}
			<p className="body is-small">{hint}</p>
			<div>
				<Button
					value="Laten weten"
					// Saying that everything stays counts too, so the button waits only while nothing changed since the last time.
					disabled={day.nightArrangedAt !== undefined && draft === undefined}
					isPending={arrangeNight.isPending}
					onClick={() => arrangeNight.mutate({
						dayId: day.id,
						picks: [...picks].map(([itemId, staffId]) => ({
							itemId,
							staffId,
						})),
						names,
					}, { onSuccess: () => setDraft(undefined) })}
				/>
			</div>
		</Card>
	);
};

export default NightCard;
