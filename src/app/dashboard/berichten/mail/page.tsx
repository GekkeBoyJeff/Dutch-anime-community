'use client';

// 'use client' makes this page also run in the browser: it loads the mail there, with your session.

import { useQuery } from '@tanstack/react-query';
import { useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useRef, useState } from 'react';

import { useDashboard } from '@/hooks/useDashboard';
import { hasEditAccess } from '@/lib/dashboardModules';
import { formatWhen } from '@/lib/formatWhen';
import type { MessageTopic } from '@/lib/messageTopics';
import { TOPICS } from '@/lib/messageTopics';
import Icon from '@/materials/basics/Icon/Icon';
import Interactive from '@/materials/basics/Interactive/Interactive';
import Link from '@/materials/basics/Link/Link';
import DashboardPage from '@/materials/dashboard/DashboardPage/DashboardPage';

import { useSendReply } from '../_data/useSendReply';
import Inbox from '../_parts/Inbox';
import OpenMessage, { getPhoneActions } from '../_parts/OpenMessage';
import type { OpenMessageAction } from '../_parts/OpenMessage';
import ReplyBox from '../_parts/ReplyBox';

import { mailQuery } from './_data/loadMail';
import type { Mail } from './_data/loadMail';
import { openAttachment } from './_data/openAttachment';
import { useChangeMail } from './_data/useChangeMail';
import { useMarkMailRead } from './_data/useMarkMailRead';

import '../messages.scss';

// "Berichten › Mail", at /dashboard/berichten/mail/: the mailbox contact@dutchanimecommunity.nl, for the Oyabun only.
// The Edge Function mail-sync copies new mail here every minute over IMAP.

// DAC has one mailbox instead of one per subject (info@, cons@, pers@), so the views sort on the [Topic] in the
// subject, plus "Archief" for what was put away. An invoice that came with a mail goes to "Geld › Kosten" in one go.
// Mail is not forwarded from here.

// A filter above the list: the inbox, one topic in the inbox, or the archive.
type MailFilter = 'inbox' | 'archive' | MessageTopic;

const PAGE_URL = '/dashboard/berichten/mail/';

// What the list, the open mail and its name for a screen reader show for a mail without a subject.
const NO_SUBJECT = '(geen onderwerp)';

// "Geld › Kosten" opens its panel with the file of ?bijlage= (an attachment's id) already in it.
const COSTS_URL = '/dashboard/geld/';

const SIZE_FORMAT = new Intl.NumberFormat('nl-NL', {
	style: 'unit',
	unit: 'kilobyte',
	maximumFractionDigits: 0,
});

