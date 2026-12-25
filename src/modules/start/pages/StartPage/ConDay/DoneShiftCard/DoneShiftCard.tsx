import { formatDate, formatDateTitle, formatTimeOfDay } from '@/lib/formatDates';
import { getFirstName } from '@/lib/getFirstName';
import ListItem from '@/materials/components/ListItem/ListItem';
import Checkbox from '@/materials/forms/Checkbox/Checkbox';
import type { ConEditionDay, LoadedConEdition } from '@/modules/events/data/conEdition';
import { useTickTakeHomeItem } from '@/modules/events/data/packing';
import { findNextConDay } from '@/modules/events/lib/calculateConDay';
import { buildStaffDay } from '@/modules/events/lib/calculateRoster';
import type { OwnShift } from '@/modules/events/lib/calculateRoster';
import ShiftCard from '@/modules/start/pages/StartPage/ConDay/ShiftCard/ShiftCard';

type TakeHomeListProps = {
	// The con of today, whose loaded data the tick goes into.
	edition: LoadedConEdition;
	// The things the viewer brought, which go home with them.
	items: LoadedConEdition['packing'];
};

// What goes home with the viewer at the end of their day, to tick once it is back in their bag. The tick shows at once
// and is saved in the background (is_taken_home).
const TakeHomeList = ({
	edition,
	items,
}: TakeHomeListProps) => {
	const tickItem = useTickTakeHomeItem(edition.loaded.event.id, edition.loaded.ownMemberId);

	return (
		<div className="done-shift-card-list">
			<p className="body is-small done-shift-card-title">Mee naar huis</p>
			{items.map((item) => (
				<Checkbox
					key={item.id}
					variant="row"
					label={item.name}
					description="Bij jou"
					checked={item.is_taken_home}
					onCheckedChange={(checked) => tickItem.mutate({
						itemId: item.id,
						isTakenHome: checked,
					})}
				/>
			))}
		</div>
	);
};

type TonightListProps = {
	// The con, for who brought each thing.
	edition: LoadedConEdition;
	// What the viewer takes home tonight.
	items: LoadedConEdition['packing'];
	// The con's next day, when it has to be back.
	nextDay: ConEditionDay;
};

// What the viewer takes home tonight because it cannot stay at the stand, with whose it is and when it has to be back.
const TonightList = ({
	edition,
	items,
	nextDay,
}: TonightListProps) => (
	<div className="done-shift-card-list">
		<p className="body is-small done-shift-card-title">Neem vannacht mee</p>
		<ul>
			{items.map((item) => {
				const owner = edition.staff.find((person) => person.id === item.staff_id);
				const back = `${formatDate(nextDay.date, 'weekday')} ${formatTimeOfDay(nextDay.opensAt)} terug`;

				return (
					<ListItem
						key={item.id}
						icon="box"
						title={item.name}
						sub={[owner && !owner.isMe && `Van ${getFirstName(owner.name)}`, back].filter(Boolean).join(' · ')}
					/>
				);
			})}
		</ul>
	</div>
);

export type DoneShiftCardProps = {
	// The con of today, with its staff and what the viewer brought.
	edition: LoadedConEdition;
	// Today among the con's days.
	today: ConEditionDay;
	// Whether the viewer is back on a later day of the con: then the stand stays with their things in it.
	hasNextDay: boolean;
};

/**
 * DoneShiftCard is the viewer's shift on a con day once it is over: its times, the day and the stand, who stood with
 * them, and what goes home with them: what they take for the night, on their last day their own things, or that nothing
 * does. Start shows it at the end of their day.
 */
const DoneShiftCard = ({
	edition,
	today,
	hasNextDay,
}: DoneShiftCardProps) => {
	const ownDay = buildStaffDay(edition, edition.ownStaffId ?? -1, today);
	const first = ownDay.stretches[0];
	const last = ownDay.stretches.at(-1);
	const nextDay = findNextConDay(edition.days, today);
	const tonightIds = edition.packingNights.filter((night) => night.day_id === today.id && night.staff_id === edition.ownStaffId).map((night) => night.item_id);
	const tonightItems = edition.packing.filter((item) => tonightIds.includes(item.id));
	// Whoever is back on a later day leaves their own things at the stand until then.
	const ownItems = hasNextDay ? [] : edition.packing.filter((item) => item.staff_id === edition.ownStaffId);

	if (!first || !last) {
		return null;
	}

	const shift: OwnShift = {
		day: today,
		startsAt: first.startsAt,
		endsAt: last.endsAt,
	};
	let nothingText = 'Niets mee naar huis.';

	if (hasNextDay && nextDay) {
		nothingText = today.nightArrangedAt
			? `Niets mee naar huis. De stand blijft staan tot ${formatDate(nextDay.date, 'weekday')}, met jouw spullen erin.`
			: `De stand blijft staan tot ${formatDate(nextDay.date, 'weekday')}, met jouw spullen erin. Moet er iets mee naar huis, dan krijg je een melding.`;
	}

	return (
		<div className="done-shift-card">
			<ShiftCard
				edition={edition}
				shift={shift}
				label="Je shift zit erop · dank je!"
				value={ownDay.text}
				text={[formatDateTitle(today.date, 'weekday'), edition.settings.stand && `Stand ${edition.settings.stand}`].filter(Boolean).join(' · ')}
				isDone
			>
				{tonightItems.length > 0 && nextDay && (
					<TonightList
						edition={edition}
						items={tonightItems}
						nextDay={nextDay}
					/>
				)}
				{ownItems.length > 0 && (
					<TakeHomeList
						edition={edition}
						items={ownItems}
					/>
				)}
				{ownItems.length === 0 && tonightItems.length === 0 && <p className="body is-small done-shift-card-note">{nothingText}</p>}
			</ShiftCard>
		</div>
	);
};

export default DoneShiftCard;
