// What: one day of a con's roster as DayCalendar draws it: the programme beside it, and who stands on the stand, either
// per person in lanes with how many stand per block, or per block with its faces, to look at or to tick.
// Why: the con's "Rooster", "Mijn blokken" and Start on the con day show the same day, and must count it the same way.
// Use: <DayCalendar {...buildRosterCalendar(edition, day, 'people', { now, hasProgramme: true })} />

import { MILLISECONDS_PER_MINUTE, MILLISECONDS_PER_HOUR } from '@/lib/durations';
import { formatDate, formatTimeSpan, getDutchDay } from '@/lib/formatDates';
import { formatList } from '@/lib/formatList';
import { getFirstName } from '@/lib/getFirstName';
import type { DayCalendarCount, DayCalendarItem, DayCalendarProps } from '@/modules/events/components/DayCalendar/DayCalendar';
import type { ConEditionBlock, ConEditionDay, ConEditionStaff, ConEditionWithdrawal, LoadedConEdition } from '@/modules/events/data/conEdition';
import { getConDayHours, getConDayMoment } from '@/modules/events/lib/calculateConDay';
import { buildStaffDay, countShortBy, findLateArrival, findLateInBlock, findOpenAsk, getStaffFace, isRosterHidden } from '@/modules/events/lib/calculateRoster';
import type { Tables } from '@/types/database.types';

// How long a part of the programme without a length of its own stands on the day.
const PROGRAMME_MINUTES = 30;

// Choosing blocks ("Mijn blokken"): what the viewer ticked so far, and what they may change.
export type RosterChoice = {
	// The blocks the viewer ticked.
	blockIds: Set<number>;
	// Whether a block can be ticked or unticked now.
	canToggle: (block: ConEditionBlock) => boolean;
	// Called when a block is ticked or unticked.
	onToggle: (block: ConEditionBlock, checked: boolean) => void;
};

// 'people': each person's stretch of blocks in lanes, as many lanes as a block may hold, and how many stand per block at
// the end; 'blocks': one item per block with its faces, for a phone and for choosing blocks.
export type RosterCalendarLayout = 'people' | 'blocks';

export type RosterCalendarOptions = {
	// The moment shown: what is over fades, and the day gets a line for now.
	now: Date;
	// Whether the programme stands beside the roster.
	hasProgramme: boolean;
	// The gap or the request worked on beside the calendar: its item gets a ring. Defaults to none.
	selected?: { blockId?: number; requestId?: number };
	// The places planned in during this visit, as `${blockId}:${staffId}`: their person is green. Defaults to none.
	newEntries?: Set<string>;
	// Called by a block that has not started, to see who can stand in it: an open place in it, on a phone the block
	// itself, and while the roster is dealt out also someone who stands in it. Defaults to none: nothing can be pressed.
	onOpenBlock?: (block: ConEditionBlock) => void;
	// Called by a person who asked to get out, to decide it. Defaults to none: the request cannot be pressed.
	onOpenRequest?: (request: ConEditionWithdrawal) => void;
	// Called by a part of the programme that is not over, to change it. Defaults to none: it cannot be pressed.
	onOpenPart?: (part: Tables<'programme_items'>) => void;
	// Who decides a request to get out ("Name"), in the viewer's own block that they asked out of. Defaults to none: the
	// block does not say so.
	contactName?: string;
	// Choosing blocks: the blocks get a box to tick and say how many places are left. Defaults to none.
	choice?: RosterChoice;
};

// When the day opens and closes: its first and last block, or its opening hours while it has no blocks.
const findDayHours = (day: ConEditionDay) => {
	const hours = getConDayHours(day);

	return {
		opensAt: day.blocks[0]?.startsAt ?? hours.opensAt,
		closesAt: day.blocks.at(-1)?.endsAt ?? hours.closesAt,
	};
};

// The people who stand in a block, in the order they joined.
const findBlockStaff = (edition: LoadedConEdition, block: ConEditionBlock): ConEditionStaff[] => block.staffIds
	.map((staffId) => edition.staff.find((person) => person.id === staffId))
	.filter((person) => person !== undefined);

