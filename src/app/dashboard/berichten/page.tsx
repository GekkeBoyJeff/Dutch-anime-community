'use client';

// 'use client' makes this page also run in the browser: it loads the forms there, with your session.

import { useQuery } from '@tanstack/react-query';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useState } from 'react';

import { formatWhen } from '@/lib/formatWhen';
import type { MessageTopic } from '@/lib/messageTopics';
import { TOPICS } from '@/lib/messageTopics';
import FactList from '@/materials/components/FactList/FactList';
import type { MenuItem } from '@/materials/components/Menu/Menu';
import Modal from '@/materials/components/Modal/Modal';
import DashboardPage from '@/materials/dashboard/DashboardPage/DashboardPage';
import Quote from '@/materials/dashboard/Quote/Quote';

import { formsQuery } from './_data/loadForms';
import type { FormMessage } from './_data/loadForms';
import { useDeleteForm } from './_data/useDeleteForm';
import { useMarkFormHandled } from './_data/useMarkFormHandled';
import { useSendReply } from './_data/useSendReply';
import Inbox from './_parts/Inbox';
import OpenMessage, { getPhoneActions } from './_parts/OpenMessage';
import type { OpenMessageAction } from './_parts/OpenMessage';
import ReplyBox from './_parts/ReplyBox';

import './messages.scss';

// "Berichten › Formulieren", at /dashboard/berichten/: what visitors sent through the contact form of the site, for the
// Oyabun only (RLS gives the forms to nobody else). The Oyabun answers from contact@ (the form is then handled) or
// marks it handled.

// Views per topic with counts, the list, and the open form beside it: its subject as the title, its fields, then the
// message. On a phone and a tablet the list and the open form are each the whole page: ?id= says which form is open.

// A filter above the list: everything, or one topic.
type MessageFilter = 'all' | MessageTopic;

const PAGE_URL = '/dashboard/berichten/';

// Where "Toevoegen aan de staff" leads for a "Help mee" form: the events, where a con's "Staff" tab adds someone.
const EVENTS_URL = '/dashboard/evenementen/';

const FormsPage = () => {
	const router = useRouter();
	const searchParams = useSearchParams();
	const forms = useQuery(formsQuery());
	const markHandled = useMarkFormHandled();
	const deleteForm = useDeleteForm();
	const sendReply = useSendReply();
	const [filter, setFilter] = useState<MessageFilter>('all');
	const [query, setQuery] = useState('');
	// The form whose answer box is open, after "Beantwoorden". Another form opens with its box closed.
	const [replyingTo, setReplyingTo] = useState<number>();
	const [formToDelete, setFormToDelete] = useState<FormMessage>();
	const idInUrl = Number(searchParams.get('id'));

	const all = forms.data ?? [];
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

	// "Afgehandeld" beside "Beantwoorden", for a form that is still open.
	const getHandledAction = (form: FormMessage): OpenMessageAction | undefined => {
		if (form.handled_at) {
			return undefined;
		}

		return {
			value: 'Afgehandeld',
			icon: 'success',
			onClick: () => markHandled.mutate({
				form,
				isHandled: true,
			}),
		};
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
				onClick: () => markHandled.mutate({
					form,
					isHandled: false,
				}),
			},
			removeItem,
		];
	};

	const handleSend = (form: FormMessage, body: string) => sendReply.mutate({
		target: {
			kind: 'form',
			id: form.id,
			name: form.name,
		},
		body,
	}, {
		onSuccess: () => setReplyingTo(undefined),
	});

	const handleDelete = () => {
		if (!formToDelete) {
			return;
		}

		deleteForm.mutate(formToDelete, {
			onSuccess: () => {
				setFormToDelete(undefined);
				router.replace(PAGE_URL);
			},
		});
	};

	return (
		<>
			<DashboardPage
				actions={openedFromUrl && !isReplying
					? getPhoneActions(getHandledAction(openedFromUrl), () => setReplyingTo(openedFromUrl.id))
					: []}
				query={forms}
				failedText="De formulieren zijn niet geladen."
			>
				{() => (
					<Inbox<MessageFilter>
						filters={[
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
						filter={filter}
						filterLabel="Welke formulieren"
						onFilterChange={setFilter}
						search={query}
						searchPlaceholder="Zoek in berichten"
						searchLabel="Zoek in de formulieren op naam, e-mail, onderwerp of tekst"
						onSearchChange={setQuery}
						emptyText={search ? `Geen bericht gevonden voor "${query.trim()}".` : 'Hier staat nog geen formulier.'}
						items={visibleForms.map((form) => ({
							id: form.id,
							sender: form.name,
							at: form.created_at,
							title: form.subject,
							topic: form.topic,
							preview: form.message,
							isNew: form.handled_at === null,
						}))}
						openId={open?.id}
						hasOpen={openedFromUrl !== undefined}
						pageUrl={PAGE_URL}
						backLabel="Formulieren"
					>
						{open && (
							<OpenMessage
								title={open.subject}
								topic={open.topic}
								meta={`formulier op ${open.page} · ${formatWhen(open.created_at).toLowerCase()}`}
								tag={open.handled_at
									? {
										value: 'Afgehandeld',
										tone: 'good',
									}
									: undefined}
								menuLabel={`Meer acties voor het bericht van ${open.name}`}
								menuItems={buildFormMenuItems(open)}
								isReplying={isReplying}
								onReply={() => setReplyingTo(open.id)}
								action={getHandledAction(open)}
							>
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
									isPending={sendReply.isPending}
									onSend={(body) => handleSend(open, body)}
								/>
							</OpenMessage>
						)}
					</Inbox>
				)}
			</DashboardPage>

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
				isConfirmDisabled={deleteForm.isPending}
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
