'use client';

// 'use client' makes this page also run in the browser: it loads the pages there, with the signed-in member's session.

import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';

import { useDashboard } from '@/hooks/useDashboard';
import { formatWhen } from '@/lib/formatDates';
import { makeAddressPart } from '@/lib/makeAddressPart';
import type { TagProps } from '@/materials/basics/Tag/Tag';
import EmptyState from '@/materials/components/EmptyState/EmptyState';
import Modal from '@/materials/components/Modal/Modal';
import DashboardPage from '@/materials/dashboard/DashboardPage/DashboardPage';
import DataTable from '@/materials/dashboard/DataTable/DataTable';
import type { DataTableItem } from '@/materials/dashboard/DataTable/DataTable';
import Hint from '@/materials/dashboard/Hint/Hint';
import SegmentedControl from '@/materials/dashboard/SegmentedControl/SegmentedControl';
import Field from '@/materials/forms/Field/Field';
import TextInput from '@/materials/forms/TextInput/TextInput';

import { findPathProblem } from './_data/findPathProblem';
import { sitePagesQuery } from './_data/loadSitePages';
import type { PageListRow } from './_data/loadSitePages';
import { useAddSitePage } from './_data/useAddSitePage';
import { useRemoveSitePage } from './_data/useRemoveSitePage';
import { getSiteHost } from './_parts/getSiteHost';

import './content.scss';
import './site-pages.scss';

// "Inhoud › Pagina's", at /dashboard/inhoud/: every page of the site, with its step, when it was last changed and by
// whom. A row opens the page editor, where the editors change a page and send it for approval.

type PageFilter = 'all' | 'waiting';

// The tag of a page in the list: "Live", "Concept", waiting (for whom), or sent back.
const buildPageStatus = (page: PageListRow, isWebDeveloper: boolean, webDeveloperName: string): TagProps => {
	if (page.status === 'waiting') {
		return {
			value: isWebDeveloper ? 'Wacht op jou' : `Wacht op ${webDeveloperName}`,
			tone: 'yellow',
		};
	}

	if (page.status === 'returned') {
		return {
			value: 'Teruggestuurd',
			tone: 'red',
		};
	}

	if (page.status === 'live') {
		return {
			value: 'Live',
			tone: 'good',
		};
	}

	return {
		value: 'Concept',
		tone: 'yellow',
	};
};

