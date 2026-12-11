'use client';

import { useQuery } from '@tanstack/react-query';
import { useSearchParams } from 'next/navigation';
import { useState } from 'react';

import { ticketQuery } from '@/data/members/tickets';
import type { LoadedTicket } from '@/data/members/tickets';
import { formatDate, formatWhen } from '@/lib/formatDates';
import { matchesSearch } from '@/lib/matchesSearch';
import Avatar from '@/materials/basics/Avatar/Avatar';
import Button from '@/materials/basics/Button/Button';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Link from '@/materials/basics/Link/Link';
import Stack from '@/materials/basics/Stack/Stack';
import Card from '@/materials/components/Card/Card';
import FactList from '@/materials/components/FactList/FactList';
import DashboardPage from '@/materials/dashboard/DashboardPage/DashboardPage';
import type { DashboardPageHeader } from '@/materials/dashboard/DashboardPage/DashboardPage';
import { buildTicketUrl } from '@/materials/dashboard/members/TicketRows/TicketRows';
import TextInput from '@/materials/forms/TextInput/TextInput';

// One closed Discord ticket, at /dashboard/leden/tickets/ticket/?id=…, and its whole conversation at &deel=transcript:
// the start of the conversation, who was in it (each member with a link to their dossier) and what Discord says about
// it.

// How many messages the ticket shows before "En nog … berichten in het transcript".
const PREVIEW_COUNT = 4;

// The header: "Ticket" until the ticket has loaded (or when it does not exist), then the ticket's number with what it
// was about and when, or for the transcript the number of messages and a link to the log message in Discord.
const getTicketHeader = (loaded: LoadedTicket | undefined, isTranscript: boolean): DashboardPageHeader => {
	if (!loaded) {
		return { title: 'Ticket' };
	}

	const { ticket, messages } = loaded;

	if (isTranscript) {
		return {
			title: 'Transcript',
			facts: [{ text: `${ticket.number} · ${messages.length} berichten` }],
			actions: [
				{
					value: 'Openen in Discord',
					variant: 'outline',
					icon: 'discord',
					url: ticket.logMessageUrl,
					target: '_blank',
					disabled: !ticket.logMessageUrl,
				},
			],
		};
	}

	const opened = ticket.openedAt ? `${formatWhen(ticket.openedAt, 'dayTime')} – ${formatDate(ticket.closedAt, 'time')}` : formatWhen(ticket.closedAt, 'dayTime');

	return {
		title: ticket.number,
		facts: [
			{ text: ticket.subject },
			{
				text: opened,
				icon: 'clock',
			},
		],
		actions: [
			{
				value: 'Transcript',
				variant: 'outline',
				icon: 'file',
				url: `${buildTicketUrl(ticket.id)}&deel=transcript`,
			},
		],
	};
};

// One message of the conversation, as Amelia stored it.
export type TicketMessage = {
	discordId: string;
	name: string;
	sentAt: string;
	text: string;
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
	<ol className="ticket-messages">
		{items.map((message, index) => (
			<li
				key={`${message.sentAt}-${index}`}
				className="ticket-messages-row"
			>
				<Avatar
					src={avatars.get(message.discordId)}
					size={32}
				/>
				<div>
					<p className="ticket-messages-head">
						<span className="ticket-messages-name">{message.name}</span>
						<span className="body is-small ticket-messages-time">{formatDate(message.sentAt, 'time')}</span>
					</p>
					<p className="body is-small">{message.text}</p>
				</div>
			</li>
		))}
	</ol>
);

// One person in the ticket, with what the dashboard knows about them when they are a member.
export type TicketPerson = {
	discordId: string;
	name: string;
	avatarUrl?: string;
	messageCount: number;
	memberId?: number;
	// "Lid · 1 gele warn", "Yakuza · sloot het ticket", "4 berichten · niet in de server".
	line: string;
};

type PeopleCardProps = {
	// The people in the ticket, the one who closed it first.
	items: TicketPerson[];
	// In the transcript only the number of messages shows, without the link to a dossier.
	isTranscript: boolean;
};

