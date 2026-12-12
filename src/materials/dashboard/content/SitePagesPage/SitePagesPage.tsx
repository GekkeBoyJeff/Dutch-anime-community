'use client';

// SitePagesPage is "Inhoud › Pagina's", at /dashboard/inhoud/: every page of the site, with its step, when it was last
// changed and by whom. A row opens the page editor, where the editors change a page and send it for approval.

import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

import type { ContentPerson } from '@/data/content/contentPeople';
import { sitePagesQuery, useAddSitePage, useRemoveSitePage } from '@/data/content/sitePages';
import type { PageListRow } from '@/data/content/sitePages';
import { useDashboard } from '@/hooks/useDashboard';
import { getSiteHost } from '@/lib/buildSiteUrl';
import { buildPageEditorUrl } from '@/lib/content/buildContentUrls';
import { findPathProblem } from '@/lib/content/findPathProblem';
import { getPageStepTag } from '@/lib/content/getPageStepTag';
import { formatWhen } from '@/lib/formatDates';
import { makeAddressPart } from '@/lib/makeAddressPart';
import { matchesSearch } from '@/lib/matchesSearch';
import type { TagProps } from '@/materials/basics/Tag/Tag';
import EmptyState from '@/materials/components/EmptyState/EmptyState';
import Modal from '@/materials/components/Modal/Modal';
import DashboardPage from '@/materials/dashboard/DashboardPage/DashboardPage';
import DataTable from '@/materials/dashboard/DataTable/DataTable';
import type { DataTableItem } from '@/materials/dashboard/DataTable/DataTable';
import FilterBar from '@/materials/dashboard/FilterBar/FilterBar';
import Hint from '@/materials/dashboard/Hint/Hint';
import Field from '@/materials/forms/Field/Field';
import TextInput from '@/materials/forms/TextInput/TextInput';

type PageFilter = 'all' | 'waiting';

// The tag of a page in the list: waiting (for whom), sent back or "Live" as everywhere, and otherwise "Concept".
const buildPageStatus = (page: PageListRow, isWebDeveloper: boolean, webDeveloperName: string): TagProps => {
	if (page.status === 'waiting' || page.status === 'returned' || page.status === 'live') {
		return getPageStepTag(page.status, isWebDeveloper, webDeveloperName);
	}

	return {
		value: 'Concept',
		tone: 'yellow',
	};
};

// The address typed in "Nieuwe pagina", tidied part by part: no dash at the end of a part, no empty part.
const tidyPagePath = (address: string): string => {
	const parts = address.split('/').map(makeAddressPart);
	const filledParts = parts.filter(Boolean);

	return `/${filledParts.join('/')}`;
};

// What a row needs besides its page: who looks, the names and faces of who changed pages, and the site's host.
type SitePageRowContext = {
	isWebDeveloper: boolean;
	webDeveloperName: string;
	people: Map<number, ContentPerson>;
	siteHost: string;
	onDelete: (page: PageListRow) => void;
};

// One page as a row of the list: its title as a link to the editor with its address under it, its step, when and by
// whom it was changed last, and for the web developer "Verwijderen" in its ⋯ (never for Home).
const buildSitePageRow = (page: PageListRow, context: SitePageRowContext): DataTableItem => {
	const status = buildPageStatus(page, context.isWebDeveloper, context.webDeveloperName);
	const person = page.editedBy === undefined ? undefined : context.people.get(page.editedBy);
	const edited = page.editedAt ? formatWhen(page.editedAt, 'dayTime') : '';
	const canDelete = context.isWebDeveloper && page.path !== '/';

	return {
		id: page.id,
		cells: [
			{
				kind: 'title',
				value: page.title,
				url: buildPageEditorUrl(page.id),
				sub: `${context.siteHost}${page.path}`,
				summary: [page.path, edited].filter(Boolean).join(' · '),
				icon: page.icon,
			},
			{
				kind: 'tag',
				value: status.value,
				tone: status.tone,
			},
			{
				kind: 'text',
				value: edited,
			},
			person && {
				kind: 'person',
				name: person.name,
				avatar: {
					src: person.avatarUrl,
				},
			},
		],
		actions: canDelete
			? [
				{
					label: 'Verwijderen',
					icon: 'trash',
					isDanger: true,
					onClick: () => context.onDelete(page),
				},
			]
			: undefined,
	};
};