// Only the web developer adds a page (a title and an address, no templates) and removes one from its ⋯, because that
// touches the addresses of the site. The database refuses both to anyone else; hiding the buttons only
// keeps the screen honest.
const SitePagesPage = () => {
	const { own } = useDashboard();
	const sitePages = useQuery(sitePagesQuery());
	const addPage = useAddSitePage();
	const removePage = useRemoveSitePage();
	const isWebDeveloper = own.roles.includes('web_developer');
	const [filter, setFilter] = useState<PageFilter>('all');
	const [query, setQuery] = useState('');
	const [isNewOpen, setIsNewOpen] = useState(false);
	const [newTitle, setNewTitle] = useState('');
	const [newAddress, setNewAddress] = useState('');
	const [isAddressTouched, setIsAddressTouched] = useState(false);
	const [newError, setNewError] = useState<string>();
	const [pageToDelete, setPageToDelete] = useState<PageListRow>();
	const siteHost = getSiteHost();
	// The address typed in "Nieuwe pagina", tidied part by part (no dash at the end of a part, no empty part).
	const newPath = `/${newAddress.split('/').map(makeAddressPart).filter(Boolean).join('/')}`;

	// Once the page is added, the editor opens it.
	const handleCreate = () => addPage.mutate({
		title: newTitle.trim(),
		path: newPath,
	}, {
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
				// What is wrong with the address typed in "Nieuwe pagina".
				const newPathProblem = newAddress ? findPathProblem(newPath, takenPaths) : undefined;
				// "Verwijderen" also says when the menu or the footer links to the page: that link would then lead nowhere.
				const isLinkedPageToDelete = pageToDelete !== undefined && siteLinks.includes(pageToDelete.path);
				const waitingCount = pages.filter((page) => page.status === 'waiting').length;
				const search = query.trim().toLowerCase();
				const ofFilter = pages.filter((page) => filter === 'all' || page.status === 'waiting');
				const matching = ofFilter.filter((page) => `${page.title} ${page.path}`.toLowerCase().includes(search));

				return (
					<>
						<div className="content-filters">
							<SegmentedControl
								items={[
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
								]}
								value={filter}
								ariaLabel="Welke pagina's"
								onValueChange={setFilter}
							/>
							<TextInput
								type="search"
								size="small"
								icon="search"
								placeholder="Zoek een pagina"
								aria-label="Zoek een pagina"
								value={query}
								onChange={(change) => setQuery(change.target.value)}
							/>
						</div>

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
								items={matching.map((page): DataTableItem => {
									const status = buildPageStatus(page, isWebDeveloper, webDeveloperName);
									const person = page.editedBy === undefined ? undefined : people.get(page.editedBy);
									const edited = page.editedAt ? formatWhen(page.editedAt, 'dayTime') : '';
									const canDelete = isWebDeveloper && page.path !== '/';

									return {
										id: page.id,
										cells: [
											{
												kind: 'title',
												value: page.title,
												url: `/dashboard/inhoud/pagina/?id=${page.id}`,
												sub: `${siteHost}${page.path}`,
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
													onClick: () => setPageToDelete(page),
												},
											]
											: undefined,
									};
								})}
							/>
						)}

						{!isWebDeveloper && (
							<Hint
								icon="lock"
								text={`Een pagina toevoegen of verwijderen doet ${webDeveloperName}, de web-developer. Wat jij verandert, keurt ${webDeveloperName} goed voordat het live gaat.`}
							/>
						)}

						<Modal
							open={isNewOpen}
							onOpenChange={setIsNewOpen}
							title="Nieuwe pagina"
							text="Een titel en een adres. De blokken zet je er daarna in."
							confirmLabel="Maken"
							isConfirmDisabled={!newTitle.trim() || !newAddress || newPathProblem !== undefined || addPage.isPending}
							onConfirm={handleCreate}
							className="site-pages-form"
						>
							<Field label="Titel">
								<TextInput
									size="small"
									value={newTitle}
									maxLength={100}
									onChange={(change) => {
										setNewTitle(change.target.value);
										setNewError(undefined);

										if (!isAddressTouched) {
											setNewAddress(makeAddressPart(change.target.value));
										}
									}}
								/>
							</Field>
							<Field
								label="Adres"
								description="Volgt de titel; je kunt het aanpassen. Met een / maak je een pagina onder een andere, zoals over-dac/geschiedenis."
								error={newError ?? newPathProblem}
								isInvalid={Boolean(newError ?? newPathProblem)}
							>
								<TextInput
									size="small"
									prefix={`${siteHost}/`}
									className="site-pages-form-address"
									value={newAddress}
									onChange={(change) => {
										setIsAddressTouched(true);
										setNewError(undefined);
										// While typing a hyphen or a slash may still end the address; the ends are tidied in newPath.
										setNewAddress(change.target.value.toLowerCase().replace(/[^a-z0-9/-]/g, '-'));
									}}
								/>
							</Field>
						</Modal>

						<Modal
							open={pageToDelete !== undefined}
							onOpenChange={(open) => {
								if (!open) {
									setPageToDelete(undefined);
								}
							}}
							variant="danger"
							title={`${pageToDelete?.title ?? ''} verwijderen?`}
							text={`${siteHost}${pageToDelete?.path ?? ''} gaat offline. Links ernaar gaan naar Home.${isLinkedPageToDelete ? ' Een menubalk of footer linkt ernaar: haal die link daar weg.' : ''}`}
							confirmLabel="Verwijderen"
							isConfirmDisabled={removePage.isPending}
							onConfirm={handleDelete}
						/>
					</>
				);
			}}
		</DashboardPage>
	);
};

export default SitePagesPage;
