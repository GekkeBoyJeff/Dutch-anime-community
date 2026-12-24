import { PHONE_QUERY } from '@/design-system/breakpoints.mjs';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { capitalize } from '@/lib/capitalize';
import { formatDate, formatDateTitle, formatTimeSpan } from '@/lib/formatDates';
import { formatList } from '@/lib/formatList';
import { getFirstName } from '@/lib/getFirstName';
import Chip from '@/materials/components/Chip/Chip';
import SidePanel from '@/materials/dashboard/SidePanel/SidePanel';
import CheckboxGroup from '@/materials/forms/CheckboxGroup/CheckboxGroup';
import type { ConEditionBlock, ConEditionDay, ConEditionStaff, LoadedConEdition } from '@/modules/events/data/conEdition';
import { buildStaffDay, canStandInBlock, countShortBy, findOpenAsk, getStaffFace, isRosterHidden } from '@/modules/events/lib/calculateRoster';
import { formatNotified, formatToTell } from '@/modules/events/lib/describeRoster';

// What ticking someone does: 'plan' puts them in the block, 'ask' asks them whether they can.
export type BlockPanelWay = 'plan' | 'ask';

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
		words.push(`nog niets op ${formatDate(day.date, 'weekday')}`);
	} else {
		words.push(text);
	}

	if (note) {
		words.push(`“${note}”`);
	}

	return capitalize(words.filter(Boolean).join(' · '));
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

// Why someone cannot be asked about a block, or undefined when they can: without an account they cannot answer, and
// whoever has no block that day is not at the con.
const findAskObstacle = (edition: LoadedConEdition, person: ConEditionStaff, block: ConEditionBlock, day: ConEditionDay): string | undefined => {
	const answer = findOpenAsk(edition, block)?.answers.find((item) => item.staffId === person.id);

	if (person.memberId === undefined) {
		return 'Geen account · bel of app zelf';
	}

	if (answer) {
		return answer.canHelp === false ? 'Gevraagd · kan niet' : 'Gevraagd · nog geen antwoord';
	}

	return day.blocks.some((item) => item.staffIds.includes(person.id)) ? undefined : `Staat ${formatDate(day.date, 'weekday')} niet op de con`;
};

// What the panel says above the choices, on its button and under them, for each way and for who is ticked.
const getPanelWords = (way: BlockPanelWay, isHidden: boolean, block: ConEditionBlock, chosen: ConEditionStaff[]) => {
	const names = formatList(chosen.map((person) => getFirstName(person.name)));

	if (way === 'ask') {
		const asked = chosen.length === 1 ? names : `${chosen.length} mensen`;

		return {
			choiceTitle: 'Wie kan misschien · kies er één of meer',
			confirmLabel: chosen.length > 0 ? `Vraag ${asked}` : 'Vragen',
			hint: 'Ze krijgen een melding. Wie het eerst ja zegt, staat erin; de anderen horen dat het geregeld is.',
		};
	}

	const confirmLabel = chosen.length > 0 ? `${names} inplannen` : 'Inplannen';

	if (isHidden) {
		return {
			choiceTitle: 'Kan dan · kies er één of meer',
			confirmLabel,
			hint: ['Ze zien het pas als jij het rooster verstuurt.', formatToTell(chosen)].filter(Boolean).join(' '),
		};
	}

	return {
		choiceTitle: `Vrij om ${formatDate(block.startsAt, 'time')} · kies er één of meer`,
		confirmLabel,
		hint: formatNotified(chosen) || 'De staff ziet een gat ook in de app en kan zich zelf inschrijven.',
	};
};

export type BlockPanelProps = {
	// The con, for its staff, who can come when, and the minimum and the maximum per block.
	edition: LoadedConEdition;
	// The block to put people in, which has not started.
	block: ConEditionBlock;
	// The day it is on.
	day: ConEditionDay;
	// What ticking someone does (see BlockPanelWay). Defaults to 'plan'.
	way?: BlockPanelWay;
	// The ids of the staff ticked, as text.
	chosenIds: string[];
	// Whether they are being put in, or asked.
	isPending: boolean;
	// Called with the ids ticked after every tick.
	onChosenIdsChange: (chosenIds: string[]) => void;
	// Called by the main button with who is ticked: "… inplannen", or "Vraag 3 mensen".
	onConfirm: (people: ConEditionStaff[]) => void;
	// Goes to the other way: "Zelf iemand inplannen" while asking, "Iemand vragen" while planning. Defaults to none: only
	// a con day has both.
	onWayChange?: (way: BlockPanelWay) => void;
	// Called by the × of someone who stands in the block. Defaults to none: no ×, because the roster is out and leaving a
	// block takes a request.
	onRemove?: (person: ConEditionStaff) => void;
	// Called when the sheet closes on a phone.
	onClose: () => void;
};

