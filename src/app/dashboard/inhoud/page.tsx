'use client';

// 'use client' makes this page also run in the browser: it loads the pages there, with the signed-in member's session.

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';

import { useDashboard } from '@/hooks/useDashboard';
import { makeAddressPart, formatEdited, loadContentPeople, loadContentViewer, SITE_HOST } from '@/lib/loadContent';
import type { ContentPerson, ContentViewer } from '@/lib/loadContent';
import { getSupabase } from '@/lib/supabase';
import Avatar from '@/materials/basics/Avatar/Avatar';
import Icon from '@/materials/basics/Icon/Icon';
import type { IconName } from '@/materials/basics/Icon/Icon';
import Tag from '@/materials/basics/Tag/Tag';
import type { TagTone } from '@/materials/basics/Tag/Tag';
import VisuallyHidden from '@/materials/basics/VisuallyHidden/VisuallyHidden';
import Menu from '@/materials/components/Menu/Menu';
import Modal from '@/materials/components/Modal/Modal';
import { notify } from '@/materials/components/Notification/Notification';
import DashboardHeader from '@/materials/dashboard/DashboardHeader/DashboardHeader';
import EmptyState from '@/materials/dashboard/EmptyState/EmptyState';
import Hint from '@/materials/dashboard/Hint/Hint';
import InlineError from '@/materials/dashboard/InlineError/InlineError';
import SegmentedControl from '@/materials/dashboard/SegmentedControl/SegmentedControl';
import Field from '@/materials/forms/Field/Field';
import TextInput from '@/materials/forms/TextInput/TextInput';
import type { Database } from '@/types/database.types';

import { findPathProblem } from './findPathProblem';
import { loadSiteLinks } from './loadSiteLinks';

import './inhoud.scss';

// "Inhoud › Pagina's", at /dashboard/inhoud/: every page of the site, with its step, when it was last changed and by
// whom. A row opens the page editor, where the redactie changes a page and sends it for approval.

type VersionStatus = Database['public']['Enums']['page_version_status'];

// One page as the list shows it.
type PageRow = {
	id: number;
	path: string;
	title: string;
	icon: IconName;
	// The open version's step (a draft, waiting, sent back), or live when nothing is open.
	status: VersionStatus | 'none';
	editedAt?: string;
	editedBy?: number;
};

type LoadedPages = {
	pages: PageRow[];
	people: Map<number, ContentPerson>;
	viewer: ContentViewer;
	// The addresses the menu bar and the footer link to as they are live, for "Verwijderen".
	siteLinks: string[];
};

type PageFilter = 'all' | 'waiting';

// The steps a version can be in while it is not live yet.
const OPEN_STATUSES: VersionStatus[] = ['draft', 'waiting', 'returned'];

// Loads every page with its open or live version (who changed it last, and when), the links of the menu bars and
// footers, and who looks.
const loadPages = async (): Promise<LoadedPages> => {
	const supabase = getSupabase();
	const [pagesResult, versionsResult, viewer, siteLinks] = await Promise.all([
		supabase.from('pages').select('id, path, title, icon, live_version_id').order('created_at').order('id'),
		supabase
			.from('page_versions')
			.select('id, page_id, status, edited_by, edited_at')
			.in('status', [...OPEN_STATUSES, 'live']),
		loadContentViewer(),
		loadSiteLinks(),
	]);

	if (pagesResult.error) {
		throw pagesResult.error;
	}

	if (versionsResult.error) {
		throw versionsResult.error;
	}

	const pages = pagesResult.data.map((page): PageRow => {
		const versions = versionsResult.data.filter((version) => version.page_id === page.id);
		const listedVersion = versions.find((version) => version.status !== 'live') ?? versions[0];

		return {
			id: page.id,
			path: page.path,
			title: page.title,
			icon: page.icon as IconName,
			status: listedVersion?.status ?? 'none',
			editedAt: listedVersion?.edited_at,
			editedBy: listedVersion?.edited_by ?? undefined,
		};
	});

	return {
		pages,
		people: await loadContentPeople(pages.map((page) => page.editedBy ?? null)),
		viewer,
		siteLinks,
	};
};

