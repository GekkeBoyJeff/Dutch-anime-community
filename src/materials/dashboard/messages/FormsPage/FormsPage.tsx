'use client';

// FormsPage is "Berichten › Formulieren", at /dashboard/berichten/: what visitors sent through the contact form of the
// site, for the Oyabun only (RLS gives the forms to nobody else). A form is read once it is opened, and goes to the
// archive when it is done with, the same as a mail; the Oyabun answers it from contact@.

import { useQuery } from '@tanstack/react-query';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';

import { formsQuery, useDeleteForm, useMarkFormRead } from '@/data/messages/forms';
import type { FormMessage } from '@/data/messages/forms';
import { useChangeMessage } from '@/data/messages/messages';
import type { MessageChange } from '@/data/messages/messages';
import { useMarkReadOnOpen } from '@/hooks/useMarkReadOnOpen';
import { filterByChoices } from '@/lib/filterByChoices';
import type { FilterChoice, FilterChoiceSection } from '@/lib/filterByChoices';
import { formatList } from '@/lib/formatList';
import { matchesSearch } from '@/lib/matchesSearch';
import { CLOSING_URL, FORMS_URL } from '@/lib/messages/buildMessageUrls';
import { FORMS_MAILBOX_ADDRESS } from '@/lib/messages/formsMailbox';
import { removeGreeting } from '@/lib/messages/removeGreeting';
import type { TagProps } from '@/materials/basics/Tag/Tag';
import type { EmptyStateProps } from '@/materials/components/EmptyState/EmptyState';
import Modal from '@/materials/components/Modal/Modal';
import type { HeaderAction } from '@/materials/dashboard/DashboardHeader/DashboardHeader';
import DashboardPage from '@/materials/dashboard/DashboardPage/DashboardPage';
import { buildFilterMenuHeaderAction } from '@/materials/dashboard/FilterMenu/FilterMenu';
import type { FilterMenuProps } from '@/materials/dashboard/FilterMenu/FilterMenu';
import { buildConversationActions } from '@/materials/dashboard/messages/MessageConversation/MessageConversation';
import type { ConversationActions } from '@/materials/dashboard/messages/MessageConversation/MessageConversation';
import MessageInbox from '@/materials/dashboard/messages/MessageInbox/MessageInbox';

// The pages a form was filled in on, each once, in the order they first came.
const listFilledPages = (forms: FormMessage[]): string[] => [...new Set(forms.map((form) => form.filledOn))];

// Where a form stands, under its name in the Filter: the page it is on and the pages it was filled in on before
// ("/samenwerken, eerst /partners"), or that it left the site and where it stood.
const describeFormPlace = (formsNamed: FormMessage[]): string => {
	const formPath = formsNamed.find((form) => form.formPath)?.formPath;

	if (!formPath) {
		return `niet meer op de site · stond op ${formatList(listFilledPages(formsNamed))}`;
	}

	const earlierPages = listFilledPages(formsNamed).filter((page) => page !== formPath);

	return earlierPages.length > 0 ? `${formPath}, eerst ${formatList(earlierPages)}` : formPath;
};

// The choices of the Filter: each form, by name, with where it stands; and answered or not. The forms are one
// section, so choosing two of them shows both.
const buildFormChoices = (forms: FormMessage[]): FilterChoiceSection<FormMessage>[] => {
	const names = [...new Set(forms.map((form) => form.formName))].toSorted((first, second) => first.localeCompare(second));
	const formChoices: FilterChoice<FormMessage>[] = names.map((name) => ({
		value: `form:${name}`,
		label: name,
		description: describeFormPlace(forms.filter((form) => form.formName === name)),
		matches: (form) => form.formName === name,
	}));

	return [
		{
			heading: 'Formulier',
			items: formChoices,
		},
		{
			heading: 'Laat alleen zien',
			items: [
				{
					value: 'unanswered',
					label: 'Nog niet beantwoord',
					matches: (form) => !form.isAnswered,
				},
				{
					value: 'answered',
					label: 'Beantwoord',
					matches: (form) => form.isAnswered,
				},
			],
		},
	];
};

