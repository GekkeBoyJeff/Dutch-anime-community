'use client';

// 'use client' makes this page also run in the browser: it loads the forms there, with your session.

import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useCallback, useEffect, useState } from 'react';

import { useDashboard } from '@/hooks/useDashboard';
import { classNames } from '@/lib/classNames';
import { formatWhen } from '@/lib/formatWhen';
import type { MessageTopic } from '@/lib/messageTopics';
import { TOPICS } from '@/lib/messageTopics';
import { getSupabase } from '@/lib/supabase';
import Button from '@/materials/basics/Button/Button';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Tag from '@/materials/basics/Tag/Tag';
import Title from '@/materials/basics/Title/Title';
import Card from '@/materials/components/Card/Card';
import EmptyState from '@/materials/components/EmptyState/EmptyState';
import FactList from '@/materials/components/FactList/FactList';
import InlineError from '@/materials/components/InlineError/InlineError';
import Menu from '@/materials/components/Menu/Menu';
import type { MenuItem } from '@/materials/components/Menu/Menu';
import Modal from '@/materials/components/Modal/Modal';
import { notify } from '@/materials/components/Notification/Notification';
import DashboardHeader from '@/materials/dashboard/DashboardHeader/DashboardHeader';
import type { HeaderAction } from '@/materials/dashboard/DashboardHeader/DashboardHeader';
import MessageList, { TopicTag } from '@/materials/dashboard/MessageList/MessageList';
import Quote from '@/materials/dashboard/Quote/Quote';
import SegmentedControl from '@/materials/dashboard/SegmentedControl/SegmentedControl';
import TextInput from '@/materials/forms/TextInput/TextInput';

import type { MailReply } from './_parts/ReplyBox';
import ReplyBox from './_parts/ReplyBox';

import './messages.scss';

// "Berichten › Formulieren", at /dashboard/berichten/: what visitors sent through the contact form of the site, for the
// Oyabun only (RLS gives the forms to nobody else). The Oyabun answers from contact@ (the form is then handled) or
// marks it handled.

// Views per topic with counts, the list, and the open form beside it: its subject as the title, its fields, then the
// message. On a phone and a tablet the list and the open form are each the whole page: ?id= says which form is open.

// One field of a form beyond name, e-mail and message, such as "Discord".
type FormField = {
	label: string;
	value: string;
};

// A form as the page loads it, with the answers already sent to it.
type FormMessage = {
	id: number;
	created_at: string;
	topic: MessageTopic;
	page: string;
	name: string;
	email: string;
	subject: string;
	message: string;
	fields: FormField[];
	handled_at: string | null;
	answers: MailReply[];
};

// A filter above the list: everything, or one topic.
type MessageFilter = 'all' | MessageTopic;

const PAGE_URL = '/dashboard/berichten/';

// Where "Toevoegen aan de staff" leads for a "Help mee" form: the events, where a con's "Staff" tab adds someone.
const EVENTS_URL = '/dashboard/evenementen/';

// The newest forms the page loads; the views and the search work on these in the browser.
const FORM_LIMIT = 500;

const loadForms = async (): Promise<FormMessage[]> => {
	const { data, error } = await getSupabase()
		.from('form_messages')
		.select('id, created_at, topic, page, name, email, subject, message, fields, handled_at, answers:mail_messages (id, body, created_at, sent_at, send_error)')
		.order('created_at', { ascending: false })
		.limit(FORM_LIMIT);

	if (error) {
		throw error;
	}

	return data.map((form) => ({
		...form,
		// The column is jsonb, so the generated types call it Json; submit_form_message() only ever stores a list of
		// {label, value}, in the order of the form.
		fields: form.fields as FormField[],
		answers: form.answers.toSorted((first, second) => first.created_at.localeCompare(second.created_at)),
	}));
};