// The tag of a page in the list: Live, Concept, waiting (for whom), or sent back.
const buildPageStatus = (page: PageRow, viewer: ContentViewer): { value: string; tone: TagTone } => {
	if (page.status === 'waiting') {
		return {
			value: viewer.isWebDeveloper ? 'Wacht op jou' : `Wacht op ${viewer.webDeveloperName}`,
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
	const pathname = usePathname();
	const router = useRouter();
	const { modules, ownModule } = useDashboard();
	const [loaded, setLoaded] = useState<LoadedPages>();
	const [hasFailed, setHasFailed] = useState(false);
	const [filter, setFilter] = useState<PageFilter>('all');
	const [query, setQuery] = useState('');
	const [isNewOpen, setIsNewOpen] = useState(false);
	const [newTitle, setNewTitle] = useState('');
	const [newAddress, setNewAddress] = useState('');
	const [isAddressTouched, setIsAddressTouched] = useState(false);
	const [newError, setNewError] = useState<string>();
	const [pageToDelete, setPageToDelete] = useState<PageRow>();

	const showPages = useCallback(() => {
		loadPages()
			.then(setLoaded)
			.catch(() => setHasFailed(true));
	}, []);

	useEffect(() => {
		showPages();
	}, [showPages]);

	// The address typed in "Nieuwe pagina", tidied part by part (no dash at the end of a part, no empty part), and what is
	// wrong with it.
	const newPath = `/${newAddress.split('/').map(makeAddressPart).filter(Boolean).join('/')}`;
	const takenPaths = (loaded?.pages ?? []).map((page) => page.path);
	const newPathProblem = newAddress ? findPathProblem(newPath, takenPaths) : undefined;
	// "Verwijderen" also says when the menu or the footer links to the page: that link would then lead nowhere.
	const isLinkedPageToDelete = pageToDelete !== undefined && loaded !== undefined && loaded.siteLinks.includes(pageToDelete.path);

	const handleCreate = async () => {
		const { data, error } = await getSupabase()
			.from('pages')
			.insert({
				title: newTitle.trim(),
				path: newPath,
			})
			.select('id')
			.single();

		if (error) {
			// 23505: the address is taken; anything else is a refusal or a bad address.
			setNewError(error.code === '23505' ? 'Dit adres bestaat al.' : 'De pagina is niet gemaakt. Kijk het adres na.');

			return;
		}

		router.push(`/dashboard/inhoud/pagina/?id=${data.id}`);
	};

	const handleDelete = async () => {
		if (!pageToDelete) {
			return;
		}

		const { error } = await getSupabase().from('pages').delete().eq('id', pageToDelete.id);

		setPageToDelete(undefined);

		if (error) {
			notify({
				title: 'De pagina is niet verwijderd.',
				type: 'error',
			});

			return;
		}

		notify({ title: `${pageToDelete.title} is verwijderd.` });
		showPages();
	};

	const openNewPage = () => {
		setNewTitle('');
		setNewAddress('');
		setIsAddressTouched(false);
		setNewError(undefined);
		setIsNewOpen(true);
	};

	const pages = loaded?.pages ?? [];
	const waitingCount = pages.filter((page) => page.status === 'waiting').length;
	const search = query.trim().toLowerCase();
	const ofFilter = pages.filter((page) => filter === 'all' || page.status === 'waiting');
	const matching = ofFilter.filter((page) => `${page.title} ${page.path}`.toLowerCase().includes(search));
	const isWebDeveloper = loaded?.viewer.isWebDeveloper ?? false;

	return (
		<>
			<DashboardHeader
				modules={modules}
				ownModule={ownModule}
				currentPath={pathname}
				actions={isWebDeveloper
					? [
						{
							value: 'Nieuwe pagina',
							icon: 'plus',
							iconPosition: 'end',
							onClick: openNewPage,
						},
					]
					: []}
			/>

			<div className="content-filters">
				<SegmentedControl
					items={[
						{
							value: 'all',
							label: 'Alles',
							count: loaded ? pages.length : undefined,
						},
						{
							value: 'waiting',
							label: 'Ter goedkeuring',
							count: loaded ? waitingCount : undefined,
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
					className="content-search"
				/>
			</div>

			{hasFailed && (
				<InlineError
					text="De pagina's zijn niet geladen."
					onRetry={() => {
						setHasFailed(false);
						showPages();
					}}
				/>
			)}

			{loaded && matching.length === 0 && (
				<EmptyState
					icon="file"
					text={filter === 'waiting' ? 'Er wacht niets op goedkeuring.' : 'Geen pagina die hierbij past.'}
				/>
			)}

			{loaded && matching.length > 0 && (
				<table className="content-table">
					<thead>
						<tr>
							<th scope="col">Pagina</th>
							<th scope="col">Status</th>
							<th
								scope="col"
								className="is-wide-only"
							>
								Bewerkt
							</th>
							<th
								scope="col"
								className="is-wide-only"
							>
								Door
							</th>
							{isWebDeveloper && (
								<th scope="col">
									<VisuallyHidden value="Acties" />
								</th>
							)}
						</tr>
					</thead>
					<tbody>
						{matching.map((page) => {
							const status = buildPageStatus(page, loaded.viewer);
							const person = page.editedBy === undefined ? undefined : loaded.people.get(page.editedBy);
							const edited = page.editedAt ? formatEdited(page.editedAt) : '';

							return (
								<tr key={page.id}>
									<td>
										<span className="content-item">
											<span className="content-item-icon is-wide-only">
												<Icon name={page.icon} />
											</span>
											<span className="content-item-text">
												<Link
													href={`/dashboard/inhoud/pagina/?id=${page.id}`}
													className="content-row-link"
												>
													{page.title}
												</Link>
												<span className="content-item-sub is-wide-only">{`${SITE_HOST}${page.path}`}</span>
												<span className="content-item-sub is-narrow-only">{[page.path, edited].filter(Boolean).join(' · ')}</span>
											</span>
										</span>
									</td>
									<td>
										<Tag
											value={status.value}
											tone={status.tone}
											isPill
										/>
									</td>
									<td className="is-wide-only">{edited}</td>
									<td className="is-wide-only">
										{person && (
											<span className="content-person">
												<Avatar
													src={person.avatarUrl}
													size={24}
												/>
												{person.name}
											</span>
										)}
									</td>
									{isWebDeveloper && (
										<td className="content-actions">
											{page.path !== '/' && (
												<Menu
													triggerLabel={`Meer acties voor ${page.title}`}
													items={[
														{
															label: 'Verwijderen',
															icon: 'trash',
															isDanger: true,
															onClick: () => setPageToDelete(page),
														},
													]}
												/>
											)}
										</td>
									)}
								</tr>
							);
						})}
					</tbody>
				</table>
			)}

			{loaded && !isWebDeveloper && (
				<Hint
					icon="lock"
					text={`Een pagina toevoegen of verwijderen doet ${loaded.viewer.webDeveloperName}, de web-developer. Wat jij verandert, keurt ${loaded.viewer.webDeveloperName} goed voordat het live gaat.`}
				/>
			)}

			<Modal
				open={isNewOpen}
				onOpenChange={setIsNewOpen}
				title="Nieuwe pagina"
				text="Een titel en een adres. De blokken zet je er daarna in."
				confirmLabel="Maken"
				isConfirmDisabled={!newTitle.trim() || !newAddress || newPathProblem !== undefined}
				onConfirm={handleCreate}
				content={(
					<div className="content-form">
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
								prefix={`${SITE_HOST}/`}
								className="content-form-address"
								value={newAddress}
								onChange={(change) => {
									setIsAddressTouched(true);
									setNewError(undefined);
									// While typing a hyphen or a slash may still end the address; the ends are tidied in newPath.
									setNewAddress(change.target.value.toLowerCase().replace(/[^a-z0-9/-]/g, '-'));
								}}
							/>
						</Field>
					</div>
				)}
			/>

			<Modal
				open={pageToDelete !== undefined}
				onOpenChange={(open) => {
					if (!open) {
						setPageToDelete(undefined);
					}
				}}
				variant="danger"
				title={`${pageToDelete?.title ?? ''} verwijderen?`}
				text={`${SITE_HOST}${pageToDelete?.path ?? ''} gaat offline. Links ernaar gaan naar Home.${isLinkedPageToDelete ? ' Een menubalk of footer linkt ernaar: haal die link daar weg.' : ''}`}
				confirmLabel="Verwijderen"
				onConfirm={handleDelete}
			/>
		</>
	);
};

export default SitePagesPage;
