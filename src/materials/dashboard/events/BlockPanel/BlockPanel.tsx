// BlockPanel is the panel beside a con's roster for one block: who stands in it now, and who could, one or more to tick,
// with whoever cannot greyed under them. No more can be ticked than fit in the block. The roster saves it; while it is
// dealt out, someone who stands in the block can be taken out again.

import type { ConEditionBlock, ConEditionDay, ConEditionStaff, LoadedConEdition } from '@/data/events/conEdition';
import { buildStaffDay, canStandInBlock, countShortBy, getStaffFace, isRosterHidden } from '@/lib/events/calculateRoster';
import { formatDate, formatTimeSpan, formatWeekday } from '@/lib/formatDates';
import { formatList } from '@/lib/formatList';
import { getFirstName } from '@/lib/members/getFirstName';
import RosterPanel from '@/materials/dashboard/events/RosterPanel/RosterPanel';
import PersonChip from '@/materials/dashboard/PersonChip/PersonChip';
import CheckboxGroup from '@/materials/forms/CheckboxGroup/CheckboxGroup';

// Someone who could stand in a block, with what they do that day.
type BlockCandidate = {
	person: ConEditionStaff;
	description: string;
	// Whether they can, from what they said about the day.
	canStand: boolean;
	// Their place in the list: the lowest first.
	order: number;
};

// What someone can and does on the day of a block, under their name: "Staat er 10:00 – 12:00 · een blok langer", and
// while the event team deals out the roster what they passed on ("Kan 12:00 – 17:00 · nog niets").
const describeCandidate = (edition: LoadedConEdition, person: ConEditionStaff, day: ConEditionDay, isNext: boolean): string => {
	const { text, blocks } = buildStaffDay(edition, person.id, day);
	const note = edition.passedNotes.get(person.id);
	const words: string[] = [];

	if (person.memberId === undefined) {
		words.push('Geen account');
	} else if (isRosterHidden(edition.settings) && !edition.passedNotes.has(person.id)) {
		words.push('Gaf nog niets door');
	}

	if (blocks.length > 0) {
		words.push(`staat er ${text.toLowerCase()}`, isNext ? 'een blok langer' : '');
	} else if (text === 'Nog niets') {
		words.push(`nog niets op ${formatWeekday(day).toLowerCase()}`);
	} else {
		words.push(text);
	}

	if (note) {
		words.push(`“${note}”`);
	}

	const line = words.filter(Boolean).join(' · ');

	return line.charAt(0).toUpperCase() + line.slice(1);
};

// Who from the staff could stand in a block: those standing right before or after it first ("een blok langer"), then
// those with other blocks that day, then those with none, and last whoever said they cannot. Only who is not in the
// block yet.
const findCandidates = (edition: LoadedConEdition, block: ConEditionBlock, day: ConEditionDay): BlockCandidate[] => {
	const candidates = edition.staff.filter((person) => !block.staffIds.includes(person.id));
	const unsortedCandidates = candidates.map((person) => {
		const own = day.blocks.filter((item) => item.staffIds.includes(person.id));
		const isNext = own.some((item) => item.endsAt.getTime() === block.startsAt.getTime() || item.startsAt.getTime() === block.endsAt.getTime());
		const nextOrder = isNext ? 0 : 1;
		const dayOrder = own.length > 0 ? 0 : 2;

		return {
			person,
			description: describeCandidate(edition, person, day, isNext),
			canStand: canStandInBlock(edition, person.id, day, block),
			order: nextOrder + dayOrder,
		};
	});

	return unsortedCandidates.toSorted((first, second) => first.order - second.order);
};

export type BlockPanelProps = {
	// The con, for its staff, who can come when, and the minimum and the maximum per block.
	edition: LoadedConEdition;
	// The block to put people in, which has not started.
	block: ConEditionBlock;
	// The day it is on.
	day: ConEditionDay;
	// The ids of the staff ticked, as text.
	chosenIds: string[];
	// Whether they are being put in.
	isPending: boolean;
	// Called with the ids ticked after every tick.
	onChosenIdsChange: (chosenIds: string[]) => void;
	// Called by "… inplannen" with who is ticked.
	onAssign: (people: ConEditionStaff[]) => void;
	// Called by the × of someone who stands in the block. Defaults to none: no ×, because the roster is out and leaving a
	// block takes a request.
	onRemove?: (person: ConEditionStaff) => void;
	// Called when the sheet closes on a phone.
	onClose: () => void;
};

