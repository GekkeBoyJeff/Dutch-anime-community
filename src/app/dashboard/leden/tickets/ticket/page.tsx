'use client';

// 'use client' makes this page also run in the browser: it reads ?id= from the address and loads the ticket there.

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Suspense, useCallback, useEffect, useState } from 'react';

import { useDashboard } from '@/hooks/useDashboard';
import { RANK_LABELS } from '@/lib/dashboardModules';
import type { Rank } from '@/lib/dashboardModules';
import { formatWhen } from '@/lib/formatWhen';
import { getStanding, getStandingTag } from '@/lib/getStanding';
import { getSupabase } from '@/lib/supabase';
import Avatar from '@/materials/basics/Avatar/Avatar';
import Button from '@/materials/basics/Button/Button';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Card from '@/materials/components/Card/Card';
import FactList from '@/materials/components/FactList/FactList';
import DashboardHeader from '@/materials/dashboard/DashboardHeader/DashboardHeader';
import EmptyState from '@/materials/dashboard/EmptyState/EmptyState';
import InlineError from '@/materials/dashboard/InlineError/InlineError';
import TextInput from '@/materials/forms/TextInput/TextInput';
import type { Database, Json } from '@/types/database.types';

import '../../leden.scss';

// One closed Discord ticket, at /dashboard/leden/tickets/ticket/?id=…, and its whole conversation at &deel=transcript:
// the start of the conversation, who was in it and what Discord says about it. A warn is never given from here: the
// link "Dossier" leads to the member, where the warn dialog then offers this ticket.

// The ticket as the database stores it (the list's TicketRow is the shorter shape a row shows).
type TicketTableRow = Database['public']['Tables']['tickets']['Row'];

// One message of the conversation, as Amelia stored it.
type TicketMessage = {
	discordId: string;
	name: string;
	sentAt: string;
	text: string;
};

// One person in the ticket, with what the dashboard knows about them when they are a member.
type TicketPerson = {
	discordId: string;
	name: string;
	avatarUrl?: string;
	messageCount: number;
	memberId?: number;
	// "Lid · 1 gele warn", "Yakuza · sloot het ticket", "4 berichten · niet in de server".
	line: string;
};

type LoadedTicket = {
	ticket: TicketTableRow;
	messages: TicketMessage[];
	people: TicketPerson[];
};

type PageState =
	| { status: 'loading' }
	| { status: 'missing' }
	| { status: 'failed' }
	| { status: 'ready'; loaded: LoadedTicket };

// How many messages the ticket shows before "En nog … berichten in het transcript".
const PREVIEW_COUNT = 4;

const TIME_FORMAT = new Intl.DateTimeFormat('nl-NL', {
	hour: '2-digit',
	minute: '2-digit',
});

// The conversation from the database (JSON), with anything that is not a message left out.
const parseTicketMessages = (json: Json): TicketMessage[] => {
	if (!Array.isArray(json)) {
		return [];
	}

	const messages: TicketMessage[] = [];

	for (const item of json) {
		if (typeof item !== 'object' || item === null || Array.isArray(item)) {
			continue;
		}

		const { discord_id: discordId, name, sent_at: sentAt, text } = item;

		if (typeof discordId === 'string' && typeof name === 'string' && typeof sentAt === 'string' && typeof text === 'string') {
			messages.push({
				discordId,
				name,
				sentAt,
				text,
			});
		}
	}

	return messages;
};

// What the ticket page says under a person's name.
const formatPersonLine = (
	member: { rank: Rank; in_server: boolean; status: string } | undefined,
	messageCount: number,
	isCloser: boolean,
): string => {
	if (!member) {
		return `${messageCount} berichten · niet in de server`;
	}

	const parts = [RANK_LABELS[member.rank]];

	if (isCloser) {
		parts.push('sloot het ticket');
	} else if (member.status !== 'In orde') {
		parts.push(member.status.toLowerCase());
	}

	if (!member.in_server) {
		parts.push('niet in de server');
	}

	return parts.join(' · ');
};