type NewSitePageDialogProps = {
	// Whether the dialog is open.
	open: boolean;
	// The title as typed.
	title: string;
	// The address as typed, without the site's host in front.
	address: string;
	// What is wrong with the address as typed. Defaults to none.
	pathProblem?: string;
	// Why the page was not made, after "Maken". Defaults to none.
	error?: string;
	// Whether the page is being made.
	isPending: boolean;
	// Called with the title as it is typed.
	onTitleChange: (title: string) => void;
	// Called with the address as it is typed, in lower case with anything but letters, digits, / and - as a dash.
	onAddressChange: (address: string) => void;
	// Called when it closes.
	onClose: () => void;
	// Called by "Maken".
	onConfirm: () => void;
};

// "Nieuwe pagina": a title, and an address that follows the title until it is changed.
const NewSitePageDialog = ({
	open,
	title,
	address,
	pathProblem,
	error,
	isPending,
	onTitleChange,
	onAddressChange,
	onClose,
	onConfirm,
}: NewSitePageDialogProps) => {
	return (
		<Modal
			open={open}
			onClose={onClose}
			title="Nieuwe pagina"
			text="Een titel en een adres. De blokken zet je er daarna in."
			confirmLabel="Maken"
			isConfirmDisabled={!title.trim() || !address || pathProblem !== undefined}
			isConfirmPending={isPending}
			onConfirm={onConfirm}
			className="site-pages-form"
		>
			<Field label="Titel">
				<TextInput
					size="small"
					value={title}
					maxLength={100}
					onChange={(change) => onTitleChange(change.target.value)}
				/>
			</Field>
			<Field
				label="Adres"
				description="Volgt de titel; je kunt het aanpassen. Met een / maak je een pagina onder een andere, zoals over-dac/geschiedenis."
				error={error ?? pathProblem}
				isInvalid={Boolean(error ?? pathProblem)}
			>
				<TextInput
					size="small"
					prefix={`${getSiteHost()}/`}
					className="site-pages-form-address"
					value={address}
					// While typing a hyphen or a slash may still end the address; the ends are tidied when it is made.
					onChange={(change) => onAddressChange(change.target.value.toLowerCase().replace(/[^a-z0-9/-]/g, '-'))}
				/>
			</Field>
		</Modal>
	);
};

type DeleteSitePageDialogProps = {
	// The page to remove. Defaults to none: the dialog is closed.
	page?: PageListRow;
	// Whether a menu bar or footer links to the page, which then leads nowhere.
	isLinked: boolean;
	// Whether the page is being removed.
	isPending: boolean;
	// Called when it closes.
	onClose: () => void;
	// Called by "Verwijderen".
	onConfirm: () => void;
};

// "<titel> verwijderen?": the address goes offline and its links go to Home; a menu bar or footer that links to it is
// named, because that link would lead nowhere.
const DeleteSitePageDialog = ({
	page,
	isLinked,
	isPending,
	onClose,
	onConfirm,
}: DeleteSitePageDialogProps) => {
	return (
		<Modal
			open={page !== undefined}
			onClose={onClose}
			variant="danger"
			title={`${page?.title ?? ''} verwijderen?`}
			text={`${getSiteHost()}${page?.path ?? ''} gaat offline. Links ernaar gaan naar Home.${isLinked ? ' Een menubalk of footer linkt ernaar: haal die link daar weg.' : ''}`}
			confirmLabel="Verwijderen"
			isConfirmPending={isPending}
			onConfirm={onConfirm}
		/>
	);
};