const FormsPage = () => {
	const pathname = usePathname();
	const router = useRouter();
	const searchParams = useSearchParams();
	const { modules, ownModule } = useDashboard();
	const [forms, setForms] = useState<FormMessage[]>();
	const [hasFailed, setHasFailed] = useState(false);
	const [filter, setFilter] = useState<MessageFilter>('all');
	const [query, setQuery] = useState('');
	// The form whose answer box is open, after "Beantwoorden". Another form opens with its box closed.
	const [replyingTo, setReplyingTo] = useState<number>();
	const [formToDelete, setFormToDelete] = useState<FormMessage>();
	const idInUrl = Number(searchParams.get('id'));

	const showForms = useCallback(() => {
		loadForms()
			.then(setForms)
			.catch(() => setHasFailed(true));
	}, []);

	useEffect(() => {
		showForms();
	}, [showForms]);

	const all = forms ?? [];
	const filteredForms = all.filter((form) => filter === 'all' || form.topic === filter);
	const search = query.trim().toLowerCase();
	const visibleForms = filteredForms.filter((form) => {
		const fieldValues = form.fields.map((field) => field.value).join(' ');
		const text = `${form.name} ${form.email} ${form.subject} ${form.message} ${fieldValues}`;

		return !search || text.toLowerCase().includes(search);
	});
	const openedFromUrl = all.find((form) => form.id === idInUrl);
	// On a computer a form is always open beside the list: the one in the address, else the first in the list.
	const open = openedFromUrl ?? visibleForms[0];
	const isReplying = open !== undefined && replyingTo === open.id;

	const markHandled = async (form: FormMessage, handledAt: string | null) => {
		const { error } = await getSupabase()
			.from('form_messages')
			.update({ handled_at: handledAt })
			.eq('id', form.id);

		if (error) {
			notify({
				type: 'error',
				title: 'Dat lukte niet. Probeer het opnieuw.',
			});
			return;
		}

		notify({ title: handledAt ? `${form.name} staat als afgehandeld.` : `${form.name} staat weer open.` });
		showForms();
	};

	const handleSend = async (form: FormMessage, body: string): Promise<boolean> => {
		const { error } = await getSupabase().rpc('reply_to_message', {
			form_message_id: form.id,
			body,
		});

		if (error) {
			notify({
				type: 'error',
				title: 'Niet verstuurd. Probeer het opnieuw.',
			});
			return false;
		}

		notify({ title: `Verstuurd vanaf contact@. ${form.name} staat als afgehandeld.` });
		setReplyingTo(undefined);
		showForms();
		return true;
	};

	// The ⋯ menu of the open form: back to open when it was handled, and removing it (spam, or someone who asks).
	const buildFormMenuItems = (form: FormMessage): MenuItem[] => {
		const removeItem: MenuItem = {
			label: 'Verwijderen',
			icon: 'trash',
			isDanger: true,
			onClick: () => setFormToDelete(form),
		};

		if (!form.handled_at) {
			return [removeItem];
		}

		return [
			{
				label: 'Terug naar open',
				icon: 'rotate',
				onClick: () => markHandled(form, null),
			},
			removeItem,
		];
	};

	const handleDelete = async () => {
		if (!formToDelete) {
			return;
		}

		const { error } = await getSupabase()
			.from('form_messages')
			.delete()
			.eq('id', formToDelete.id);

		if (error) {
			notify({
				type: 'error',
				title: 'Verwijderen lukte niet. Probeer het opnieuw.',
			});
			return;
		}

		notify({ title: `Het bericht van ${formToDelete.name} is verwijderd.` });
		setFormToDelete(undefined);
		router.replace(PAGE_URL);
		showForms();
	};

	// On a phone an opened form's buttons sit in the round button at the bottom of the screen, where the thumb reaches
	// them; on a wider screen they stay under the message.
	const phoneActions: HeaderAction[] = [];

	if (openedFromUrl && !isReplying) {
		if (!openedFromUrl.handled_at) {
			phoneActions.push({
				value: 'Afgehandeld',
				icon: 'success',
				variant: 'secondary',
				isPhoneOnly: true,
				onClick: () => markHandled(openedFromUrl, new Date().toISOString()),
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
					text="De formulieren zijn niet geladen."
					onRetry={() => {
						setHasFailed(false);
						showForms();
					}}
				/>
			)}

			{forms && (
				<div className={classNames('messages-inbox', openedFromUrl && 'has-open')}>
					<div className="messages-inbox-filters">
						<SegmentedControl<MessageFilter>
							items={[
								{
									value: 'all',
									label: 'Alles',
									count: all.length,
								},
								...TOPICS.map((topic) => ({
									value: topic.value,
									label: topic.label,
									count: all.filter((form) => form.topic === topic.value).length,
								})),
							]}
							value={filter}
							ariaLabel="Welke formulieren"
							onValueChange={setFilter}
						/>
						<TextInput
							type="search"
							size="small"
							icon="search"
							placeholder="Zoek in berichten"
							aria-label="Zoek in de formulieren op naam, e-mail, onderwerp of tekst"
							value={query}
							onChange={(change) => setQuery(change.target.value)}
						/>
					</div>

					{visibleForms.length === 0 && (
						<EmptyState
							amelia="peeking"
							text={search ? `Geen bericht gevonden voor "${query.trim()}".` : 'Hier staat nog geen formulier.'}
						/>
					)}

					{visibleForms.length > 0 && open && (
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
									items={visibleForms.map((form) => ({
										id: form.id,
										sender: form.name,
										at: form.created_at,
										title: form.subject,
										topic: form.topic,
										preview: form.message,
										isNew: form.handled_at === null,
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
									value="Formulieren"
									icon="arrow-left"
									iconPosition="start"
									variant="secondary"
									size="small"
									url={PAGE_URL}
								/>
								<Card
									variant="outline"
									ariaLabel={open.subject}
								>
									<div className="messages-inbox-head">
										<p className="body is-small messages-inbox-meta">
											<TopicTag topic={open.topic} />
											<span>{`formulier op ${open.page} · ${formatWhen(open.created_at).toLowerCase()}`}</span>
											{open.handled_at && (
												<Tag
													value="Afgehandeld"
													tone="good"
												/>
											)}
										</p>
										<Menu
											triggerLabel={`Meer acties voor het bericht van ${open.name}`}
											items={buildFormMenuItems(open)}
										/>
									</div>
									<Title
										text={open.subject}
										size={3}
										element="h2"
									/>
									<FactList
										items={[
											{
												label: 'Naam',
												value: open.name,
											},
											{
												label: 'E-mail',
												value: open.email,
											},
											...open.fields,
										]}
										variant="strong-value"
									/>
									<Quote text={open.message} />
									<ReplyBox
										to={open.email}
										items={open.answers}
										isOpen={isReplying}
										action={open.topic === 'help_mee'
											? {
												value: 'Toevoegen aan de staff',
												url: EVENTS_URL,
											}
											: undefined}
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
											{!open.handled_at && (
												<Button
													value="Afgehandeld"
													icon="success"
													variant="secondary"
													size="small"
													onClick={() => markHandled(open, new Date().toISOString())}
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

			<Modal
				open={formToDelete !== undefined}
				onOpenChange={(isOpen) => {
					if (!isOpen) {
						setFormToDelete(undefined);
					}
				}}
				title="Bericht verwijderen?"
				text={`Het bericht van ${formToDelete?.name ?? ''} verdwijnt uit Berichten. Dit kan niet terug.`}
				variant="danger"
				confirmLabel="Verwijderen"
				onConfirm={handleDelete}
			/>
		</>
	);
};

// useSearchParams needs a Suspense boundary in a static export: the page is built without an address, and reads ?id=
// in the browser.
const FormsPageWithSearchParams = () => (
	<Suspense>
		<FormsPage />
	</Suspense>
);

export default FormsPageWithSearchParams;