// The setting up, the doors opening, the parts of the programme that day and closing, each faded once it is over. The
// setting up names who stands in the first block.
const buildProgrammeItems = (edition: LoadedConEdition, day: ConEditionDay, { now, onOpenPart }: RosterCalendarOptions): DayCalendarItem[] => {
	const { opensAt, closesAt } = findDayHours(day);
	const setupAt = edition.settings.setup_at ? new Date(edition.settings.setup_at) : undefined;
	const items: DayCalendarItem[] = [];

	if (setupAt && getDutchDay(setupAt) === day.day && setupAt < opensAt) {
		const firstBlock = day.blocks[0];
		const names = firstBlock ? findBlockStaff(edition, firstBlock).map((person) => getFirstName(person.name)) : [];

		items.push({
			id: 'setup',
			startsAt: setupAt,
			endsAt: opensAt,
			title: `${formatDate(setupAt, 'time')} Opbouw`,
			text: names.length > 0 ? formatList(names) : undefined,
			look: opensAt <= now ? 'past' : 'default',
		});
	}

	items.push({
		id: 'opens',
		startsAt: opensAt,
		title: `${formatDate(opensAt, 'time')} Deuren open`,
		look: opensAt <= now ? 'past' : 'default',
	});

	// A part without a day is on every day.
	for (const part of edition.programme.filter((item) => item.day === null || item.day === day.day)) {
		const startsAt = getConDayMoment(day.day, part.starts_at.slice(0, 5));
		const endsAt = new Date(startsAt.getTime() + (part.duration_minutes ?? PROGRAMME_MINUTES) * MILLISECONDS_PER_MINUTE);

		items.push({
			id: `part-${part.id}`,
			startsAt,
			endsAt,
			title: `${formatDate(startsAt, 'time')} ${part.title}`,
			text: part.note ?? undefined,
			look: endsAt <= now ? 'past' : 'default',
			onClick: onOpenPart && endsAt > now ? () => onOpenPart(part) : undefined,
		});
	}

	items.push({
		id: 'closes',
		startsAt: closesAt,
		title: `${formatDate(closesAt, 'time')} Dicht`,
		look: closesAt <= now ? 'past' : 'default',
	});

	return items;
};

// The open request of someone to get out of a stretch, when there is one.
const findStretchRequest = (edition: LoadedConEdition, staffId: number, startsAt: Date, endsAt: Date) => edition.withdrawals.find((request) => (
	request.staff_id === staffId && new Date(request.starts_at) < endsAt && new Date(request.ends_at) > startsAt
));

// Whether someone is new in a block: planned in during this visit, or the one who said yes when the staff was asked.
const isNewInBlock = (edition: LoadedConEdition, block: ConEditionBlock, staffId: number, options: RosterCalendarOptions): boolean => (
	options.newEntries?.has(`${block.id}:${staffId}`) === true
	|| edition.shiftAsks.some((ask) => ask.blockId === block.id && ask.filledBy === staffId)
);

// One person's stretch of blocks: their first name ("Jij" for the viewer) and its times, dark for the viewer, green when
// a block of it is new (isNewInBlock; "langer" when it made the stretch longer), purple when they asked to
// get out, faded once it is over. Someone who comes later stands in it from then, with the time before hatched.
const buildPersonItem = (
	edition: LoadedConEdition,
	person: ConEditionStaff,
	stretch: { startsAt: Date; endsAt: Date },
	blocks: ConEditionBlock[],
	options: RosterCalendarOptions,
): DayCalendarItem => {
	const request = findStretchRequest(edition, person.id, stretch.startsAt, stretch.endsAt);
	const stretchBlocks = blocks.filter((block) => block.startsAt >= stretch.startsAt && block.endsAt <= stretch.endsAt);
	const newCount = stretchBlocks.filter((block) => isNewInBlock(edition, block, person.id, options)).length;
	const late = findLateArrival(edition, person.id, stretch.startsAt);
	const span = late ? `rond ${formatTimeSpan(late.arrivesAt, stretch.endsAt)}` : formatTimeSpan(stretch.startsAt, stretch.endsAt);
	const item: DayCalendarItem = {
		id: `person-${person.id}-${stretch.startsAt.getTime()}`,
		startsAt: stretch.startsAt,
		endsAt: stretch.endsAt,
		presentFrom: late?.arrivesAt,
		title: person.isMe ? 'Jij' : getFirstName(person.name),
		text: span,
		face: getStaffFace(person),
		look: person.isMe ? 'mine' : 'default',
	};
	const nextBlock = stretchBlocks.find((block) => !block.hasStarted);

	// While the roster is dealt out, pressing someone opens their block, where they can be taken out again.
	if (nextBlock && options.onOpenBlock && isRosterHidden(edition.settings)) {
		item.onClick = () => options.onOpenBlock?.(nextBlock);
	}

	if (stretch.endsAt <= options.now) {
		item.look = 'past';
	} else if (request) {
		item.look = 'leaving';
		item.text = 'Wil eruit';
		item.isSelected = options.selected?.requestId === request.id;
		item.onClick = options.onOpenRequest ? () => options.onOpenRequest?.(request) : undefined;
	} else if (newCount > 0) {
		item.look = 'new';
		item.text = newCount < stretchBlocks.length ? `${span} · langer` : span;
	}

	return item;
};

