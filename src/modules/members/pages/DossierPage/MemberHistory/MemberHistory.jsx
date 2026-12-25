import { useState } from 'react';

import { animateListRows } from '@/lib/animateListRows';
import { uncapitalize } from '@/lib/capitalize';
import { countDaysAgo, formatDate, formatDateTitle } from '@/lib/formatDates';
import Card from '@/materials/components/Card/Card';
import TimelineItem from '@/materials/components/TimelineItem/TimelineItem';
import SegmentedControl from '@/materials/forms/SegmentedControl/SegmentedControl';
import { LINK_KIND_LABELS } from '@/modules/members/lib/linkKinds';

const ICONS = {
	yellow: 'flag',
	red: 'flag',
	ban: 'ban',
	note: 'file',
	link: 'link',
	joined: 'user',
};

// The colour of each kind's circle: what counts against a member in yellow and red, what the team wrote in purple.
const TONES = {
	yellow: 'yellow',
	red: 'red',
	ban: 'red',
	note: 'purple',
	link: 'purple',
	joined: 'green',
};

// "vandaag", or the day written out: "10 november 2026".
const formatDay = (value) => (countDaysAgo(value) === 0 ? 'vandaag' : formatDate(value, 'dayWithYear'));

const joinMeta = (parts) => parts.filter(Boolean).join(' · ');

// Whether a warn still counts, in words.
const formatWarnStatus = (warn) => {
	if (warn.revokedAt) {
		return `Ingetrokken: ${warn.revokeReason ?? ''}`;
	}

	if (warn.mergedInto !== null) {
		return 'Telt nu mee in de rode warn';
	}

	if (warn.isCounting) {
		return `Telt tot ${formatDate(warn.countsUntil, 'dayWithYear')}`;
	}

	return `Telde tot ${formatDate(warn.countsUntil, 'dayWithYear')}`;
};

// One note as an entry of the timeline: who wrote it and when, the note itself, and for a removed one who removed it
// and when. Every entry, also those of buildHistory, has these parts:
// returns.key: A key that stays the same for this entry: "warn-12", "note-3".
// returns.kind: What happened, a key of ICONS; it picks the icon and its colour, and which filter shows it.
// returns.at: When it happened, for the order.
// returns.title: The line itself: "Gele warn · spoilers zonder spoilertag".
// returns.meta: Who and when: "Name Surname · 10 november 2026".
// returns.messageUrl: The message in Discord it is about, as the link "Bericht in Discord" after the meta; it opens in
//   a new tab. Defaults to none.
// returns.status: Whether it still counts: "Telt tot 10 november 2027", or who removed a note and when.
// returns.quote: The text that came with it, in a box: the note, the reason of a ban.
// returns.isQuiet: Shows the entry quieter: a warn that no longer counts, a lifted ban. Defaults to false.
// returns.onRevoke: Shows "Intrekken", which revokes the warn; only for a warn that counts, with edit access.
// returns.onRemove: Shows "Verwijderen" in a menu, which removes the note; only for a note, with edit access.
export const buildNoteEntry = (note, onRemove) => {
	const removedStatus = note.archivedAt
		? joinMeta([note.archivedBy && `Verwijderd door ${note.archivedBy}`, formatDay(note.archivedAt)])
		: undefined;

	return {
		key: `note-${note.id}`,
		kind: 'note',
		at: note.createdAt,
		title: 'Notitie',
		meta: joinMeta([note.writtenBy, formatDay(note.createdAt)]),
		status: removedStatus,
		quote: note.body,
		onRemove,
	};
};

