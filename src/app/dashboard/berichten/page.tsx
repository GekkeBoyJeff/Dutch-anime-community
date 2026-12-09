'use client';

// 'use client' makes this page also run in the browser: it loads the forms there, with your session.

import { useQuery } from '@tanstack/react-query';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useState } from 'react';

import { useDashboard } from '@/hooks/useDashboard';
import type { MenuItem } from '@/materials/components/Menu/Menu';
import Modal from '@/materials/components/Modal/Modal';
import DashboardPage from '@/materials/dashboard/DashboardPage/DashboardPage';

import { formsQuery } from './_data/loadForms';
import type { FormMessage } from './_data/loadForms';
import { useChangeMessage } from './_data/useChangeMessage';
import { useDeleteForm } from './_data/useDeleteForm';
import { useMarkFormRead } from './_data/useMarkFormRead';
import Conversation, { buildChangeItems } from './_parts/Conversation';
import Inbox, { sortIntoViews } from './_parts/Inbox';
import type { InboxFilter } from './_parts/Inbox';
import { useMarkReadOnOpen } from './_parts/useMarkReadOnOpen';

import './messages.scss';

// "Berichten › Formulieren", at /dashboard/berichten/: what visitors sent through the contact form of the site, for the
// Oyabun only (RLS gives the forms to nobody else). A form is read once it is opened, and goes to the archive when it is
// done with, the same as a mail; the Oyabun answers it from contact@.

// The views (the inbox, per topic, and the archive) with counts, the list, and the open form beside it as a chat: the
// form with its fields as the first bubble, the answers beside it, and the field to answer. On a phone and a tablet the
// list and the open form are each the whole page: ?id= says which form is open.

const PAGE_URL = '/dashboard/berichten/';

const FormsPage = () => {
	const router = useRouter();
	const searchParams = useSearchParams();
	const { own } = useDashboard();
	const forms = useQuery(formsQuery(own.id));
	const { mutate: markFormRead } = useMarkFormRead();
	const changeMessage = useChangeMessage();
	const deleteForm = useDeleteForm();
	const [filter, setFilter] = useState<InboxFilter>('inbox');
	const [query, setQuery] = useState('');
	const [formToDelete, setFormToDelete] = useState<FormMessage>();
	const idInUrl = Number(searchParams.get('id'));

	const all = forms.data ?? [];
	const views = sortIntoViews(all, filter);
	const search = query.trim().toLowerCase();
	const visibleForms = views.chosen.filter((form) => {
		const texts = form.items.map((item) => item.text).join(' ');
		const fieldValues = form.items.flatMap((item) => item.facts ?? []).map((fact) => fact.value).join(' ');
		const text = `${form.name} ${form.email} ${form.subject} ${texts} ${fieldValues}`;

		return !search || text.toLowerCase().includes(search);
	});
	const openedFromUrl = all.find((form) => form.id === idInUrl);
	// On a computer a form is always open beside the list: the one in the address, else the first in the list.
	const open = openedFromUrl ?? visibleForms[0];

	useMarkReadOnOpen(openedFromUrl?.id, openedFromUrl?.read_at === null, markFormRead);

	// The ⋯ menu of the open form: unread again, into the archive or back to the inbox, and removing it (spam, or someone
	// who asks).
	const buildFormMenuItems = (form: FormMessage): MenuItem[] => [
		...buildChangeItems(form.archived_at !== null, (change) => changeMessage.mutate({
			change,
			target: {
				kind: 'form',
				id: form.id,
			},
		})),
		{
			label: 'Verwijderen',
			icon: 'trash',
			isDanger: true,
			onClick: () => setFormToDelete(form),
		},
	];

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
				query={forms}
				failedText="De formulieren zijn niet geladen."
			>
				{() => (
					<Inbox
						filters={views.filters}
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
							preview: form.items[0]?.text ?? '',
							isNew: form.read_at === null,
						}))}
						openId={open?.id}
						hasOpen={openedFromUrl !== undefined}
						pageUrl={PAGE_URL}
						backLabel="Formulieren"
					>
						{open && (
							<Conversation
								key={open.id}
								topic={open.topic}
								place={`formulier op ${open.page}`}
								title={open.subject}
								contactName={open.name}
								contactAddress={open.email}
								menuLabel={`Meer acties voor het bericht van ${open.name}`}
								menuItems={buildFormMenuItems(open)}
								items={open.items}
								target={{
									kind: 'form',
									id: open.id,
								}}
							/>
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
