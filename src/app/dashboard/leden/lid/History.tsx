'use client';

// 'use client' makes this card also run in the browser: it keeps the chosen filter in state.

import { useState } from 'react';

import { classNames } from '@/lib/classNames';
import { countDaysAgo } from '@/lib/formatWhen';
import { isCounting } from '@/lib/getStanding';
import Button from '@/materials/basics/Button/Button';
import Icon from '@/materials/basics/Icon/Icon';
import type { IconName } from '@/materials/basics/Icon/Icon';
import Interactive from '@/materials/basics/Interactive/Interactive';
import Card from '@/materials/components/Card/Card';
import Menu from '@/materials/components/Menu/Menu';
import SegmentedControl from '@/materials/dashboard/SegmentedControl/SegmentedControl';

import { buildTicketUrl } from '../TicketRows';

import type { Dossier, DossierNote, LinkKind } from './loadDossier';

// The card "Geschiedenis" of a dossier: everything that happened to a member as one timeline, newest first, with a
// filter for "Alles", "Warns" and "Notities". The tab "Notities" shows the same card with only the notes.

// What happened to a member, newest first: warns, bans, notes, koppelingen, tickets and when they joined.
export type HistoryKind = 'yellow' | 'red' | 'ban' | 'note' | 'link' | 'ticket' | 'joined';

export type HistoryEntry = {
	key: string;
	kind: HistoryKind;
	// When it happened, for the order.
	at: string;
	title: string;
	// Who, when, which ticket: "Name Surname · 10 november 2026 · ticket-0412".
	meta?: string;
	// Whether it still counts: "Telt tot 10 november 2027".
	status?: string;
	// The text that came with it: the note, the reason of a ban.
	quote?: string;
	// A warn that no longer counts shows quieter.
	isQuiet?: boolean;
	// Where the entry leads (a ticket).
	url?: string;
	// Revokes the warn; only for a warn that counts, with edit access.
	onRevoke?: () => void;
	// Removes the note; only for a note, with edit access.
	onRemove?: () => void;
};

type HistoryFilter = 'all' | 'warns' | 'notes';

type HistoryProps = {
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
	ticket: 'ticket',
	joined: 'user',
};

export const LINK_KIND_LABELS: Record<LinkKind, string> = {
	fight: 'Ruzie',
	drove_away: 'Joeg iemand weg',
	same_person: 'Zelfde persoon',
	other: 'Anders',
};

const LONG_DATE_FORMAT = new Intl.DateTimeFormat('nl-NL', {
	day: 'numeric',
	month: 'long',
	year: 'numeric',
});

const MONTH_FORMAT = new Intl.DateTimeFormat('nl-NL', {
	month: 'long',
	year: 'numeric',
});

// "vandaag", or the day written out: "10 november 2026".
const formatDay = (value: string): string => (countDaysAgo(new Date(value)) === 0 ? 'vandaag' : LONG_DATE_FORMAT.format(new Date(value)));

const lowerFirst = (text: string): string => text.charAt(0).toLowerCase() + text.slice(1);

const capitalize = (text: string): string => text.charAt(0).toUpperCase() + text.slice(1);

const joinMeta = (parts: (string | undefined)[]): string => parts.filter(Boolean).join(' · ');