// Every warn, ban, note and link of a dossier as one timeline, newest first, ending with "Lid geworden".
export const buildHistory = (dossier, onRevoke) => {
	const entries = [];

	for (const warn of dossier.warns) {
		entries.push({
			key: `warn-${warn.id}`,
			kind: warn.colour,
			at: warn.createdAt,
			title: `${warn.colour === 'yellow' ? 'Gele' : 'Rode'} warn · ${uncapitalize(warn.reason)}`,
			meta: joinMeta([warn.givenBy, formatDay(warn.createdAt)]),
			messageUrl: warn.messageUrl,
			status: warn.isCombined ? undefined : formatWarnStatus(warn),
			quote: warn.isCombined ? `Twee gele samen · telt tot ${formatDate(warn.countsUntil, 'monthWithYear')}` : undefined,
			isQuiet: !warn.isCounting && warn.mergedInto === null,
			onRevoke: warn.isCounting && onRevoke ? () => onRevoke(warn) : undefined,
		});
	}

	for (const ban of dossier.bans) {
		entries.push({
			key: `ban-${ban.id}`,
			kind: 'ban',
			at: ban.createdAt,
			title: ban.liftedAt ? 'Ban · opgeheven' : 'Ban',
			meta: joinMeta([ban.bannedBy, formatDay(ban.createdAt)]),
			status: ban.liftedAt ? `Opgeheven op ${formatDate(ban.liftedAt, 'dayWithYear')}` : undefined,
			quote: ban.reason,
			isQuiet: Boolean(ban.liftedAt),
		});
	}

	for (const note of dossier.notes) {
		entries.push(buildNoteEntry(note));
	}

	for (const link of dossier.links) {
		entries.push({
			key: `link-${link.id}`,
			kind: 'link',
			at: link.createdAt,
			title: `Koppeling met ${link.other.name} · ${uncapitalize(LINK_KIND_LABELS[link.kind])}`,
			meta: joinMeta([link.addedBy, formatDay(link.createdAt)]),
			messageUrl: link.messageUrl,
			quote: link.note,
		});
	}

	const sorted = entries.toSorted((first, second) => second.at.localeCompare(first.at));

	sorted.push({
		key: 'joined',
		kind: 'joined',
		at: dossier.member.memberSince.toISOString(),
		title: 'Lid geworden',
		meta: formatDateTitle(dossier.member.memberSince, 'monthWithYear'),
	});

	return sorted;
};

const FILTERS = [
	{
		value: 'all',
		label: 'Alles',
	},
	{
		value: 'warns',
		label: 'Warns',
	},
	{
		value: 'notes',
		label: 'Notities',
	},
];

// Which entries a filter shows: "Warns" shows warns and bans, "Notities" the notes.
const isShown = (entry, filter) => {
	if (filter === 'warns') {
		return ['yellow', 'red', 'ban'].includes(entry.kind);
	}

	if (filter === 'notes') {
		return entry.kind === 'note';
	}

	return true;
};

/**
 * MemberHistory is the card "Geschiedenis" of a dossier: everything that happened to a member as one timeline, newest
 * first, with a filter for "Alles", "Warns" and "Notities" from the tablet width up. The tab "Notities" shows the same
 * card with only the notes.
 *
 * A warn that counts gets "Intrekken", and a note "Verwijderen", for those who may edit Leden.
 */
const MemberHistory = ({
	// The entries buildHistory or buildNoteEntry makes, newest first.
	items,
	// The title of the card. Defaults to "Geschiedenis".
	title = 'Geschiedenis',
	// Shows the filter "Alles", "Warns", "Notities". Defaults to true.
	hasFilter = true,
}) => {
	const [filter, setFilter] = useState('all');
	const visibleItems = items.filter((entry) => isShown(entry, filter));

	return (
		<Card
			title={title}
			className="member-history"
		>
			{hasFilter && (
				<SegmentedControl
					items={FILTERS}
					value={filter}
					ariaLabel="Wat de geschiedenis toont"
					onValueChange={setFilter}
				/>
			)}
			{visibleItems.length === 0 && <p className="body is-small member-history-empty">Hier staat nog niets.</p>}
			<ol ref={animateListRows}>
				{visibleItems.map((entry) => (
					<TimelineItem
						key={entry.key}
						icon={ICONS[entry.kind]}
						tone={TONES[entry.kind]}
						title={entry.title}
						sub={entry.meta}
						link={entry.messageUrl
							? {
								url: entry.messageUrl,
								value: 'Bericht in Discord',
								target: '_blank',
							}
							: undefined}
						text={entry.status}
						quote={entry.quote}
						isQuiet={entry.isQuiet}
						actions={entry.onRevoke && [{
							variant: 'outline',
							value: 'Intrekken',
							onClick: entry.onRevoke,
						}]}
						menuItems={entry.onRemove && [{
							label: 'Verwijderen',
							icon: 'trash',
							isDanger: true,
							onClick: entry.onRemove,
						}]}
					/>
				))}
			</ol>
		</Card>
	);
};

export default MemberHistory;
