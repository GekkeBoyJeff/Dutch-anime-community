import { PHONE_QUERY } from '@/design-system/breakpoints.mjs';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { capitalize } from '@/lib/capitalize';
import { formatDate, formatDateTitle, formatTimeOfDay } from '@/lib/formatDates';
import { buildEditEventUrl, buildEventPageUrl } from '@/lib/urls/buildEventUrls';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Stack from '@/materials/basics/Stack/Stack';
import Card from '@/materials/components/Card/Card';
import FactList from '@/materials/components/FactList/FactList';
import type { Fact } from '@/materials/components/FactList/FactList';
import ListItem from '@/materials/components/ListItem/ListItem';
import CountBar from '@/materials/dashboard/CountBar/CountBar';
import EventPublishChecklist from '@/modules/events/components/EventPublishChecklist/EventPublishChecklist';
import type { LoadedConEdition } from '@/modules/events/data/conEdition';
import { buildStaffDay } from '@/modules/events/lib/calculateRoster';
import { findConTasks } from '@/modules/events/lib/findConTasks';

export type ConOverviewProps = {
	// The con with its roster, staff and packing list.
	edition: LoadedConEdition;
	// The name of the contact person (who made the con). Defaults to none: no "Contact" line.
	contactName?: string;
};

// How many staff show on the card; the rest are under the "Staff" tab.
const STAFF_PREVIEW = 3;

// "Za 8:30": the weekday with a capital, without the dot Dutch puts after a short weekday.
const formatSetupLabel = (date: Date): string => {
	return formatDateTitle(date, 'shortWeekdayTime');
};

// "Op de dag": when setting up starts, the opening hours per day, the staff entrance, the stand and the contact, as far
// as they are filled in.
const buildOnTheDayFacts = (edition: LoadedConEdition, contactName: string | undefined): Fact[] => {
	const { settings, days } = edition;
	const facts: Fact[] = [];

	if (settings.setup_at) {
		facts.push({
			label: 'Opbouw',
			value: formatSetupLabel(new Date(settings.setup_at)),
		});
	}

	if (days.length > 0) {
		facts.push({
			label: 'Open',
			value: days.map((day, index) => `${index === 0 ? formatDateTitle(day.date, 'shortWeekday') : formatDate(day.date, 'shortWeekday')} ${formatTimeOfDay(day.opensAt)} – ${formatTimeOfDay(day.closesAt)}`).join(', '),
		});
	}

	if (settings.staff_entrance) {
		facts.push({
			label: 'Ingang staff',
			value: settings.staff_entrance,
		});
	}

	if (settings.stand) {
		facts.push({
			label: 'Stand',
			value: settings.stand,
		});
	}

	if (contactName) {
		facts.push({
			label: 'Contact',
			value: contactName,
		});
	}

	return facts;
};

// What someone of the staff does each day of the con, under their name: "Za 10:00 – 14:00 · zo Hele dag".
const formatStaffDays = (edition: LoadedConEdition, staffId: number): string => {
	const dayTexts = edition.days.map((day, index) => {
		const text = buildStaffDay(edition, staffId, day).text;
		const weekday = formatDate(day.date, 'shortWeekday');

		return `${index === 0 ? capitalize(weekday) : weekday} ${text}`;
	});

	return dayTexts.join(' · ');
};

/**
 * ConOverview is the "Overzicht" tab of a con, for the event team: at a glance how full the roster is and how much is
 * packed, the facts of the day, what still needs arranging (a gap, a request, things not packed) and the first of the
 * staff; for a draft also what it still needs before it can be published. On a phone what to arrange comes first.
 */
const ConOverview = ({
	edition,
	contactName,
}: ConOverviewProps) => {
	const { loaded, settings, days, staff, packing } = edition;
	const { event } = loaded;
	const isPhone = useMediaQuery(PHONE_QUERY);
	const eventId = event.id;
	const blocks = days.flatMap((day) => day.blocks);
	let enoughBlocks = 0;

	for (const block of blocks) {
		if (block.staffIds.length >= settings.min_per_block) {
			enoughBlocks += 1;
		}
	}

	const packedCount = packing.filter((item) => item.is_packed).length;
	const tasks = findConTasks(edition, isPhone);
	const onTheDay = buildOnTheDayFacts(edition, contactName);

	return (
		<Columns className="con-overview">
			<Column
				span={{
					default: 12,
					desktop: 7,
				}}
			>
				<Card
					variant="outline"
					title="In één oogopslag"
					link={{
						value: 'Rooster',
						url: buildEventPageUrl(eventId, 'rooster'),
					}}
				>
					<CountBar
						label="Blokken met genoeg mensen"
						value={enoughBlocks}
						max={blocks.length}
						ariaLabel={`${enoughBlocks} van ${blocks.length} blokken met genoeg mensen`}
					/>
					<CountBar
						label="Meenemen ingepakt"
						value={packedCount}
						max={packing.length}
						ariaLabel={`${packedCount} van ${packing.length} ingepakt`}
					/>
				</Card>
			</Column>

			<Column
				span={{
					default: 12,
					desktop: 5,
				}}
			>
				<Stack>
					{event.status === 'concept' && (
						<EventPublishChecklist
							kind={event.kind}
							hasWhenAndWhere={Boolean(event.place)}
							hasPhoto={Boolean(event.photo_path)}
							photoName={event.photo_path?.split('/').at(-1)}
						/>
					)}

					<Card
						variant="outline"
						title="Op de dag"
						action={{
							icon: 'edit',
							ariaLabel: 'Op de dag aanpassen',
							url: buildEditEventUrl(edition.loaded.event),
						}}
					>
						{onTheDay.length > 0 && <FactList items={onTheDay} />}
						{onTheDay.length === 0 && <p className="body is-small">Nog niets ingevuld. Zet de dagen, de opbouw en de stand bij Aanpassen.</p>}
					</Card>
				</Stack>
			</Column>

			<Column
				span={{
					default: 12,
					desktop: 7,
				}}
				className="is-first"
			>
				<Card
					variant="outline"
					title="Te regelen"
				>
					{tasks.length === 0 && <p className="body is-small">Niets te regelen: elk blok heeft genoeg mensen en alles is ingepakt.</p>}
					{tasks.length > 0 && (
						<ul>
							{tasks.map(({ key, ...item }) => (
								<ListItem
									key={key}
									{...item}
									trailingIcon="chevron-right"
								/>
							))}
						</ul>
					)}
				</Card>
			</Column>

			<Column
				span={{
					default: 12,
					desktop: 5,
				}}
			>
				<Card
					variant="outline"
					title={`Staff · ${staff.length}`}
					link={{
						value: 'Staff',
						url: buildEventPageUrl(eventId, 'staff'),
					}}
				>
					{staff.length === 0 && <p className="body is-small">Nog niemand. Voeg staff toe onder Staff.</p>}
					<ul>
						{staff.slice(0, STAFF_PREVIEW).map((person) => (
							<ListItem
								key={person.id}
								avatar={{ src: person.avatarUrl }}
								title={person.name}
								sub={formatStaffDays(edition, person.id)}
							/>
						))}
					</ul>
				</Card>
			</Column>
		</Columns>
	);
};

export default ConOverview;