// What an open place is called while the roster is still being filled; after that it is an open place to fill.
const OPEN_PLACE_TITLES: Partial<Record<LoadedConEdition['phase'], string>> = {
	open: 'Nog open',
	passing: 'Nog leeg',
	dealing: 'Nog leeg',
};

// What an open place says while the staff is asked to fill it.
const ASKED_TEXT = 'Gevraagd · wacht op ja';

// Everyone's stretches that day, longest first where they start together and the viewer first among equals, then an
// open place in every block that is short, so the people keep the first lanes.
const buildPeopleItems = (edition: LoadedConEdition, day: ConEditionDay, options: RosterCalendarOptions): DayCalendarItem[] => {
	const people: { item: DayCalendarItem; isMe: boolean; order: number }[] = [];

	edition.staff.forEach((person, order) => {
		const { stretches, blocks } = buildStaffDay(edition, person.id, day);

		for (const stretch of stretches) {
			people.push({
				item: buildPersonItem(edition, person, stretch, blocks, options),
				isMe: person.isMe,
				order,
			});
		}
	});

	const sortedPeople = people.toSorted((first, second) => (
		first.item.startsAt.getTime() - second.item.startsAt.getTime()
		|| (second.item.endsAt?.getTime() ?? 0) - (first.item.endsAt?.getTime() ?? 0)
		|| Number(second.isMe) - Number(first.isMe)
		|| first.order - second.order
	));
	const isDealtOut = isRosterHidden(edition.settings);
	const openPlaces = day.blocks.flatMap((block): DayCalendarItem[] => {
		const shortBy = countShortBy(block, edition.settings);
		// While the event team deals out the roster, a block with enough people still shows that more fit in it.
		const hasRoom = isDealtOut && !block.hasStarted && block.staffIds.length < edition.settings.max_per_block;

		if (shortBy === 0 && !hasRoom) {
			return [];
		}

		const isAsked = findOpenAsk(edition, block) !== undefined;
		const text = shortBy > 0 ? `Nog ${shortBy} nodig` : 'Mag nog iemand bij';
		const look = shortBy > 0 ? 'open' : 'free';

		return [{
			id: `open-${block.id}`,
			startsAt: block.startsAt,
			endsAt: block.endsAt,
			title: OPEN_PLACE_TITLES[edition.phase] ?? 'Open plek',
			text: isAsked ? ASKED_TEXT : text,
			look: isAsked ? 'asked' : look,
			isSelected: options.selected?.blockId === block.id,
			onClick: options.onOpenBlock ? () => options.onOpenBlock?.(block) : undefined,
		}];
	});

	return [...sortedPeople.map((person) => person.item), ...openPlaces];
};

// What a block says while the viewer chooses in an open roster: "Jij en 3 anderen" when they ticked it, else how many
// stand in it and how many places are left, or that it is full.
const formatChoiceText = (othersCount: number, isChosen: boolean, max: number): string => {
	if (isChosen) {
		if (othersCount === 0) {
			return 'Alleen jij';
		}

		return othersCount === 1 ? 'Jij en 1 ander' : `Jij en ${othersCount} anderen`;
	}

	if (othersCount >= max) {
		return 'Vol';
	}

	const left = max - othersCount;

	return `${othersCount} staan erin · nog ${left === 1 ? '1 plek' : `${left} plekken`}`;
};

// How many stand in a block, and who of them comes later: "5 op de stand · Name rond 12:30".
const formatStanding = (edition: LoadedConEdition, block: ConEditionBlock, count: number): string => {
	const late = findLateInBlock(edition, block).map(({ person, arrivesAt }) => (
		`${person.isMe ? 'jij' : getFirstName(person.name)} rond ${formatDate(arrivesAt, 'time')}`
	));

	return [`${count} op de stand`, formatList(late)].filter(Boolean).join(' · ');
};