const MailPage = () => {
	const searchParams = useSearchParams();
	const { modules } = useDashboard();
	const mail = useQuery(mailQuery());
	const changeMail = useChangeMail();
	const { mutate: markMailRead } = useMarkMailRead();
	const sendReply = useSendReply();
	const [filter, setFilter] = useState<MailFilter>('inbox');
	const [query, setQuery] = useState('');
	// The mail whose answer box is open, after "Beantwoorden". Another mail opens with its box closed.
	const [replyingTo, setReplyingTo] = useState<number>();
	const idInUrl = Number(searchParams.get('id'));
	// "Als kosten toevoegen" is only for those who may add costs in "Geld".
	const canAddCosts = hasEditAccess(modules, COSTS_URL);

	const all = mail.data ?? [];
	const inbox = all.filter((item) => item.archived_at === null);
	const archive = all.filter((item) => item.archived_at !== null);
	const inTopic = inbox.filter((item) => item.topic === filter);
	let filteredMails = inTopic;

	if (filter === 'inbox') {
		filteredMails = inbox;
	}

	if (filter === 'archive') {
		filteredMails = archive;
	}

	const search = query.trim().toLowerCase();
	const visibleMails = filteredMails.filter((item) => !search
		|| `${item.from_name ?? ''} ${item.from_address} ${item.subject} ${item.body}`.toLowerCase().includes(search));
	const openedFromUrl = all.find((item) => item.id === idInUrl);
	// On a computer a mail is always open beside the list: the one in the address, else the first in the list.
	const open = openedFromUrl ?? visibleMails[0];
	const isReplying = open !== undefined && replyingTo === open.id;
	const openedId = openedFromUrl?.id;
	const isOpenedUnread = openedFromUrl?.read_at === null;
	// The mail whose opening was handled, so a mail marked unread again stays unread while it is open.
	const handledOpenedId = useRef<number>(undefined);

	// A mail you open is read: its dot goes, once per opening. An effect on the opened id, because a mail also opens
	// from the address (?id=), without a click on this page.
	useEffect(() => {
		if (openedId === undefined) {
			handledOpenedId.current = undefined;
			return;
		}

		if (handledOpenedId.current === openedId) {
			return;
		}

		handledOpenedId.current = openedId;

		if (isOpenedUnread) {
			markMailRead(openedId);
		}
	}, [openedId, isOpenedUnread, markMailRead]);

	// "Archiveren" beside "Beantwoorden", or "Terug naar de inbox" for a mail in the archive.
	const getArchiveAction = (openMail: Mail): OpenMessageAction => {
		if (openMail.archived_at === null) {
			return {
				value: 'Archiveren',
				icon: 'archive',
				onClick: () => changeMail.mutate({
					mailId: openMail.id,
					change: 'archive',
				}),
			};
		}

		return {
			value: 'Terug naar de inbox',
			icon: 'arrow-left',
			iconPosition: 'start',
			onClick: () => changeMail.mutate({
				mailId: openMail.id,
				change: 'unarchive',
			}),
		};
	};

	const handleSend = (openMail: Mail, body: string) => sendReply.mutate({
		target: {
			kind: 'mail',
			id: openMail.id,
		},
		body,
	}, {
		onSuccess: () => setReplyingTo(undefined),
	});

	return (
		<DashboardPage
			actions={openedFromUrl && !isReplying
				? getPhoneActions(getArchiveAction(openedFromUrl), () => setReplyingTo(openedFromUrl.id))
				: []}
			query={mail}
			failedText="De mail is niet geladen."
		>
			{() => (
				<Inbox<MailFilter>
					filters={[
						{
							value: 'inbox',
							label: 'Alle',
							count: inbox.length,
						},
						...TOPICS.map((topic) => ({
							value: topic.value,
							label: topic.label,
							count: inbox.filter((item) => item.topic === topic.value).length,
						})),
						{
							value: 'archive',
							label: 'Archief',
							count: archive.length,
						},
					]}
					filter={filter}
					filterLabel="Welke mail"
					onFilterChange={setFilter}
					search={query}
					searchPlaceholder="Zoek in de mail"
					searchLabel="Zoek in de mail op afzender, onderwerp of tekst"
					onSearchChange={setQuery}
					emptyText={search ? `Geen mail gevonden voor "${query.trim()}".` : 'Hier staat geen mail.'}
					items={visibleMails.map((item) => ({
						id: item.id,
						sender: item.from_name ?? item.from_address,
						at: item.sent_or_received_at,
						title: item.subject || NO_SUBJECT,
						topic: item.topic,
						preview: item.body,
						isNew: item.read_at === null,
					}))}
					openId={open?.id}
					hasOpen={openedFromUrl !== undefined}
					pageUrl={PAGE_URL}
					backLabel="Mail"
				>
					{open && (
						<OpenMessage
							title={open.subject || NO_SUBJECT}
							topic={open.topic}
							meta={`van ${open.from_address} · ${formatWhen(open.sent_or_received_at).toLowerCase()}`}
							menuLabel={`Meer acties voor ${open.subject || 'deze mail'}`}
							menuItems={[
								{
									label: 'Markeren als ongelezen',
									icon: 'mail',
									onClick: () => changeMail.mutate({
										mailId: open.id,
										change: 'unread',
									}),
								},
							]}
							isReplying={isReplying}
							onReply={() => setReplyingTo(open.id)}
							action={getArchiveAction(open)}
						>
							<p className="body messages-inbox-text">{open.body}</p>
							{open.attachments.length > 0 && (
								<ul className="messages-inbox-files">
									{open.attachments.map((attachment) => (
										<li
											key={attachment.id}
											className="messages-inbox-file"
										>
											<Icon name="file" />
											<Interactive
												value={attachment.file_name}
												onClick={() => openAttachment(attachment)}
												className="body is-small messages-inbox-file-name"
											/>
											<span className="body is-caption messages-inbox-file-size">{SIZE_FORMAT.format(attachment.size_bytes / 1000)}</span>
											{canAddCosts && (
												<Link
													value="Als kosten toevoegen"
													url={`${COSTS_URL}?bijlage=${attachment.id}`}
												/>
											)}
										</li>
									))}
								</ul>
							)}
							<ReplyBox
								to={open.from_address}
								items={open.answers}
								isOpen={isReplying}
								isPending={sendReply.isPending}
								onSend={(body) => handleSend(open, body)}
							/>
						</OpenMessage>
					)}
				</Inbox>
			)}
		</DashboardPage>
	);
};

// useSearchParams needs a Suspense boundary in a static export: the page is built without an address, and reads ?id=
// in the browser.
const MailPageWithSearchParams = () => (
	<Suspense>
		<MailPage />
	</Suspense>
);

export default MailPageWithSearchParams;