// What the inbox shows where no form is in the list (EmptyState): what the search found nothing for, that the filter
// leaves nothing, or that the archive or the inbox is empty, with the way to the archive.
const buildEmptyState = (searched: string, isFiltered: boolean, isArchiveOpen: boolean, onOpenArchive: () => void): EmptyStateProps => {
	if (searched) {
		return {
			amelia: 'peeking',
			text: `Geen formulier gevonden voor ‘${searched}’.`,
		};
	}

	if (isFiltered) {
		return {
			amelia: 'peeking',
			text: 'Geen formulier met dit filter.',
		};
	}

	if (isArchiveOpen) {
		return {
			amelia: 'peeking',
			text: 'Het archief is leeg.',
		};
	}

	return {
		amelia: 'waving',
		title: 'De inbox is leeg',
		text: 'Nieuwe formulieren van de site komen hier binnen. Je krijgt een melding bij de bel.',
		action: {
			value: 'Naar het archief',
			icon: 'archive',
			variant: 'outline',
			onClick: onOpenArchive,
		},
	};
};

// "Afsluiting" below the desktop width, in the tab bar: Formulieren is a tab of the module there, and "Afsluiting" is in
// the menu only.
const CLOSING_HEADER_ACTION: HeaderAction = {
	value: 'Afsluiting',
	icon: 'edit',
	url: CLOSING_URL,
	variant: 'secondary',
	isMobileOnly: true,
};

// The tag of a form that was answered, in the list and above the open form.
const ANSWERED_TAG: TagProps = {
	value: 'Beantwoord',
	icon: 'check',
	tone: 'good',
};