// The card "Mensen in dit ticket": who was in it, matched on Discord ID, with a link to the dossier of each member.
const PeopleCard = ({
	items,
	isTranscript,
}: PeopleCardProps) => (
	<Card
		title="Mensen in dit ticket"
		className="ticket-people"
	>
		<ul className="ticket-people-list">
			{items.map((person) => (
				<li
					key={person.discordId}
					className="ticket-people-row"
				>
					<Avatar
						src={person.avatarUrl}
						size={40}
					/>
					<span className="ticket-people-text">
						<span className="ticket-people-name">{person.name}</span>
						<span className="ticket-people-sub">{isTranscript ? `${person.messageCount} berichten` : person.line}</span>
					</span>
					{!isTranscript && person.memberId !== undefined && (
						<Link
							url={`/dashboard/leden/lid/?id=${person.memberId}`}
							value="Dossier"
						/>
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
	const ticket = useQuery(ticketQuery(ticketId));
	const [query, setQuery] = useState('');

	return (
		<div className="ticket">
			<DashboardPage
				{...getTicketHeader(ticket.data ?? undefined, isTranscript)}
				query={ticket}
				failedText="Het ticket is niet geladen."
				missing={{
					title: 'Dit ticket bestaat niet',
					text: 'Misschien klopt de link niet.',
					action: {
						value: 'Naar Tickets',
						url: '/dashboard/leden/tickets/',
					},
				}}
			>
				{({ ticket: details, messages, people }) => {
					const avatars = new Map(people.map((person) => [person.discordId, person.avatarUrl]));
					const transcriptUrl = `${buildTicketUrl(details.id)}&deel=transcript`;

					if (isTranscript) {
						const found = messages.filter((message) => matchesSearch([message.name, message.text], query));

						return (
							<Columns>
								<Column
									span={{
										default: 12,
										desktop: 8,
									}}
								>
									<Card title={formatWhen(messages[0]?.sentAt ?? details.closedAt, 'day')}>
										<TextInput
											type="search"
											size="small"
											icon="search"
											placeholder="Zoek in het gesprek"
											aria-label="Zoek in het gesprek"
											value={query}
											onChange={(change) => setQuery(change.target.value)}
										/>
										{found.length === 0 && <p className="body is-small ticket-empty">Niets gevonden in dit gesprek.</p>}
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
								>
									<Stack>
										<PeopleCard
											items={people}
											isTranscript
										/>
										<Card>
											<FactList
												items={[
													{
														label: 'Bestand',
														value: `transcript-${details.number}.html`,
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
												url={details.transcriptUrl}
												target="_blank"
												disabled={!details.transcriptUrl}
												isWide
											/>
										</Card>
									</Stack>
								</Column>
							</Columns>
						);
					}

					return (
						<Columns>
							<Column
								span={{
									default: 12,
									desktop: 7,
								}}
							>
								<Card title={`Gesprek · ${messages.length} berichten`}>
									<Messages
										items={messages.slice(0, PREVIEW_COUNT)}
										avatars={avatars}
									/>
									{messages.length > PREVIEW_COUNT && (
										<p className="body is-small ticket-more">
											<Link
												url={transcriptUrl}
												value={`En nog ${messages.length - PREVIEW_COUNT} berichten in het transcript`}
											/>
										</p>
									)}
								</Card>
							</Column>
							<Column
								span={{
									default: 12,
									desktop: 5,
								}}
							>
								<Stack>
									<PeopleCard
										items={people}
										isTranscript={false}
									/>
									<Card title="Uit Discord">
										<FactList
											items={[
												{
													label: 'Geopend door',
													value: details.openedByName ?? 'Onbekend',
												},
												{
													label: 'Gesloten door',
													value: details.closedByName ?? 'Onbekend',
												},
												{
													label: 'Gesloten',
													value: formatWhen(details.closedAt, 'dayTime'),
												},
												{
													label: 'Bericht',
													value: '#ticket-logs',
												},
											]}
										/>
									</Card>
								</Stack>
							</Column>
						</Columns>
					);
				}}
			</DashboardPage>
		</div>
	);
};

export default TicketPage;
