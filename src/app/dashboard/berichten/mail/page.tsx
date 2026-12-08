'use client';

// 'use client' makes this page also run in the browser: it loads the mail there, with your session.

import { usePathname, useSearchParams } from 'next/navigation';
import { Suspense, useCallback, useEffect, useState } from 'react';

import { useDashboard } from '@/hooks/useDashboard';
import { classNames } from '@/lib/classNames';
import { hasEditAccess } from '@/lib/dashboardModules';
import { formatWhen } from '@/lib/formatWhen';
import type { MessageTopic } from '@/lib/messageTopics';
import { TOPICS } from '@/lib/messageTopics';
import { getSupabase } from '@/lib/supabase';
import Button from '@/materials/basics/Button/Button';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Icon from '@/materials/basics/Icon/Icon';
import Interactive from '@/materials/basics/Interactive/Interactive';
import Link from '@/materials/basics/Link/Link';
import Title from '@/materials/basics/Title/Title';
import Card from '@/materials/components/Card/Card';
import EmptyState from '@/materials/components/EmptyState/EmptyState';
import InlineError from '@/materials/components/InlineError/InlineError';
import Menu from '@/materials/components/Menu/Menu';
import { notify } from '@/materials/components/Notification/Notification';
import DashboardHeader from '@/materials/dashboard/DashboardHeader/DashboardHeader';
import type { HeaderAction } from '@/materials/dashboard/DashboardHeader/DashboardHeader';
import MessageList, { TopicTag } from '@/materials/dashboard/MessageList/MessageList';
import SegmentedControl from '@/materials/dashboard/SegmentedControl/SegmentedControl';
import TextInput from '@/materials/forms/TextInput/TextInput';

import type { MailReply } from '../_parts/ReplyBox';
import ReplyBox from '../_parts/ReplyBox';

import '../messages.scss';

// "Berichten › Mail", at /dashboard/berichten/mail/: the mailbox contact@dutchanimecommunity.nl, for the Oyabun only.
// The Edge Function mail-sync copies new mail here every minute over IMAP.

// DAC has one mailbox instead of one per subject (info@, cons@, pers@), so the views sort on the [Topic] in the
// subject, plus "Archief" for what was put away. An invoice that came with a mail goes to "Geld › Kosten" in one go.
// Mail is not forwarded from here.

// A file that came with a mail.
type Attachment = {
	id: number;
	file_name: string;
	size_bytes: number;
	storage_path: string;
};

// A mail as the page loads it, with its files and the answers already sent to it.
type Mail = {
	id: number;
	topic: MessageTopic | null;
	from_address: string;
	from_name: string | null;
	subject: string;
	body: string;
	sent_or_received_at: string;
	read_at: string | null;
	archived_at: string | null;
	attachments: Attachment[];
	answers: MailReply[];
};

// A filter above the list: the inbox, one topic in the inbox, or the archive.
type MailFilter = 'inbox' | 'archive' | MessageTopic;

const PAGE_URL = '/dashboard/berichten/mail/';

// What the list, the open mail and its name for a screen reader show for a mail without a subject.
const NO_SUBJECT = '(geen onderwerp)';

// "Geld › Kosten" opens its panel with the file of ?bijlage= (an attachment's id) already in it.
const COSTS_URL = '/dashboard/geld/';

// The newest mails the page loads; the views and the search work on these in the browser.
const MAIL_LIMIT = 500;

const SIZE_FORMAT = new Intl.NumberFormat('nl-NL', {
	style: 'unit',
	unit: 'kilobyte',
	maximumFractionDigits: 0,
});

// Loads the mail that came in, and the answers sent to it, which are mails too (going out).
const loadMail = async (): Promise<Mail[]> => {
	const supabase = getSupabase();
	const [mailResult, answersResult] = await Promise.all([
		supabase
			.from('mail_messages')
			.select('id, topic, from_address, from_name, subject, body, sent_or_received_at, read_at, archived_at, attachments:mail_attachments (id, file_name, size_bytes, storage_path)')
			.eq('direction', 'in')
			.order('sent_or_received_at', { ascending: false })
			.limit(MAIL_LIMIT),
		supabase
			.from('mail_messages')
			.select('id, reply_to_mail_id, body, created_at, sent_at, send_error')
			.eq('direction', 'out')
			.not('reply_to_mail_id', 'is', null)
			.order('created_at'),
	]);

	if (mailResult.error) {
		throw mailResult.error;
	}

	if (answersResult.error) {
		throw answersResult.error;
	}

	return mailResult.data.map((mail) => ({
		...mail,
		answers: answersResult.data.filter((answer) => answer.reply_to_mail_id === mail.id),
	}));
};