/**
 * BlockPanel is the panel beside a con's roster for one block: who stands in it now, and who could, one or more to
 * tick, with whoever cannot greyed under them. Whoever is ticked is put in, no more than fit in the block, or on a con
 * day asked, with whoever says yes first standing in it (see BlockPanelWay). The roster saves it; while it is dealt
 * out, someone who stands in the block can be taken out again.
 */
const BlockPanel = ({
	edition,
	block,
	day,
	way = 'plan',
	chosenIds,
	isPending,
	onChosenIdsChange,
	onConfirm,
	onWayChange,
	onRemove,
	onClose,
}: BlockPanelProps) => {
	const isPhone = useMediaQuery(PHONE_QUERY);
	const { settings, staff } = edition;
	const isAsking = way === 'ask';
	const everyone = findCandidates(edition, block, day);
	const candidates = isAsking
		? everyone.map((candidate) => {
			const obstacle = findAskObstacle(edition, candidate.person, block, day);

			return {
				...candidate,
				description: obstacle ?? candidate.description,
				canStand: candidate.canStand && obstacle === undefined,
			};
		})
		: everyone;
	const able = candidates.filter((candidate) => candidate.canStand);
	const unable = candidates.filter((candidate) => !candidate.canStand);
	const chosen = able.filter((candidate) => chosenIds.includes(String(candidate.person.id))).map((candidate) => candidate.person);
	const standing = block.staffIds.map((staffId) => staff.find((item) => item.id === staffId)).filter((person) => person !== undefined);
	// Asking has no limit: only who says yes first gets the place.
	const isFull = !isAsking && standing.length + chosen.length >= settings.max_per_block;
	const shortBy = countShortBy(block, settings);
	const {
		confirmLabel,
		choiceTitle,
		hint,
	} = getPanelWords(way, isRosterHidden(settings), block, chosen);

	return (
		<SidePanel
			className="block-panel"
			title={`${formatDateTitle(day.date, 'weekday')} ${formatTimeSpan(block.startsAt, block.endsAt)}`}
			text={shortBy > 0
				? `${standing.length} van min. ${settings.min_per_block} · nog ${shortBy} nodig`
				: `${standing.length} van max. ${settings.max_per_block}`}
			tag={shortBy > 0
				? {
					value: `${shortBy} tekort`,
					tone: 'red',
				}
				: undefined}
			confirmLabel={confirmLabel}
			isConfirmDisabled={chosen.length === 0}
			isConfirmPending={isPending}
			onConfirm={() => onConfirm(chosen)}
			action={onWayChange && {
				value: isAsking ? 'Zelf iemand inplannen' : 'Iemand vragen',
				variant: 'outline',
				onClick: () => onWayChange(isAsking ? 'plan' : 'ask'),
			}}
			isSheet={isPhone}
			onClose={onClose}
		>
			{standing.length > 0 && (
				<div className="block-panel-group">
					<p className="body is-small block-panel-title">Er staan nu</p>
					<div className="block-panel-chips">
						{standing.map((person) => (
							<Chip
								key={person.id}
								avatar={{ src: person.avatarUrl }}
								value={getFirstName(person.name)}
								onRemove={onRemove && (() => onRemove(person))}
							/>
						))}
					</div>
				</div>
			)}
			<div className="block-panel-group">
				<p className="body is-small block-panel-title">{choiceTitle}</p>
				{able.length === 0 && <p className="body is-small">Niemand. Iedereen staat er al, of kan dan niet.</p>}
				{able.length > 0 && (
					<CheckboxGroup
						variant="card"
						controlPosition="end"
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
					<p className="body is-small block-panel-title">{isAsking ? 'Niet te vragen' : 'Kan niet'}</p>
					<CheckboxGroup
						variant="card"
						controlPosition="end"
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
		</SidePanel>
	);
};

export default BlockPanel;
