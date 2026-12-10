import type { LoadedConvention } from '@/data/events/convention';
import { PHONE_QUERY } from '@/design-system/breakpoints.mjs';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { buildRosterUrl } from '@/lib/events/buildEventUrls';
import { buildStaffDay } from '@/lib/events/calculateRoster';
import { findConTasks } from '@/lib/events/findConTasks';
import { formatDate, formatWeekday } from '@/lib/formatDates';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Icon from '@/materials/basics/Icon/Icon';
import Interactive from '@/materials/basics/Interactive/Interactive';
import Tag from '@/materials/basics/Tag/Tag';
import Card from '@/materials/components/Card/Card';
import FactList from '@/materials/components/FactList/FactList';
import type { Fact } from '@/materials/components/FactList/FactList';
import CountBar from '@/materials/dashboard/CountBar/CountBar';
import Person from '@/materials/dashboard/events/Person/Person';

// The "Overzicht" tab of a con, for the event team: at a glance how full the roster is and how much is packed, the
// facts of the day, what still needs arranging (a gap, a request, things not packed) and the first of the staff. On a
// phone what to arrange comes first.

type ConOverviewProps = {
	// The con with its roster, staff and packing list.
	convention: LoadedConvention;
	// The name of the contact person (who made the con). Defaults to none: no "Contact" line.
	contactName?: string;
	// The address of the con's "Staff" tab.
	staffUrl: string;
};

// How many staff show on the card; the rest are under the "Staff" tab.
const STAFF_PREVIEW = 3;

// "Za 8:30": the weekday with a capital, without the dot Dutch puts after a short weekday.
const formatSetupLabel = (date: Date): string => {
	const text = formatDate(date, 'shortWeekdayTime');

	return text.charAt(0).toUpperCase() + text.slice(1);
};

const ConOverview = ({
	convention,
	contactName,
	staffUrl,
}: ConOverviewProps) => {
	const { loaded, settings, days, staff, packing } = convention;
	const isPhone = useMediaQuery(PHONE_QUERY);
	const eventId = loaded.event.id;
	const blocks = days.flatMap((day) => day.blocks);
	let enoughBlocks = 0;

	for (const block of blocks) {
		if (block.staffIds.length >= settings.min_per_block) {
			enoughBlocks += 1;
		}
	}

	const packedCount = packing.filter((item) => item.is_packed).length;
	const tasks = findConTasks(convention, isPhone);
	const onTheDay: Fact[] = [];

	if (settings.setup_at) {
		onTheDay.push({
			label: 'Opbouw',
			value: formatSetupLabel(new Date(settings.setup_at)),
		});
	}

	if (days.length > 0) {
		onTheDay.push({
			label: 'Open',
			value: days.map((day, index) => `${index === 0 ? formatWeekday(day).slice(0, 2) : formatWeekday(day, true)} ${day.opensAt} – ${day.closesAt}`).join(', '),
		});
	}

	if (settings.staff_entrance) {
		onTheDay.push({
			label: 'Ingang staff',
			value: settings.staff_entrance,
		});
	}

	if (settings.stand) {
		onTheDay.push({
			label: 'Stand',
			value: settings.stand,
		});
	}

	if (contactName) {
		onTheDay.push({
			label: 'Contact',
			value: contactName,
		});
	}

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
						url: buildRosterUrl(eventId),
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
				<Card
					variant="outline"
					title="Op de dag"
					action={{
						icon: 'edit',
						ariaLabel: 'Op de dag aanpassen',
						url: `/dashboard/evenementen/plannen/?id=${eventId}`,
					}}
				>
					{onTheDay.length > 0 && <FactList items={onTheDay} />}
					{onTheDay.length === 0 && <p className="body is-small">Nog niets ingevuld. Zet de dagen, de opbouw en de stand bij Aanpassen.</p>}
				</Card>
			</Column>

			<Column
				span={{
					default: 12,
					desktop: 7,
				}}
				className="con-overview-todo"
			>
				<Card
					variant="outline"
					title="Te regelen"
				>
					{tasks.length === 0 && <p className="body is-small">Niets te regelen: elk blok heeft genoeg mensen en alles is ingepakt.</p>}
					{tasks.length > 0 && (
						<ul className="con-todo">
							{tasks.map((task) => (
								<li
									key={task.key}
									className="con-todo-item"
								>
									<Interactive url={task.url}>
										<span className={`con-todo-icon is-${task.tone}`}>
											<Icon name={task.icon} />
										</span>
										<span className="con-todo-text">
											<span className="body is-small con-todo-title">{task.title}</span>
											<span className="body is-caption con-todo-sub">{task.sub}</span>
										</span>
										{task.count !== undefined && (
											<Tag
												value={String(task.count)}
												tone="count"
											/>
										)}
										<Icon name="chevron-right" />
									</Interactive>
								</li>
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
						url: staffUrl,
					}}
				>
					{staff.length === 0 && <p className="body is-small">Nog niemand. Voeg staff toe onder Staff.</p>}
					{staff.slice(0, STAFF_PREVIEW).map((person) => (
						<Person
							key={person.id}
							name={person.name}
							avatarUrl={person.avatarUrl}
							role={days
								.map((day, index) => {
									const text = buildStaffDay(convention, person.id, day).text;
									const weekday = formatWeekday(day, true);

									return `${index === 0 ? weekday.charAt(0).toUpperCase() + weekday.slice(1) : weekday} ${text}`;
								})
								.join(' · ')}
						/>
					))}
				</Card>
			</Column>
		</Columns>
	);
};

export default ConOverview;