const BlockPanel = ({
	edition,
	block,
	day,
	chosenIds,
	isPending,
	onChosenIdsChange,
	onAssign,
	onRemove,
	onClose,
}: BlockPanelProps) => {
	const { settings, staff } = edition;
	const candidates = findCandidates(edition, block, day);
	const able = candidates.filter((candidate) => candidate.canStand);
	const unable = candidates.filter((candidate) => !candidate.canStand);
	const chosen = able.filter((candidate) => chosenIds.includes(String(candidate.person.id))).map((candidate) => candidate.person);
	const standing = block.staffIds.map((staffId) => staff.find((item) => item.id === staffId)).filter((person) => person !== undefined);
	const isFull = standing.length + chosen.length >= settings.max_per_block;
	const shortBy = countShortBy(block, settings);
	const told = chosen.filter((person) => person.memberId !== undefined).map((person) => getFirstName(person.name));
	const toTell = chosen.filter((person) => person.memberId === undefined).map((person) => getFirstName(person.name));
	let hint = 'De staff ziet een gat ook in de app en kan zich zelf inschrijven.';

	if (isRosterHidden(settings)) {
		hint = 'Ze zien het pas als jij het rooster verstuurt.';
	} else if (told.length > 0) {
		hint = `${formatList(told)} ${told.length === 1 ? 'krijgt' : 'krijgen'} een melding.`;
	}

	if (toTell.length > 0) {
		hint = `${hint} ${formatList(toTell)} ${toTell.length === 1 ? 'heeft' : 'hebben'} geen account: laat het zelf weten.`;
	}

	return (
		<RosterPanel
			className="block-panel"
			title={`${formatWeekday(day)} ${formatTimeSpan(block.startsAt, block.endsAt)}`}
			text={shortBy > 0
				? `${standing.length} van min. ${settings.min_per_block} · nog ${shortBy} nodig`
				: `${standing.length} van max. ${settings.max_per_block}`}
			tag={shortBy > 0
				? {
					value: `${shortBy} tekort`,
					tone: 'red',
				}
				: undefined}
			confirmLabel={chosen.length > 0 ? `${formatList(chosen.map((person) => getFirstName(person.name)))} inplannen` : 'Inplannen'}
			isConfirmDisabled={chosen.length === 0}
			isConfirmPending={isPending}
			onConfirm={() => onAssign(chosen)}
			onClose={onClose}
		>
			{standing.length > 0 && (
				<div className="block-panel-group">
					<p className="body is-small block-panel-title">Er staan nu</p>
					<div className="block-panel-chips">
						{standing.map((person) => (
							<PersonChip
								key={person.id}
								name={getFirstName(person.name)}
								avatarUrl={person.avatarUrl}
								onRemove={onRemove && (() => onRemove(person))}
							/>
						))}
					</div>
				</div>
			)}
			<div className="block-panel-group">
				<p className="body is-small block-panel-title">
					{isRosterHidden(settings) ? 'Kan dan · kies er één of meer' : `Vrij om ${formatDate(block.startsAt, 'time')} · kies er één of meer`}
				</p>
				{able.length === 0 && <p className="body is-small">Niemand. Iedereen staat er al, of kan dan niet.</p>}
				{able.length > 0 && (
					<CheckboxGroup
						variant="card"
						boxPosition="end"
						ariaLabel="Wie kan"
						value={chosenIds}
						onValueChange={onChosenIdsChange}
						items={able.map(({ person, description }) => ({
							value: String(person.id),
							label: person.name,
							description,
							avatar: getStaffFace(person),
							disabled: isFull && !chosenIds.includes(String(person.id)),
						}))}
					/>
				)}
			</div>
			{unable.length > 0 && (
				<div className="block-panel-group">
					<p className="body is-small block-panel-title">Kan niet</p>
					<CheckboxGroup
						variant="card"
						boxPosition="end"
						ariaLabel="Wie niet kan"
						value={[]}
						onValueChange={() => {}}
						disabled
						items={unable.map(({ person, description }) => ({
							value: String(person.id),
							label: person.name,
							description,
							avatar: getStaffFace(person),
						}))}
					/>
				</div>
			)}
			<p className="body is-caption block-panel-hint">{hint}</p>
		</RosterPanel>
	);
};

export default BlockPanel;