// Loads the ticket, its people and, for those who are members, their rank and status.
const loadTicket = async (ticketId: number): Promise<LoadedTicket | undefined> => {
	const supabase = getSupabase();
	const { data: ticket, error } = await supabase
		.from('tickets')
		.select('*, ticket_participants(discord_id, name, avatar_url, message_count)')
		.eq('id', ticketId)
		.maybeSingle();

	if (error) {
		throw error;
	}

	if (!ticket) {
		return undefined;
	}

	const { ticket_participants: participants, ...row } = ticket;
	const { data: members, error: membersError } = await supabase
		.from('members')
		.select('id, discord_id, rank, in_server, warns!warns_member_id_fkey(colour, counts_until, merged_into, revoked_at), bans!bans_member_id_fkey(lifted_at)')
		.in('discord_id', participants.map((person) => person.discord_id))
		.is('bans.lifted_at', null);

	if (membersError) {
		throw membersError;
	}

	const membersByDiscordId = new Map(members.map((member) => [member.discord_id, member]));
	// The one who closed it first, then the others in the order they wrote most.
	const people = participants
		.toSorted((first, second) => Number(second.discord_id === row.closed_by_discord_id) - Number(first.discord_id === row.closed_by_discord_id)
			|| second.message_count - first.message_count)
		.map((person) => {
			const member = membersByDiscordId.get(person.discord_id);
			const status = member ? getStandingTag(getStanding(member.warns, member.bans.length > 0)).value : '';

			return {
				discordId: person.discord_id,
				name: person.name,
				avatarUrl: person.avatar_url ?? undefined,
				messageCount: person.message_count,
				memberId: member?.id,
				line: formatPersonLine(member && {
					rank: member.rank,
					in_server: member.in_server,
					status,
				}, person.message_count, person.discord_id === row.closed_by_discord_id),
			};
		});

	return {
		ticket: row,
		messages: parseTicketMessages(row.messages),
		people,
	};
};

type MessagesProps = {
	// The messages to show, in the order they were sent.
	items: TicketMessage[];
	// The photo of each person by their Discord ID; without one Amelia shows.
	avatars: Map<string, string | undefined>;
};

// The messages of a ticket: face, name, time and text.
const Messages = ({
	items,
	avatars,
}: MessagesProps) => (
	<ol className="leden-messages">
		{items.map((message, index) => (
			<li key={`${message.sentAt}-${index}`}>
				<Avatar
					src={avatars.get(message.discordId)}
					size={32}
				/>
				<div>
					<p className="leden-messages-head">
						<span className="leden-person-name">{message.name}</span>
						<span className="body is-small leden-quiet">{TIME_FORMAT.format(new Date(message.sentAt))}</span>
					</p>
					<p className="body is-small">{message.text}</p>
				</div>
			</li>
		))}
	</ol>
);

type PeopleCardProps = {
	// The people in the ticket, the one who closed it first.
	items: TicketPerson[];
	// The ticket, passed on to the dossier link so its warn dialog can offer this ticket.
	ticketId: number;
	// In the transcript only the number of messages shows, without the link to a dossier.
	isTranscript: boolean;
};

// The card "Mensen in dit ticket": who was in it, matched on Discord ID, with a link to the dossier of each member
// (where a warn is given, not here).
const PeopleCard = ({
	items,
	ticketId,
	isTranscript,
}: PeopleCardProps) => (
	<Card header={<h2 className="title is-h4">Mensen in dit ticket</h2>}>
		<ul className="leden-people">
			{items.map((person) => (
				<li key={person.discordId}>
					<Avatar
						src={person.avatarUrl}
						size={40}
					/>
					<span className="leden-person-text">
						<span className="leden-person-name">{person.name}</span>
						<span className="leden-person-sub">{isTranscript ? `${person.messageCount} berichten` : person.line}</span>
					</span>
					{!isTranscript && person.memberId !== undefined && (
						<Link
							href={`/dashboard/leden/lid/?id=${person.memberId}&ticket=${ticketId}`}
							className="leden-people-link"
						>
							Dossier
						</Link>
					)}
				</li>
			))}
		</ul>
	</Card>
);