// Whether a warn still counts, in words.
const formatWarnStatus = (warn: Dossier['warns'][number]): string => {
	if (warn.revokedAt) {
		return `Ingetrokken: ${warn.revokeReason ?? ''}`;
	}

	if (warn.mergedInto !== null) {
		return 'Telt nu mee in de rode warn';
	}

	if (isCounting({
		colour: warn.colour,
		counts_until: warn.countsUntil,
		merged_into: warn.mergedInto,
	})) {
		return `Telt tot ${LONG_DATE_FORMAT.format(new Date(warn.countsUntil))}`;
	}

	return `Telde tot ${LONG_DATE_FORMAT.format(new Date(warn.countsUntil))}`;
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

// Every warn, ban, note, koppeling and ticket of a dossier as one timeline, newest first, ending with "Lid geworden".
export const buildHistory = (dossier: Dossier, onRevoke?: (warnId: number) => void): HistoryEntry[] => {
	const entries: HistoryEntry[] = [];

	for (const warn of dossier.warns) {
		const isWarnCounting = isCounting({
			colour: warn.colour,
			counts_until: warn.countsUntil,
			merged_into: warn.mergedInto,
			revoked_at: warn.revokedAt,
		});

		entries.push({
			key: `warn-${warn.id}`,
			kind: warn.colour,
			at: warn.createdAt,
			title: `${warn.colour === 'yellow' ? 'Gele' : 'Rode'} warn · ${lowerFirst(warn.reason)}`,
			meta: joinMeta([warn.givenBy, formatDay(warn.createdAt), warn.ticketNumber]),
			status: warn.isCombined ? undefined : formatWarnStatus(warn),
			quote: warn.isCombined ? `Twee gele samen · telt tot ${MONTH_FORMAT.format(new Date(warn.countsUntil))}` : undefined,
			isQuiet: !isWarnCounting && warn.mergedInto === null,
			onRevoke: isWarnCounting && onRevoke ? () => onRevoke(warn.id) : undefined,
		});
	}

	for (const ban of dossier.bans) {
		entries.push({
			key: `ban-${ban.id}`,
			kind: 'ban',
			at: ban.createdAt,
			title: ban.liftedAt ? 'Ban · opgeheven' : 'Ban',
			meta: joinMeta([ban.bannedBy, formatDay(ban.createdAt), ban.ticketNumber]),
			status: ban.liftedAt ? `Opgeheven op ${LONG_DATE_FORMAT.format(new Date(ban.liftedAt))}` : undefined,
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
			meta: joinMeta([link.addedBy, formatDay(link.createdAt), link.ticketNumber]),
			quote: link.note,
		});
	}

	for (const ticket of dossier.tickets) {
		entries.push({
			key: `ticket-${ticket.id}`,
			kind: 'ticket',
			at: ticket.closedAt,
			title: `${ticket.number} · ${lowerFirst(ticket.subject)}`,
			meta: joinMeta([ticket.closedByName, formatDay(ticket.closedAt), `${ticket.messageCount} berichten`]),
			url: buildTicketUrl(ticket.id),
		});
	}

	const sorted = entries.toSorted((first, second) => second.at.localeCompare(first.at));

	sorted.push({
		key: 'joined',
		kind: 'joined',
		at: dossier.member.memberSince.toISOString(),
		title: 'Lid geworden',
		meta: capitalize(MONTH_FORMAT.format(dossier.member.memberSince)),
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
const History = ({
	items,
	title = 'Geschiedenis',
	hasFilter = true,
}: HistoryProps) => {
	const [filter, setFilter] = useState<HistoryFilter>('all');
	const visibleItems = items.filter((entry) => isShown(entry, filter));

	return (
		<Card
			title={title}
			className="leden-history"
		>
			{hasFilter && (
				<SegmentedControl
					items={FILTERS}
					value={filter}
					ariaLabel="Wat de geschiedenis toont"
					onValueChange={setFilter}
				/>
			)}
			{visibleItems.length === 0 && <p className="body is-small leden-quiet">Hier staat nog niets.</p>}
			<ol className="leden-history-list">
				{visibleItems.map((entry) => (
					<li
						key={entry.key}
						className={classNames('leden-history-entry', `is-${entry.kind}`, entry.isQuiet && 'is-quiet')}
					>
						<span
							className="leden-history-icon"
							aria-hidden="true"
						>
							<Icon name={ICONS[entry.kind]} />
						</span>
						<div className="leden-history-body">
							<p className="leden-history-title">
								{entry.url
									? (
										<Interactive
											url={entry.url}
											value={entry.title}
										/>
									)
									: entry.title}
							</p>
							{entry.meta && <p className="body is-small leden-quiet">{entry.meta}</p>}
							{entry.status && <p className="body is-small leden-quiet">{entry.status}</p>}
							{entry.quote && <p className="body is-small leden-history-quote">{entry.quote}</p>}
							{entry.onRevoke && (
								<Button
									variant="outline"
									size="small"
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

export default History;