// Only the web developer adds a page (a title and an address, no templates) and removes one from its ⋯, because that
// touches the addresses of the site. The database refuses both to anyone else; hiding the buttons only
// keeps the screen honest.
const SitePagesPage = () => {
	const { own } = useDashboard();
	const sitePages = useQuery(sitePagesQuery());
	const router = useRouter();
	const addPage = useAddSitePage();
	const removePage = useRemoveSitePage();
	const { isWebDeveloper } = own;
	const [filter, setFilter] = useState<PageFilter>('all');
	const [search, setSearch] = useState('');
	const [isNewOpen, setIsNewOpen] = useState(false);
	const [newTitle, setNewTitle] = useState('');
	const [newAddress, setNewAddress] = useState('');
	const [isAddressTouched, setIsAddressTouched] = useState(false);
	const [newError, setNewError] = useState<string>();
	const [pageToDelete, setPageToDelete] = useState<PageListRow>();
	const siteHost = getSiteHost();
	const newPath = tidyPagePath(newAddress);

	// Once the page is added, the editor opens it.
	const handleCreate = () => addPage.mutate({
		title: newTitle.trim(),
		path: newPath,
	}, {
		onSuccess: (pageId) => router.push(buildPageEditorUrl(pageId)),
		// 23505: the address is taken; anything else is a refusal or a bad address.
		onError: (error) => setNewError('code' in error && error.code === '23505' ? 'Dit adres bestaat al.' : 'De pagina is niet gemaakt. Kijk het adres na.'),
	});

	// The dialog closes once the page is removed and the pages have loaded again.
	const handleDelete = () => {
		if (!pageToDelete) {
			return;
		}

		removePage.mutate(pageToDelete, {
			onSuccess: () => setPageToDelete(undefined),
		});
	};

	const openNewPage = () => {
		setNewTitle('');
		setNewAddress('');
		setIsAddressTouched(false);
		setNewError(undefined);
		setIsNewOpen(true);
	};

	// The address follows the title until it is changed by hand.
	const handleTitleChange = (title: string) => {
		setNewTitle(title);
		setNewError(undefined);

		if (!isAddressTouched) {
			setNewAddress(makeAddressPart(title));
		}
	};

	const handleAddressChange = (address: string) => {
		setIsAddressTouched(true);
		setNewError(undefined);
		setNewAddress(address);
	};

	return (
		<DashboardPage
			actions={isWebDeveloper && sitePages.data
				? [
					{
						value: 'Nieuwe pagina',
						icon: 'plus',
						iconPosition: 'end',
						onClick: openNewPage,
					},
				]
				: []}
			query={sitePages}
			failedText="De pagina's zijn niet geladen."
		>
			{({ pages, people, webDeveloperName, siteLinks }) => {
				const takenPaths = pages.map((page) => page.path);
				const waitingCount = pages.filter((page) => page.status === 'waiting').length;
				const ofFilter = pages.filter((page) => filter === 'all' || page.status === 'waiting');
				const matching = ofFilter.filter((page) => matchesSearch([page.title, page.path], search));

				return (
					<>
						<FilterBar
							filters={{
								items: [
									{
										value: 'all',
										label: 'Alles',
										count: pages.length,
									},
									{
										value: 'waiting',
										label: 'Ter goedkeuring',
										count: waitingCount,
									},
								],
								value: filter,
								ariaLabel: 'Welke pagina\'s',
								onValueChange: setFilter,
							}}
							search={{
								value: search,
								placeholder: 'Zoek een pagina',
								ariaLabel: 'Zoek een pagina',
								onValueChange: setSearch,
							}}
						/>

						{matching.length === 0 && (
							<EmptyState
								icon="file"
								text={filter === 'waiting' ? 'Er wacht niets op goedkeuring.' : 'Geen pagina die hierbij past.'}
							/>
						)}

						{matching.length > 0 && (
							<DataTable
								columns={[
									{
										heading: 'Pagina',
									},
									{
										heading: 'Status',
									},
									{
										heading: 'Bewerkt',
										isDetail: true,
									},
									{
										heading: 'Door',
										isDetail: true,
									},
								]}
								items={matching.map((page) => buildSitePageRow(page, {
									isWebDeveloper,
									webDeveloperName,
									people,
									siteHost,
									onDelete: setPageToDelete,
								}))}
							/>
						)}

						{!isWebDeveloper && (
							<Hint
								icon="lock"
								text={`Een pagina toevoegen of verwijderen doet ${webDeveloperName}, de web-developer. Wat jij verandert, keurt ${webDeveloperName} goed voordat het live gaat.`}
							/>
						)}

						<NewSitePageDialog
							open={isNewOpen}
							title={newTitle}
							address={newAddress}
							pathProblem={newAddress ? findPathProblem(newPath, takenPaths) : undefined}
							error={newError}
							isPending={addPage.isPending}
							onTitleChange={handleTitleChange}
							onAddressChange={handleAddressChange}
							onClose={() => setIsNewOpen(false)}
							onConfirm={handleCreate}
						/>

						<DeleteSitePageDialog
							page={pageToDelete}
							isLinked={pageToDelete !== undefined && siteLinks.includes(pageToDelete.path)}
							isPending={removePage.isPending}
							onClose={() => setPageToDelete(undefined)}
							onConfirm={handleDelete}
						/>
					</>
				);
			}}
		</DashboardPage>
	);
};

export default SitePagesPage;
