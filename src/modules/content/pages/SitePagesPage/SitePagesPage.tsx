'use client';

import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';

import type { Person } from '@/data/loadPeople';
import { useDashboard } from '@/hooks/useDashboard';
import { getSiteHost } from '@/lib/buildSiteUrl';
import { formatWhen } from '@/lib/formatDates';
import { matchesSearch } from '@/lib/matchesSearch';
import { buildPageEditorUrl } from '@/lib/urls/buildContentUrls';
import type { TagProps } from '@/materials/basics/Tag/Tag';
import EmptyState from '@/materials/components/EmptyState/EmptyState';
import Modal from '@/materials/components/Modal/Modal';
import DashboardPage from '@/materials/dashboard/DashboardPage/DashboardPage';
import DataTable from '@/materials/dashboard/DataTable/DataTable';
import type { DataTableItem } from '@/materials/dashboard/DataTable/DataTable';
import FilterBar from '@/materials/dashboard/FilterBar/FilterBar';
import Hint from '@/materials/dashboard/Hint/Hint';
import type { PageListRow } from '@/modules/content/data/sitePages';
import { sitePagesQuery, useRemoveSitePage } from '@/modules/content/data/sitePages';
import { getPageStepTag } from '@/modules/content/lib/getPageStepTag';

import NewSitePageDialog from './NewSitePageDialog';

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

// What a row needs besides its page: who looks, the names and faces of who changed pages, and the site's host.
type SitePageRowContext = {
	isWebDeveloper: boolean;
	webDeveloperName: string;
	people: Map<number, Person>;
	siteHost: string;
	onDelete: (page: PageListRow) => void;
};

// One page as a row of the list: its title as a link to the editor with its address under it, its step, when and by
// whom it was changed last, and for the web developer "Verwijderen" in its ⋯ (never for Home).
const buildSitePageRow = (page: PageListRow, context: SitePageRowContext): DataTableItem => {
	const status = buildPageStatus(page, context.isWebDeveloper, context.webDeveloperName);
	const person = page.editedBy === undefined ? undefined : context.people.get(page.editedBy);
	const edited = page.editedAt ? formatWhen(page.editedAt, 'todayTime') : '';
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

type DeleteSitePageDialogProps = {
	// The page to remove. Defaults to none: the dialog is closed.
	page?: PageListRow;
	// Whether a menu bar or footer links to the page, which then leads nowhere.
	isLinked: boolean;
	// Called when it closes: without removing, or once the page is removed and the pages have loaded again.
	onClose: () => void;
};

// "<titel> verwijderen?": the address goes offline and its links go to Home; a menu bar or footer that links to it is
// named, because that link would lead nowhere. It removes the page itself (useRemoveSitePage).
const DeleteSitePageDialog = ({
	page,
	isLinked,
	onClose,
}: DeleteSitePageDialogProps) => {
	const removePage = useRemoveSitePage();

	// While the page is being removed the dialog stays open: closed, it could be opened for another page, which would
	// show this removal as busy and close when it ends.
	const handleClose = () => {
		if (!removePage.isPending) {
			onClose();
		}
	};

	const handleDelete = () => {
		if (!page) {
			return;
		}

		removePage.mutate(page, { onSuccess: onClose });
	};

	return (
		<Modal
			open={page !== undefined}
			onClose={handleClose}
			variant="danger"
			title={`${page?.title ?? ''} verwijderen?`}
			text={`${getSiteHost()}${page?.path ?? ''} gaat offline. Links ernaar gaan naar Home.${isLinked ? ' Een menubalk of footer linkt ernaar: haal die link daar weg.' : ''}`}
			confirmLabel="Verwijderen"
			isConfirmPending={removePage.isPending}
			onConfirm={handleDelete}
		/>
	);
};

/**
 * SitePagesPage is "Inhoud › Pagina's", at /dashboard/inhoud/: every page of the site, with its step, when it was last
 * changed and by whom. A row opens the page editor, where the editors change a page and send it for approval.
 *
 * Only the web developer adds a page (a title and an address, no templates) and removes one from its ⋯, because that
 * touches the addresses of the site. The database refuses both to anyone else; hiding the buttons only
 * keeps the screen honest.
 */
const SitePagesPage = () => {
	const { own } = useDashboard();
	const sitePages = useQuery(sitePagesQuery());
	const { isWebDeveloper } = own;
	const [filter, setFilter] = useState<PageFilter>('all');
	const [search, setSearch] = useState('');
	const [isNewOpen, setIsNewOpen] = useState(false);
	const [pageToDelete, setPageToDelete] = useState<PageListRow>();
	const siteHost = getSiteHost();

	return (
		<DashboardPage
			actions={isWebDeveloper && sitePages.data
				? [
					{
						value: 'Nieuwe pagina',
						icon: 'plus',
						onClick: () => setIsNewOpen(true),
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
							takenPaths={takenPaths}
							onClose={() => setIsNewOpen(false)}
						/>

						<DeleteSitePageDialog
							page={pageToDelete}
							isLinked={pageToDelete !== undefined && siteLinks.includes(pageToDelete.path)}
							onClose={() => setPageToDelete(undefined)}
						/>
					</>
				);
			}}
		</DashboardPage>
	);
};

export default SitePagesPage;