const TicketPage = () => {
	const searchParams = useSearchParams();
	const ticketId = Number(searchParams.get('id'));
	const isTranscript = searchParams.get('deel') === 'transcript';
	const { modules, ownModule } = useDashboard();
	const [state, setState] = useState<PageState>({ status: 'loading' });
	const [query, setQuery] = useState('');
	const pageUrl = `/dashboard/leden/tickets/ticket/?id=${ticketId}`;

	const showTicket = useCallback(() => {
		loadTicket(ticketId)
			.then((loaded) => setState(loaded ? {
				status: 'ready',
				loaded,
			} : { status: 'missing' }))
			.catch(() => setState({ status: 'failed' }));
	}, [ticketId]);

	useEffect(() => {
		showTicket();
	}, [showTicket]);

	if (state.status !== 'ready') {
		return (
			<>
				<DashboardHeader
					modules={modules}
					ownModule={ownModule}
					currentPath={pageUrl}
					title="Ticket"
				/>
				{state.status === 'failed' && (
					<InlineError
						text="Het ticket is niet geladen."
						onRetry={showTicket}
					/>
				)}
				{state.status === 'missing' && (
					<EmptyState
						amelia="peeking"
						title="Dit ticket bestaat niet"
						text="Misschien klopt de link niet."
						action={{
							value: 'Naar Tickets',
							url: '/dashboard/leden/tickets/',
						}}
					/>
				)}
			</>
		);
	}

	const { ticket, messages, people } = state.loaded;
	const avatars = new Map(people.map((person) => [person.discordId, person.avatarUrl]));
	const search = query.trim().toLowerCase();
	const found = messages.filter((message) => !search || `${message.name} ${message.text}`.toLowerCase().includes(search));
	const opened = ticket.opened_at ? `${formatWhen(ticket.opened_at)} – ${TIME_FORMAT.format(new Date(ticket.closed_at))}` : formatWhen(ticket.closed_at);

	if (isTranscript) {
		return (
			<>
				<DashboardHeader
					modules={modules}
					ownModule={ownModule}
					currentPath={`${pageUrl}&deel=transcript`}
					title="Transcript"
					facts={[{ text: `${ticket.number} · ${messages.length} berichten` }]}
					actions={[
						{
							value: 'Openen in Discord',
							variant: 'outline',
							icon: 'discord',
							url: ticket.log_message_url ?? undefined,
							target: '_blank',
							disabled: !ticket.log_message_url,
						},
					]}
				/>
				<Columns>
					<Column
						span={{
							default: 12,
							desktop: 8,
						}}
					>
						<Card
							header={(
								<div className="leden-card-head">
									<h2 className="title is-h4">{formatWhen(messages[0]?.sentAt ?? ticket.closed_at, false)}</h2>
									<TextInput
										type="search"
										size="small"
										icon="search"
										placeholder="Zoek in het gesprek"
										aria-label="Zoek in het gesprek"
										value={query}
										onChange={(change) => setQuery(change.target.value)}
									/>
								</div>
							)}
						>
							{found.length === 0 && <p className="body is-small leden-quiet">Niets gevonden in dit gesprek.</p>}
							<Messages
								items={found}
								avatars={avatars}
							/>
						</Card>
					</Column>
					<Column
						span={{
							default: 12,
							desktop: 4,
						}}
						className="leden-stack"
					>
						<PeopleCard
							items={people}
							ticketId={ticket.id}
							isTranscript
						/>
						<Card>
							<FactList
								items={[
									{
										label: 'Bestand',
										value: `transcript-${ticket.number}.html`,
									},
									{
										label: 'Uit',
										value: '#ticket-logs',
									},
								]}
							/>
							<Button
								variant="outline"
								size="small"
								value="Downloaden"
								icon="download"
								url={ticket.transcript_url ?? undefined}
								target="_blank"
								disabled={!ticket.transcript_url}
								isWide
								className="leden-card-action"
							/>
						</Card>
					</Column>
				</Columns>
			</>
		);
	}

	return (
		<>
			<DashboardHeader
				modules={modules}
				ownModule={ownModule}
				currentPath={pageUrl}
				title={ticket.number}
				facts={[
					{ text: ticket.subject },
					{
						text: opened,
						icon: 'clock',
					},
				]}
				actions={[
					{
						value: 'Transcript',
						variant: 'outline',
						icon: 'file',
						url: `${pageUrl}&deel=transcript`,
					},
				]}
			/>
			<Columns>
				<Column
					span={{
						default: 12,
						desktop: 7,
					}}
				>
					<Card header={<h2 className="title is-h4">{`Gesprek · ${messages.length} berichten`}</h2>}>
						<Messages
							items={messages.slice(0, PREVIEW_COUNT)}
							avatars={avatars}
						/>
						{messages.length > PREVIEW_COUNT && (
							<Link
								href={`${pageUrl}&deel=transcript`}
								className="body is-small leden-quiet"
							>
								{`En nog ${messages.length - PREVIEW_COUNT} berichten in het transcript`}
							</Link>
						)}
					</Card>
				</Column>
				<Column
					span={{
						default: 12,
						desktop: 5,
					}}
					className="leden-stack"
				>
					<PeopleCard
						items={people}
						ticketId={ticket.id}
						isTranscript={false}
					/>
					<Card header={<h2 className="title is-h4">Uit Discord</h2>}>
						<FactList
							items={[
								{
									label: 'Geopend door',
									value: ticket.opened_by_name ?? 'Onbekend',
								},
								{
									label: 'Gesloten door',
									value: ticket.closed_by_name ?? 'Onbekend',
								},
								{
									label: 'Gesloten',
									value: formatWhen(ticket.closed_at),
								},
								{
									label: 'Bericht',
									value: '#ticket-logs',
								},
							]}
						/>
					</Card>
				</Column>
			</Columns>
		</>
	);
};

// useSearchParams needs a Suspense boundary in a static export: the page is built without an address, and reads ?id=
// in the browser.
const TicketPageWithSearchParams = () => (
	<Suspense>
		<TicketPage />
	</Suspense>
);

export default TicketPageWithSearchParams;