// The Filter and the archive, the list, and the open form beside it as a conversation: the form with its fields first,
// the answers beside it, what they wrote back by mail with its files, and the field to answer. The header holds the
// search over them. A reply by mail puts the form at the top of the list, with its time and text, unread and back in the
// inbox. On a phone and a tablet the list and the open form are each the whole page: ?id= says which form is open, and
// its page has no header.
const FormsPage = () => {
	const router = useRouter();
	const searchParams = useSearchParams();
	const forms = useQuery(formsQuery());
	const { mutate: markFormRead } = useMarkFormRead();
	const changeMessage = useChangeMessage();
	const deleteForm = useDeleteForm();
	const [filterValue, setFilterValue] = useState<string[]>([]);
	const [isFilterOpen, setIsFilterOpen] = useState(false);
	const [isArchiveOpen, setIsArchiveOpen] = useState(false);
	const [query, setQuery] = useState('');
	const [formToDelete, setFormToDelete] = useState<FormMessage>();
	const idInUrl = Number(searchParams.get('id'));

	const all = forms.data ?? [];
	const archived = all.filter((form) => form.archived_at !== null);
	const inView = all.filter((form) => (form.archived_at !== null) === isArchiveOpen);
	const filtered = filterByChoices(inView, buildFormChoices(all), filterValue);
	const visibleForms = filtered.chosen.filter((form) => {
		const texts = form.items.map((item) => item.text).join(' ');
		const facts = form.items.flatMap((item) => item.form?.facts ?? []);
		const fieldValues = facts.map((fact) => fact.value).join(' ');

		return matchesSearch([form.name, form.email, form.subject, form.formName, texts, fieldValues], query);
	});
	// An inbox without forms says so in its bar ("Inbox") instead of offering a Filter over nothing, and has no Filter
	// button beside the title on a phone either.
	const isInboxEmpty = !isArchiveOpen && inView.length === 0;
	const filter: FilterMenuProps | undefined = isInboxEmpty
		? undefined
		: {
			open: isFilterOpen,
			onOpenChange: setIsFilterOpen,
			sections: filtered.sections,
			value: filterValue,
			onValueChange: setFilterValue,
			searchPlaceholder: 'Zoek een formulier',
			resultCount: filtered.chosen.length,
		};
	const filterActions = filter ? [buildFilterMenuHeaderAction(() => setIsFilterOpen(true))] : [];
	const openedFromUrl = all.find((form) => form.id === idInUrl);
	// On a computer a form is always open beside the list: the one in the address, else the first in the list.
	const open = openedFromUrl ?? visibleForms[0];

	useMarkReadOnOpen(openedFromUrl?.id, openedFromUrl?.read_at === null, markFormRead);

	// A form put in the archive leaves the address, out of the inbox: on a computer the first form of the list then opens
	// beside it, on a phone and a tablet the list shows again.
	const handleChange = (form: FormMessage, change: MessageChange) => changeMessage.mutate({
		change,
		target: {
			kind: 'form',
			id: form.id,
		},
		title: form.subject,
	}, {
		onSuccess: () => {
			if (change === 'archive') {
				router.replace(FORMS_URL);
			}
		},
	});

	// The button and the ⋯ menu of the open form: into the archive or back to the inbox, unread again, and removing it
	// (spam, or someone who asks).
	const buildFormActions = (form: FormMessage): ConversationActions => {
		const { action, menuItems } = buildConversationActions(form.archived_at !== null, (change) => handleChange(form, change), () => setFormToDelete(form));

		return {
			action: {
				...action,
				isPending: changeMessage.isPending,
			},
			menuItems,
		};
	};

	const handleDelete = () => {
		if (!formToDelete) {
			return;
		}

		deleteForm.mutate(formToDelete, {
			onSuccess: () => {
				setFormToDelete(undefined);
				router.replace(FORMS_URL);
			},
		});
	};

	return (
		<>
			<DashboardPage
				actions={[...filterActions, CLOSING_HEADER_ACTION]}
				// On a phone and a tablet the open form is a page of its own, with its own way back to the list; the tab bar
				// then keeps its room for the answer field.
				isDesktopOnly={openedFromUrl !== undefined}
				search={{
					value: query,
					placeholder: 'Zoek in formulieren, namen en mailadressen',
					ariaLabel: 'Zoek in de formulieren op naam, e-mail, formulier, onderwerp of tekst',
					onValueChange: setQuery,
				}}
				query={forms}
				failedText="De formulieren zijn niet geladen."
				loadingShape="inbox"
			>
				{() => (
					<MessageInbox
						filter={filter}
						archive={{
							count: archived.length,
							open: isArchiveOpen,
							onOpenChange: setIsArchiveOpen,
						}}
						caption={isArchiveOpen ? `${visibleForms.length} in het archief, nieuwste eerst` : undefined}
						empty={buildEmptyState(query.trim(), filterValue.length > 0, isArchiveOpen, () => setIsArchiveOpen(true))}
						items={visibleForms.map((form) => ({
							id: form.id,
							sender: form.name,
							at: form.newestReceived.at,
							title: form.subject,
							preview: removeGreeting(form.newestReceived.text),
							tag: form.isAnswered ? ANSWERED_TAG : undefined,
							isNew: form.read_at === null,
						}))}
						openId={open?.id}
						hasOpen={openedFromUrl !== undefined}
						pageUrl={FORMS_URL}
						conversation={open && {
							...buildFormActions(open),
							back: {
								value: 'Formulieren',
								url: FORMS_URL,
							},
							title: open.subject,
							contactName: open.name,
							contactAddress: open.email,
							mailboxAddress: FORMS_MAILBOX_ADDRESS,
							member: open.member,
							menuLabel: `Meer acties voor het bericht van ${open.name}`,
							items: open.items,
							tag: open.isAnswered ? ANSWERED_TAG : { value: 'Nog niet beantwoord' },
							target: {
								kind: 'form',
								id: open.id,
							},
						}}
					/>
				)}
			</DashboardPage>

			<Modal
				open={formToDelete !== undefined}
				onClose={() => setFormToDelete(undefined)}
				title="Bericht verwijderen?"
				text={`Het bericht van ${formToDelete?.name ?? ''} verdwijnt uit Berichten, met de antwoorden. Dit kan niet terug.`}
				variant="danger"
				confirmLabel="Verwijderen"
				isConfirmPending={deleteForm.isPending}
				onConfirm={handleDelete}
			/>
		</>
	);
};

export default FormsPage;