// Opens a file of a mail in a new tab, through a link that works for a minute: the bucket is private.
const openAttachment = async (attachment: Attachment) => {
	const { data, error } = await getSupabase().storage.from('mail').createSignedUrl(attachment.storage_path, 60);

	if (error) {
		notify({
			type: 'error',
			title: 'Het bestand is niet geopend. Probeer het opnieuw.',
		});
		return;
	}

	window.open(data.signedUrl, '_blank', 'noopener');
};

const MailPage = () => {
	const pathname = usePathname();
	const searchParams = useSearchParams();
	const { modules, ownModule } = useDashboard();
	const [mails, setMails] = useState<Mail[]>();
	const [hasFailed, setHasFailed] = useState(false);
	const [filter, setFilter] = useState<MailFilter>('inbox');
	const [query, setQuery] = useState('');
	// The mail whose answer box is open, after "Beantwoorden". Another mail opens with its box closed.
	const [replyingTo, setReplyingTo] = useState<number>();
	const idInUrl = Number(searchParams.get('id'));
	// "Als kosten toevoegen" is only for those who may add costs in "Geld".
	const canAddCosts = hasEditAccess(modules, COSTS_URL);

	const showMail = useCallback(() => {
		loadMail()
			.then(setMails)
			.catch(() => setHasFailed(true));
	}, []);

	useEffect(() => {
		showMail();
	}, [showMail]);

	const all = mails ?? [];
	const inbox = all.filter((mail) => mail.archived_at === null);
	const archive = all.filter((mail) => mail.archived_at !== null);
	const inTopic = inbox.filter((mail) => mail.topic === filter);
	let filteredMails = inTopic;

	if (filter === 'inbox') {
		filteredMails = inbox;
	}

	if (filter === 'archive') {
		filteredMails = archive;
	}

	const search = query.trim().toLowerCase();
	const visibleMails = filteredMails.filter((mail) => !search
		|| `${mail.from_name ?? ''} ${mail.from_address} ${mail.subject} ${mail.body}`.toLowerCase().includes(search));
	const openedFromUrl = all.find((mail) => mail.id === idInUrl);
	// On a computer a mail is always open beside the list: the one in the address, else the first in the list.
	const open = openedFromUrl ?? visibleMails[0];
	const isReplying = open !== undefined && replyingTo === open.id;
	const unreadId = openedFromUrl && openedFromUrl.read_at === null ? openedFromUrl.id : undefined;

	// A mail you open is read: its dot goes.
	useEffect(() => {
		if (unreadId === undefined) {
			return;
		}

		getSupabase()
			.from('mail_messages')
			.update({ read_at: new Date().toISOString() })
			.eq('id', unreadId)
			.then(showMail);
	}, [unreadId, showMail]);

	const changeMail = async (mail: Mail, change: { read_at?: string | null; archived_at?: string | null }, done: string) => {
		const { error } = await getSupabase()
			.from('mail_messages')
			.update(change)
			.eq('id', mail.id);

		if (error) {
			notify({
				type: 'error',
				title: 'Dat lukte niet. Probeer het opnieuw.',
			});
			return;
		}

		notify({ title: done });
		showMail();
	};

	const handleSend = async (mail: Mail, body: string): Promise<boolean> => {
		const { error } = await getSupabase().rpc('reply_to_message', {
			mail_id: mail.id,
			body,
		});

		if (error) {
			notify({
				type: 'error',
				title: 'Niet verstuurd. Probeer het opnieuw.',
			});
			return false;
		}

		notify({ title: 'Verstuurd vanaf contact@.' });
		setReplyingTo(undefined);
		showMail();
		return true;
	};

	// On a phone an opened mail's buttons sit in the round button at the bottom of the screen, where the thumb reaches
	// them; on a wider screen they stay under the mail.
	const phoneActions: HeaderAction[] = [];

	if (openedFromUrl && !isReplying) {
		if (openedFromUrl.archived_at === null) {
			phoneActions.push({
				value: 'Archiveren',
				icon: 'archive',
				variant: 'secondary',
				isPhoneOnly: true,
				onClick: () => changeMail(openedFromUrl, { archived_at: new Date().toISOString() }, 'Gearchiveerd.'),
			});
		} else {
			phoneActions.push({
				value: 'Terug naar de inbox',
				icon: 'arrow-left',
				iconPosition: 'start',
				variant: 'secondary',
				isPhoneOnly: true,
				onClick: () => changeMail(openedFromUrl, { archived_at: null }, 'Terug in de inbox.'),
			});
		}

		phoneActions.push({
			value: 'Beantwoorden',
			icon: 'reply',
			isPhoneOnly: true,
			onClick: () => setReplyingTo(openedFromUrl.id),
		});
	}

	return (
		<>
			<DashboardHeader
				modules={modules}
				ownModule={ownModule}
				currentPath={pathname}
				actions={phoneActions}
			/>

			{hasFailed && (
				<InlineError
					text="De mail is niet geladen."
					onRetry={() => {
						setHasFailed(false);
						showMail();
					}}
				/>
			)}

			{mails && (
				<div className={classNames('messages-inbox', openedFromUrl && 'has-open')}>
					<div className="messages-inbox-filters">
						<SegmentedControl<MailFilter>
							items={[
								{
									value: 'inbox',
									label: 'Alle',
									count: inbox.length,
								},
								...TOPICS.map((topic) => ({
									value: topic.value,
									label: topic.label,
									count: inbox.filter((mail) => mail.topic === topic.value).length,
								})),
								{
									value: 'archive',
									label: 'Archief',
									count: archive.length,
								},
							]}
							value={filter}
							ariaLabel="Welke mail"
							onValueChange={setFilter}
						/>
						<TextInput
							type="search"
							size="small"
							icon="search"
							placeholder="Zoek in de mail"
							aria-label="Zoek in de mail op afzender, onderwerp of tekst"
							value={query}
							onChange={(change) => setQuery(change.target.value)}
						/>
					</div>

					{visibleMails.length === 0 && (
						<EmptyState
							amelia="peeking"
							text={search ? `Geen mail gevonden voor "${query.trim()}".` : 'Hier staat geen mail.'}
						/>
					)}

					{visibleMails.length > 0 && open && (
						<Columns>
							<Column
								span={{
									default: 12,
									desktop: 5,
								}}
								className="messages-inbox-list"
							>
								<MessageList
									pageUrl={PAGE_URL}
									selectedId={open.id}
									items={visibleMails.map((mail) => ({
										id: mail.id,
										sender: mail.from_name ?? mail.from_address,
										at: mail.sent_or_received_at,
										title: mail.subject || NO_SUBJECT,
										topic: mail.topic,
										preview: mail.body,
										isNew: mail.read_at === null,
									}))}
								/>
							</Column>
							<Column
								span={{
									default: 12,
									desktop: 7,
								}}
								className="messages-inbox-open"
							>
								<Button
									value="Mail"
									icon="arrow-left"
									iconPosition="start"
									variant="secondary"
									size="small"
									url={PAGE_URL}
								/>
								<Card
									variant="outline"
									ariaLabel={open.subject || NO_SUBJECT}
								>
									<div className="messages-inbox-head">
										<p className="body is-small messages-inbox-meta">
											{open.topic && <TopicTag topic={open.topic} />}
											<span>{`van ${open.from_address} · ${formatWhen(open.sent_or_received_at).toLowerCase()}`}</span>
										</p>
										<Menu
											triggerLabel={`Meer acties voor ${open.subject || 'deze mail'}`}
											items={[
												{
													label: 'Markeren als ongelezen',
													icon: 'mail',
													onClick: () => changeMail(open, { read_at: null }, 'Staat weer als ongelezen.'),
												},
											]}
										/>
									</div>
									<Title
										text={open.subject || NO_SUBJECT}
										size={3}
										element="h2"
									/>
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
										onSend={(body) => handleSend(open, body)}
									/>
									{!isReplying && (
										<div className="messages-inbox-actions">
											<Button
												value="Beantwoorden"
												icon="reply"
												size="small"
												onClick={() => setReplyingTo(open.id)}
											/>
											{open.archived_at === null && (
												<Button
													value="Archiveren"
													icon="archive"
													variant="secondary"
													size="small"
													onClick={() => changeMail(open, { archived_at: new Date().toISOString() }, 'Gearchiveerd.')}
												/>
											)}
											{open.archived_at !== null && (
												<Button
													value="Terug naar de inbox"
													icon="arrow-left"
													iconPosition="start"
													variant="secondary"
													size="small"
													onClick={() => changeMail(open, { archived_at: null }, 'Terug in de inbox.')}
												/>
											)}
										</div>
									)}
								</Card>
							</Column>
						</Columns>
					)}
				</div>
			)}
		</>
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
