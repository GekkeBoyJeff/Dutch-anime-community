// MemberHistory is the card "Geschiedenis" of a dossier: everything that happened to a member as one timeline, newest
// first, with a filter for "Alles", "Warns" and "Notities" from the tablet width up. The tab "Notities" shows the same
// card with only the notes.

import { useState } from 'react';

import type { Dossier, DossierWarn } from '@/data/members/dossier';
import { classNames } from '@/lib/classNames';
import { countDaysAgo, formatDate } from '@/lib/formatDates';
import { LINK_KIND_LABELS } from '@/lib/members/linkKinds';
import Button from '@/materials/basics/Button/Button';
import Icon from '@/materials/basics/Icon/Icon';
import type { IconName } from '@/materials/basics/Icon/Icon';
import IconMark from '@/materials/basics/IconMark/IconMark';
import type { IconMarkTone } from '@/materials/basics/IconMark/IconMark';
import Link from '@/materials/basics/Link/Link';
import Card from '@/materials/components/Card/Card';
import Menu from '@/materials/components/Menu/Menu';
import type { DossierNote } from '@/materials/dashboard/members/MemberNotesTab/MemberNotesTab';
import SegmentedControl from '@/materials/dashboard/SegmentedControl/SegmentedControl';

// What happened to a member, newest first: warns, bans, notes, links and when they joined.
type HistoryKind = 'yellow' | 'red' | 'ban' | 'note' | 'link' | 'joined';

// One thing that happened to a member, as a line of the timeline.
export type HistoryEntry = {
	// A key that stays the same for this entry: "warn-12", "note-3".
	key: string;
	// What happened; it picks the icon and its colour, and which filter shows it.
	kind: HistoryKind;
	// When it happened, for the order.
	at: string;
	// The line itself: "Gele warn · spoilers zonder spoilertag".
	title: string;
	// Who and when: "Name Surname · 10 november 2026". Defaults to none.
	meta?: string;
	// The message in Discord it is about, as the link "Bericht in Discord" after the meta; it opens in a new tab. Defaults
	// to none.
	messageUrl?: string;
	// Whether it still counts: "Telt tot 10 november 2027", or who removed a note and when. Defaults to none.
	status?: string;
	// The text that came with it, in a box: the note, the reason of a ban. Defaults to none.
	quote?: string;
	// Shows the entry quieter: a warn that no longer counts, a lifted ban. Defaults to false.
	isQuiet?: boolean;
	// Shows "Intrekken", which revokes the warn; only for a warn that counts, with edit access. Defaults to none.
	onRevoke?: () => void;
	// Shows "Verwijderen" in a menu, which removes the note; only for a note, with edit access. Defaults to none.
	onRemove?: () => void;
};

type HistoryFilter = 'all' | 'warns' | 'notes';

export type MemberHistoryProps = {
	// The entries, newest first.
	items: HistoryEntry[];
	// The title of the card. Defaults to "Geschiedenis".
	title?: string;
	// Shows the filter "Alles", "Warns", "Notities". Defaults to true.
	hasFilter?: boolean;
};

const ICONS: Record<HistoryKind, IconName> = {
	yellow: 'flag',
	red: 'flag',
	ban: 'ban',
	note: 'file',
	link: 'link',
	joined: 'user',
};

// The colour of each kind's circle: what counts against a member in yellow and red, what the team wrote in purple.
const TONES: Record<HistoryKind, IconMarkTone> = {
	yellow: 'yellow',
	red: 'red',
	ban: 'red',
	note: 'purple',
	link: 'purple',
	joined: 'green',
};

// "vandaag", or the day written out: "10 november 2026".
const formatDay = (value: string): string => (countDaysAgo(value) === 0 ? 'vandaag' : formatDate(value, 'dayWithYear'));

const lowerFirst = (text: string): string => text.charAt(0).toLowerCase() + text.slice(1);

const capitalize = (text: string): string => text.charAt(0).toUpperCase() + text.slice(1);

const joinMeta = (parts: (string | undefined)[]): string => parts.filter(Boolean).join(' · ');

// Whether a warn still counts, in words.
const formatWarnStatus = (warn: DossierWarn): string => {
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

// One note as an entry: who wrote it and when, the note itself, and for a removed one who removed it and when.
export const buildNoteEntry = (note: DossierNote, onRemove?: () => void): HistoryEntry => {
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
export const buildHistory = (dossier: Dossier, onRevoke?: (warn: DossierWarn) => void): HistoryEntry[] => {
	const entries: HistoryEntry[] = [];

	for (const warn of dossier.warns) {
		entries.push({
			key: `warn-${warn.id}`,
			kind: warn.colour,
			at: warn.createdAt,
			title: `${warn.colour === 'yellow' ? 'Gele' : 'Rode'} warn · ${lowerFirst(warn.reason)}`,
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
			title: `Koppeling met ${link.other.name} · ${lowerFirst(LINK_KIND_LABELS[link.kind])}`,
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
		meta: capitalize(formatDate(dossier.member.memberSince, 'monthWithYear')),
	});

	return sorted;
};

const FILTERS: { value: HistoryFilter; label: string }[] = [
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
const isShown = (entry: HistoryEntry, filter: HistoryFilter): boolean => {
	if (filter === 'warns') {
		return ['yellow', 'red', 'ban'].includes(entry.kind);
	}

	if (filter === 'notes') {
		return entry.kind === 'note';
	}

	return true;
};

// A warn that counts gets "Intrekken", and a note "Verwijderen", for those who may edit Leden.
const MemberHistory = ({
	items,
	title = 'Geschiedenis',
	hasFilter = true,
}: MemberHistoryProps) => {
	const [filter, setFilter] = useState<HistoryFilter>('all');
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
			<ol className="member-history-list">
				{visibleItems.map((entry) => (
					<li
						key={entry.key}
						className={classNames('member-history-entry', entry.isQuiet && 'is-quiet')}
					>
						<IconMark
							icon={ICONS[entry.kind]}
							size="s"
							tone={TONES[entry.kind]}
						/>
						<div className="member-history-body">
							<p className="member-history-title">{entry.title}</p>
							{entry.meta && (
								<p className="body is-small member-history-meta">
									{entry.meta}
									{entry.messageUrl && ' · '}
									{entry.messageUrl && (
										<Link
											url={entry.messageUrl}
											value="Bericht in Discord"
											target="_blank"
										/>
									)}
								</p>
							)}
							{entry.status && <p className="body is-small member-history-status">{entry.status}</p>}
							{entry.quote && <p className="body is-small member-history-quote">{entry.quote}</p>}
							{entry.onRevoke && (
								<Button
									variant="outline"
									value="Intrekken"
									onClick={entry.onRevoke}
								/>
							)}
						</div>
						{entry.onRemove && (
							<Menu
								triggerLabel="Meer over de notitie"
								items={[
									{
										label: 'Verwijderen',
										icon: 'trash',
										isDanger: true,
										onClick: entry.onRemove,
									},
								]}
							/>
						)}
					</li>
				))}
			</ol>
		</Card>
	);
};

export default MemberHistory;
