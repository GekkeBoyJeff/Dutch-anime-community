'use client';

// 'use client' makes this component also run in the browser, as part of the event page that loads the con there.

import { findRosterGaps, buildPackingUrl, buildRosterUrl, countShortBy, buildStaffDay, formatTimeSpan, formatWeekday } from '@/lib/loadConvention';
import type { LoadedConvention } from '@/lib/loadConvention';
import Button from '@/materials/basics/Button/Button';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Icon from '@/materials/basics/Icon/Icon';
import type { IconName } from '@/materials/basics/Icon/Icon';
import Interactive from '@/materials/basics/Interactive/Interactive';
import Link from '@/materials/basics/Link/Link';
import Progress from '@/materials/basics/Progress/Progress';
import Tag from '@/materials/basics/Tag/Tag';
import FactList from '@/materials/components/FactList/FactList';
import type { Fact } from '@/materials/components/FactList/FactList';

import Person from './Person';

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

// One thing to arrange: a gap, a request, things not packed.
type ToDo = {
	icon: IconName;
	// The colour of the square behind the icon: a request purple, a gap red, the packing plain.
	tone: 'red' | 'purple' | 'neutral';
	title: string;
	sub: string;
	url: string;
	// The number in the tag at the end of the row; without it there is no tag.
	count?: number;
};

// How many staff show on the card; the rest are under the "Staff" tab.
const STAFF_PREVIEW = 3;

const SETUP_FORMAT = new Intl.DateTimeFormat('nl-NL', {
	weekday: 'short',
	hour: 'numeric',
	minute: '2-digit',
	timeZone: 'Europe/Amsterdam',
});

// "Za 8:30": the weekday with a capital, without the dot Dutch puts after a short weekday.
const formatSetupLabel = (date: Date): string => {
	const text = SETUP_FORMAT.format(date).replace('.', '');

	return text.charAt(0).toUpperCase() + text.slice(1);
};

const ConOverview = ({
	convention,
	contactName,
	staffUrl,
}: ConOverviewProps) => {
	const { loaded, settings, days, staff, withdrawals, packing } = convention;
	const eventId = loaded.event.id;
	const blocks = days.flatMap((day) => day.blocks);
	let enoughBlocks = 0;

	for (const block of blocks) {
		if (block.staffIds.length >= settings.min_per_block) {
			enoughBlocks += 1;
		}
	}

	const packedCount = packing.filter((item) => item.is_packed).length;
	const notPacked = packing.length - packedCount;
	const gaps = findRosterGaps(convention);
	const toDos: ToDo[] = [];

	for (const request of withdrawals) {
		const person = staff.find((member) => member.id === request.staff_id);

		toDos.push({
			icon: 'rotate',
			tone: 'purple',
			title: `${person?.name ?? 'Iemand'} kan toch niet`,
			sub: formatTimeSpan(new Date(request.starts_at), new Date(request.ends_at)),
			url: buildRosterUrl(eventId),
			count: 1,
		});
	}

	const first = gaps[0];

	if (first) {
		const day = days.find((item) => item.id === first.dayId);

		toDos.push({
			icon: 'users',
			tone: 'red',
			title: 'Gat in het rooster',
			sub: `${day ? formatWeekday(day) : ''} ${formatTimeSpan(first.startsAt, first.endsAt)} · ${countShortBy(first, settings)} tekort`,
			url: buildRosterUrl(eventId),
			count: gaps.length,
		});
	}

	if (notPacked > 0) {
		toDos.push({
			icon: 'layers',
			tone: 'neutral',
			title: 'Meenemen',
			sub: notPacked === 1 ? '1 ding nog niet ingepakt' : `${notPacked} dingen nog niet ingepakt`,
			url: buildPackingUrl(eventId),
			count: notPacked,
		});
	}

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
				className="event-page-card con-overview-glance"
			>
				<div className="event-page-card-head">
					<h2 className="title is-h4">In één oogopslag</h2>
					<Link
						value="Rooster"
						url={buildRosterUrl(eventId)}
						icon="arrow-right"
					/>
				</div>
				<div className="event-places">
					<p className="event-places-count">
						<span className="body is-small">Blokken met genoeg mensen</span>
						<span>
							<strong>{enoughBlocks}</strong>
							{` / ${blocks.length}`}
						</span>
					</p>
					<Progress
						value={enoughBlocks}
						max={Math.max(blocks.length, 1)}
						ariaLabel={`${enoughBlocks} van ${blocks.length} blokken met genoeg mensen`}
					/>
				</div>
				<div className="event-places">
					<p className="event-places-count">
						<span className="body is-small">Meenemen ingepakt</span>
						<span>
							<strong>{packedCount}</strong>
							{` / ${packing.length}`}
						</span>
					</p>
					<Progress
						value={packedCount}
						max={Math.max(packing.length, 1)}
						ariaLabel={`${packedCount} van ${packing.length} ingepakt`}
					/>
				</div>
			</Column>

			<Column
				span={{
					default: 12,
					desktop: 5,
				}}
				className="event-page-card con-overview-day"
			>
				<div className="event-page-card-head">
					<h2 className="title is-h4">Op de dag</h2>
					<Button
						variant="outline"
						size="nav"
						icon="edit"
						ariaLabel="Op de dag aanpassen"
						url={`/dashboard/evenementen/plannen/?id=${eventId}`}
					/>
				</div>
				{onTheDay.length > 0 && <FactList items={onTheDay} />}
				{onTheDay.length === 0 && <p className="body is-small">Nog niets ingevuld. Zet de dagen, de opbouw en de stand bij Aanpassen.</p>}
			</Column>

			<Column
				span={{
					default: 12,
					desktop: 7,
				}}
				className="event-page-card con-overview-todo"
			>
				<h2 className="title is-h4">Te regelen</h2>
				{toDos.length === 0 && <p className="body is-small">Niets te regelen: elk blok heeft genoeg mensen en alles is ingepakt.</p>}
				{toDos.length > 0 && (
					<ul className="con-todo">
						{toDos.map((toDo) => (
							<li key={toDo.title}>
								<Interactive
									url={toDo.url}
									className="con-todo-row"
								>
									<span className={`con-todo-icon is-${toDo.tone}`}>
										<Icon name={toDo.icon} />
									</span>
									<span className="con-todo-text">
										<span className="body is-small con-todo-title">{toDo.title}</span>
										<span className="body is-caption">{toDo.sub}</span>
									</span>
									{toDo.count !== undefined && (
										<Tag
											value={String(toDo.count)}
											tone="count"
										/>
									)}
									<Icon name="chevron-right" />
								</Interactive>
							</li>
						))}
					</ul>
				)}
			</Column>

			<Column
				span={{
					default: 12,
					desktop: 5,
				}}
				className="event-page-card con-overview-staff"
			>
				<div className="event-page-card-head">
					<h2 className="title is-h4">{`Staff · ${staff.length}`}</h2>
					<Link
						value="Staff"
						url={staffUrl}
						icon="arrow-right"
					/>
				</div>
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
			</Column>
		</Columns>
	);
};

export default ConOverview;