// One block as one item: its times, how many stand in it and their faces. Dark when the viewer stands in it (or ticked
// it), an open place with a dashed edge when it is short, faded when it is full or over. While choosing it gets a box
// to tick where the viewer may change it, and shows the others' faces.
const buildBlockItem = (edition: LoadedConEdition, block: ConEditionBlock, options: RosterCalendarOptions): DayCalendarItem => {
	const { settings } = edition;
	const { choice } = options;
	const blockStaff = findBlockStaff(edition, block);
	const others = blockStaff.filter((person) => !person.isMe);
	const isMine = choice ? choice.blockIds.has(block.id) : blockStaff.some((person) => person.isMe);
	const count = others.length + Number(isMine);
	const shortBy = block.hasStarted ? 0 : Math.max(settings.min_per_block - count, 0);
	const item: DayCalendarItem = {
		id: `block-${block.id}`,
		startsAt: block.startsAt,
		endsAt: block.endsAt,
		title: formatTimeSpan(block.startsAt, block.endsAt),
		text: formatStanding(edition, block, count),
		faces: (choice ? others : blockStaff).map(getStaffFace),
		look: isMine ? 'mine' : 'default',
	};
	const ownRequest = edition.ownStaffId === undefined ? undefined : findStretchRequest(edition, edition.ownStaffId, block.startsAt, block.endsAt);

	if (options.onOpenBlock && !block.hasStarted) {
		item.isSelected = options.selected?.blockId === block.id;
		item.onClick = () => options.onOpenBlock?.(block);
	}

	if (choice) {
		const canToggle = choice.canToggle(block);
		const isFull = others.length >= settings.max_per_block;

		item.isChecked = isMine;
		item.onCheckedChange = canToggle ? (checked: boolean) => choice.onToggle(block, checked) : undefined;

		// While the roster is open the blocks say how many places are left; once it is fixed, how many stand there.
		if (edition.phase === 'open') {
			item.text = formatChoiceText(others.length, isMine, settings.max_per_block);
		}

		if (!isMine && isFull) {
			item.look = 'full';
		}
	}

	if (block.isOver) {
		item.look = 'past';
	} else if (ownRequest && isMine && options.contactName) {
		item.look = 'leaving';
		item.text = `Je vraag ligt bij ${options.contactName}`;
	} else if (findOpenAsk(edition, block)) {
		item.look = 'asked';
		item.text = ASKED_TEXT;
	} else if (edition.ownPlannedBlockIds.has(block.id) || blockStaff.some((person) => isNewInBlock(edition, block, person.id, options))) {
		item.look = 'new';
		item.title = `${item.title} · nieuw`;
	} else if (shortBy > 0 && !isMine) {
		item.look = 'open';
		item.text = `${count} van min. ${settings.min_per_block} · nog ${shortBy} nodig`;
		item.openPlaces = shortBy;
	}

	return item;
};

// How many stand in each block, at the end of the day: "4 van 6", or red "1 tekort".
const buildCounts = (edition: LoadedConEdition, day: ConEditionDay): DayCalendarCount[] => day.blocks.map((block) => {
	const shortBy = countShortBy(block, edition.settings);

	return {
		id: String(block.id),
		startsAt: block.startsAt,
		endsAt: block.endsAt,
		value: String(block.staffIds.length),
		text: shortBy > 0 ? `${shortBy} tekort` : `van ${edition.settings.max_per_block}`,
		isShort: shortBy > 0,
		isPast: block.isOver,
	};
});

// The day from the whole hour before it opens (or the setting up, or the first part of the programme, when earlier)
// to half an hour after it closes.
const findCalendarRange = (edition: LoadedConEdition, day: ConEditionDay, programme: DayCalendarItem[]) => {
	const { opensAt, closesAt } = findDayHours(day);
	let earliest = opensAt.getTime() - MILLISECONDS_PER_HOUR;
	let latest = closesAt.getTime() + MILLISECONDS_PER_HOUR / 2;

	for (const item of programme) {
		earliest = Math.min(earliest, item.startsAt.getTime());
		latest = Math.max(latest, (item.endsAt ?? item.startsAt).getTime());
	}

	return {
		startsAt: new Date(Math.floor(earliest / MILLISECONDS_PER_HOUR) * MILLISECONDS_PER_HOUR),
		endsAt: new Date(latest),
	};
};

export const buildRosterCalendar = (
	edition: LoadedConEdition,
	day: ConEditionDay,
	layout: RosterCalendarLayout,
	options: RosterCalendarOptions,
): DayCalendarProps => {
	const { settings } = edition;
	const programme = options.hasProgramme ? buildProgrammeItems(edition, day, options) : [];
	const isPeople = layout === 'people';

	return {
		...findCalendarRange(edition, day, programme),
		side: options.hasProgramme
			? {
				heading: 'Programma',
				items: programme,
			}
			: undefined,
		main: {
			heading: 'Op de stand',
			sub: isPeople ? `${settings.max_per_block} plekken · min. ${settings.min_per_block}` : undefined,
			items: isPeople ? buildPeopleItems(edition, day, options) : day.blocks.map((block) => buildBlockItem(edition, block, options)),
			lanes: isPeople ? settings.max_per_block : 1,
		},
		counts: isPeople
			? {
				heading: 'Staan er',
				items: buildCounts(edition, day),
			}
			: undefined,
		now: options.now,
	};
};
