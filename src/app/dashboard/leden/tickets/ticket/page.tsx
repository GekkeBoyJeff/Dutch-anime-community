'use client';

// 'use client' makes this page also run in the browser: it reads ?id= from the address and loads the ticket there.

import { useQuery } from '@tanstack/react-query';
import { useSearchParams } from 'next/navigation';
import { Suspense, useState } from 'react';

import { formatWhen } from '@/lib/formatWhen';
import Avatar from '@/materials/basics/Avatar/Avatar';
import Button from '@/materials/basics/Button/Button';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Link from '@/materials/basics/Link/Link';
import type { MetaItem } from '@/materials/basics/Meta/Meta';
import Card from '@/materials/components/Card/Card';
import FactList from '@/materials/components/FactList/FactList';
import type { HeaderAction } from '@/materials/dashboard/DashboardHeader/DashboardHeader';
import DashboardPage from '@/materials/dashboard/DashboardPage/DashboardPage';
import TextInput from '@/materials/forms/TextInput/TextInput';

import { buildTicketUrl } from '../../_parts/TicketRows';

import { ticketQuery } from './_data/loadTicket';
import type { LoadedTicket, TicketMessage, TicketPerson } from './_data/loadTicket';

import '../../members.scss';
import './ticket.scss';

// One closed Discord ticket, at /dashboard/leden/tickets/ticket/?id=…, and its whole conversation at &deel=transcript:
// the start of the conversation, who was in it and what Discord says about it. A warn is never given from here: the
// link "Dossier" leads to the member, where the warn dialog then offers this ticket.

// The header of the ticket or its transcript, as DashboardPage takes it.
type TicketHeaderProps = {
	title: string;
	facts?: MetaItem[];
	actions?: HeaderAction[];
};

// How many messages the ticket shows before "En nog … berichten in het transcript".
const PREVIEW_COUNT = 4;

const TIME_FORMAT = new Intl.DateTimeFormat('nl-NL', {
	hour: '2-digit',
	minute: '2-digit',
});

// The header: "Ticket" until the ticket has loaded (or when it does not exist), then the ticket's number with what it
// was about and when, or for the transcript the number of messages and a link to the log message in Discord.
const getTicketHeader = (loaded: LoadedTicket | undefined, isTranscript: boolean): TicketHeaderProps => {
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

	const opened = ticket.openedAt ? `${formatWhen(ticket.openedAt)} – ${TIME_FORMAT.format(new Date(ticket.closedAt))}` : formatWhen(ticket.closedAt);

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
						<span className="body is-small members-quiet">{TIME_FORMAT.format(new Date(message.sentAt))}</span>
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
							url={`/dashboard/leden/lid/?id=${person.memberId}&ticket=${ticketId}`}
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
						const search = query.trim().toLowerCase();
						const found = messages.filter((message) => !search || `${message.name} ${message.text}`.toLowerCase().includes(search));

						return (
							<Columns>
								<Column
									span={{
										default: 12,
										desktop: 8,
									}}
								>
									<Card title={formatWhen(messages[0]?.sentAt ?? details.closedAt, false)}>
										<TextInput
											type="search"
											size="small"
											icon="search"
											placeholder="Zoek in het gesprek"
											aria-label="Zoek in het gesprek"
											value={query}
											onChange={(change) => setQuery(change.target.value)}
										/>
										{found.length === 0 && <p className="body is-small members-quiet">Niets gevonden in dit gesprek.</p>}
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
									className="members-stack"
								>
									<PeopleCard
										items={people}
										ticketId={details.id}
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
										<p className="body is-small members-quiet">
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
								className="members-stack"
							>
								<PeopleCard
									items={people}
									ticketId={details.id}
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
												value: formatWhen(details.closedAt),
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
					);
				}}
			</DashboardPage>
		</div>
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
