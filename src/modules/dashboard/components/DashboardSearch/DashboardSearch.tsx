'use client';

// DashboardSearch is the search of the dashboard, opened with ⌘K or from the menu: a field, the scopes, the results
// grouped by kind, a preview of the chosen one and the keys at the foot. It only finds what your rank may open, and
// says so.

import { Command } from 'cmdk';
import { useRouter } from 'next/navigation';
import { useCallback, useState } from 'react';
import type { KeyboardEvent } from 'react';

import { useHotkey } from '@/hooks/useHotkey';
import { useOverlay } from '@/hooks/useOverlay';
import Avatar from '@/materials/basics/Avatar/Avatar';
import Button from '@/materials/basics/Button/Button';
import type { ButtonProps } from '@/materials/basics/Button/Button';
import Icon from '@/materials/basics/Icon/Icon';
import type { IconName } from '@/materials/basics/Icon/Icon';
import IconMark from '@/materials/basics/IconMark/IconMark';
import Interactive from '@/materials/basics/Interactive/Interactive';
import LetterMark from '@/materials/basics/LetterMark/LetterMark';
import type { LetterMarkProps } from '@/materials/basics/LetterMark/LetterMark';
import Pill from '@/materials/basics/Pill/Pill';
import Shortcut from '@/materials/basics/Shortcut/Shortcut';
import Spinner from '@/materials/basics/Spinner/Spinner';
import Tag from '@/materials/basics/Tag/Tag';
import type { TagProps } from '@/materials/basics/Tag/Tag';
import EmptyState from '@/materials/components/EmptyState/EmptyState';

// What a result is: a member, an event, a convention, someone at a con, a document of a con, a page of the dashboard,
// or something to do ("Warn geven aan …").
export type SearchKind = 'member' | 'event' | 'convention' | 'contact' | 'document' | 'page' | 'action';

// A fact in the preview of a result ("Laatst gezien · Vandaag").
export type SearchFact = {
	// What the fact is about ("Laatst gezien").
	label: string;
	// The fact ("Vandaag").
	value: string;
};

// What the preview beside the results shows for the chosen result, on a tablet and a desktop.
export type SearchPreview = {
	// The line under the name in the preview ("@namesurname · Lid").
	subtitle?: string;
	// A few facts. Defaults to none.
	facts?: SearchFact[];
	// The buttons at the foot of the preview ("Dossier", "Warn geven"). Defaults to none.
	actions?: ButtonProps[];
};

// One result.
export type SearchResult = {
	// A unique id.
	id: string;
	// What it is (see SearchKind). It decides the group and the scope it is under.
	kind: SearchKind;
	// The name ("Name Surname", "Kerst-watchparty", "Warn geven aan Name Surname"). Someone at a con shows its letters.
	title: string;
	// One line under the name ("@namesurname · lid sinds maart 2023").
	detail?: string;
	// Where choosing it goes: the result is a link to it.
	url: string;
	// For a member: their photo. Without it Amelia shows.
	avatarUrl?: string;
	// For a convention: its logo, or its short name ('DCC') in a square of its colour, in place of an icon. The search
	// sets its size.
	letterMark?: LetterMarkProps;
	// For anything but a member, someone at a con or a convention: the icon, shown in a small coloured square. Defaults
	// to a page icon ('file').
	icon?: IconName;
	// A status at the end of the row, such as a warn or "Gekoppeld".
	tag?: TagProps;
	// The key that does it, for something to do ("W").
	shortcut?: string;
	// What the preview shows when this result is chosen. Without it there is no preview.
	preview?: SearchPreview;
};

export type DashboardSearchProps = {
	// Whether the search is open.
	open: boolean;
	// What is typed in the field, the query.
	value: string;
	// The kinds the member can find: a scope that holds none of them is left out.
	kinds: SearchKind[];
	// What was found for the query, only what the member's rank may open. Defaults to none.
	items?: SearchResult[];
	// Whether what was typed is still being looked up: "Zoeken…" with a spinner stands above the results, and "Niets
	// gevonden" waits until it is done. Defaults to false.
	isSearching?: boolean;
	// Called with the query on every keystroke, to find new results.
	onValueChange: (value: string) => void;
	// Called when it wants to open or close: ⌘K, Escape, the esc key in the field, or a click beside it.
	onOpenChange: (open: boolean) => void;
};

type SearchResultMarkProps = {
	// The result the mark stands for.
	result: SearchResult;
	// How wide the mark is drawn, in pixels: 32 in the list, 48 in the preview.
	size: 32 | 48;
};

type SearchPreviewPanelProps = {
	// The chosen result. Without a preview it has no panel.
	result: SearchResult;
};

// The group of one kind in the results, with its heading.
type SearchGroup = {
	kind: SearchKind;
	heading: string;
};

// One scope above the results: its name, and the kinds it shows.
type SearchScope = {
	label: string;
	kinds: SearchKind[];
};

// The groups of the results, in the order they stand.
const GROUPS: SearchGroup[] = [
	{
		kind: 'member',
		heading: 'Leden',
	},
	{
		kind: 'convention',
		heading: 'Cons',
	},
	{
		kind: 'event',
		heading: 'Evenementen',
	},
	{
		kind: 'contact',
		heading: 'Contacten',
	},
	{
		kind: 'document',
		heading: 'Documenten',
	},
	{
		kind: 'page',
		heading: 'Pagina’s',
	},
	{
		kind: 'action',
		heading: 'Doen',
	},
];

// Everything: the scope the search opens with.
const ALL_SCOPE: SearchScope = {
	label: 'Alles',
	kinds: GROUPS.map((group) => group.kind),
};

// The scopes above the results, in order: everything, or the kinds of one part of the dashboard.
const SCOPES: SearchScope[] = [
	ALL_SCOPE,
	{
		label: 'Leden',
		kinds: ['member'],
	},
	{
		label: 'Evenementen',
		kinds: ['event'],
	},
	{
		label: 'Cons',
		kinds: ['convention', 'contact', 'document'],
	},
	{
		label: 'Pagina’s',
		kinds: ['page'],
	},
	{
		label: 'Doen',
		kinds: ['action'],
	},
];

// The mark before a result: a member's photo, the letters of someone at a con, a convention's logo or short name, or for
// anything else its icon in a small square in the colour of its kind.
const SearchResultMark = ({
	result,
	size,
}: SearchResultMarkProps) => {
	if (result.kind === 'member') {
		return (
			<Avatar
				src={result.avatarUrl}
				size={size}
			/>
		);
	}

	if (result.kind === 'contact') {
		return (
			<Avatar
				name={result.title}
				size={size}
			/>
		);
	}

	if (result.letterMark) {
		return (
			<LetterMark
				{...result.letterMark}
				size={size}
			/>
		);
	}

	return (
		<IconMark
			icon={result.icon ?? 'file'}
			size="s"
			tone={result.kind === 'event' ? 'purple' : 'muted'}
			shape="square"
		/>
	);
};

// The preview of the chosen result beside the list, on a tablet and a desktop: its mark, name and line, its status,
// its facts and its buttons.
const SearchPreviewPanel = ({ result }: SearchPreviewPanelProps) => {
	const { preview } = result;

	if (!preview) {
		return null;
	}

	const facts = preview.facts ?? [];
	const actions = preview.actions ?? [];

	return (
		<aside className="dashboard-search-preview">
			<div className="dashboard-search-preview-head">
				<SearchResultMark
					result={result}
					size={48}
				/>
				<div>
					<p className="dashboard-search-preview-title">{result.title}</p>
					{preview.subtitle && (
						<p className="dashboard-search-detail">{preview.subtitle}</p>
					)}
				</div>
			</div>
			{result.tag && (
				<Tag
					{...result.tag}
					isPill
				/>
			)}
			{facts.length > 0 && (
				<dl className="dashboard-search-facts">
					{facts.map((fact) => (
						<div
							key={fact.label}
							className="dashboard-search-fact"
						>
							<dt className="dashboard-search-fact-label">{fact.label}</dt>
							<dd className="dashboard-search-fact-value">{fact.value}</dd>
						</div>
					))}
				</dl>
			)}
			{actions.length > 0 && (
				<div className="dashboard-search-preview-actions">
					{actions.map((action) => (
						<Button
							key={action.value}
							{...action}
						/>
					))}
				</div>
			)}
		</aside>
	);
};

// On a phone it fills the screen, so it also works at the door of a con. The list and its arrow keys come from the cmdk
// library.
const DashboardSearch = ({
	open,
	value,
	kinds,
	items = [],
	isSearching = false,
	onValueChange,
	onOpenChange,
}: DashboardSearchProps) => {
	const router = useRouter();
	const [scope, setScope] = useState(ALL_SCOPE);
	const [chosenId, setChosenId] = useState('');

	const handleClose = useCallback(() => onOpenChange(false), [onOpenChange]);
	const handleToggle = useCallback(() => onOpenChange(!open), [onOpenChange, open]);

	useHotkey('mod+k', handleToggle);
	useOverlay(open, handleClose);

	if (!open) {
		return null;
	}

	const scopes = SCOPES.filter((item) => item.kinds.some((kind) => kinds.includes(kind)));
	const visibleResults = items.filter((result) => scope.kinds.includes(result.kind));
	const allGroups = GROUPS.map((group) => ({
		heading: group.heading,
		results: visibleResults.filter((result) => result.kind === group.kind),
	}));
	const groups = allGroups.filter((group) => group.results.length > 0);
	const chosen = visibleResults.find((result) => result.id === chosenId) ?? visibleResults[0];

	// Enter clicks nothing, because cmdk keeps the focus in the field: so Enter opens the chosen result here.
	const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
		if (event.key !== 'Enter' || event.nativeEvent.isComposing || !chosen) {
			return;
		}

		router.push(chosen.url);
	};

	return (
		// A click beside the panel closes the search; the panel stops its own clicks from reaching this backdrop.
		<div
			className="dashboard-search"
			onClick={handleClose}
		>
			<Command
				label="Zoeken"
				// The page finds the results (only what your rank may open), so cmdk must not filter them again.
				shouldFilter={false}
				loop
				value={chosen?.id ?? ''}
				onValueChange={setChosenId}
				className="dashboard-search-panel"
				data-colorset="white"
				onClick={(event) => event.stopPropagation()}
				onKeyDown={handleKeyDown}
			>
				<div className="dashboard-search-field">
					<Icon name="search" />
					<Command.Input
						className="dashboard-search-input"
						placeholder="Zoeken"
						value={value}
						onValueChange={onValueChange}
						autoFocus
					/>
					<Interactive
						ariaLabel="Sluiten"
						onClick={handleClose}
					>
						<Shortcut value="esc" />
					</Interactive>
				</div>

				<div className="dashboard-search-scopes">
					{scopes.map((item) => (
						<Pill
							key={item.label}
							value={item.label}
							isActive={item === scope}
							onClick={() => setScope(item)}
						/>
					))}
				</div>

				<div className="dashboard-search-body">
					<Command.List className="dashboard-search-list">
						{isSearching && (
							<div className="dashboard-search-loading">
								<Spinner ariaLabel="Zoeken" />
								<span
									className="body is-small"
									// The spinner already tells a screen reader that it is searching; the word is for the eye.
									aria-hidden="true"
								>
									Zoeken…
								</span>
							</div>
						)}

						{!isSearching && (
							<Command.Empty>
								<EmptyState
									icon="search"
									text={`Niets gevonden voor “${value}”.`}
								/>
							</Command.Empty>
						)}

						{groups.map((group) => (
							<Command.Group
								key={group.heading}
								heading={group.heading}
								className="dashboard-search-group"
							>
								{group.results.map((result) => (
									<Command.Item
										key={result.id}
										value={result.id}
										className="dashboard-search-item"
										onSelect={handleClose}
										asChild
									>
										<Interactive url={result.url}>
											<SearchResultMark
												result={result}
												size={32}
											/>
											<span className="dashboard-search-text">
												<span className="dashboard-search-title">{result.title}</span>
												{result.detail && (
													<span className="dashboard-search-detail">{result.detail}</span>
												)}
											</span>
											{result.tag && (
												<Tag
													{...result.tag}
													isPill
												/>
											)}
											{result.shortcut && (
												<Shortcut value={result.shortcut} />
											)}
										</Interactive>
									</Command.Item>
								))}
							</Command.Group>
						))}
					</Command.List>

					{chosen && (
						<SearchPreviewPanel result={chosen} />
					)}
				</div>

				<footer className="dashboard-search-footer">
					<span className="dashboard-search-key">
						<Shortcut value="↑" />
						<Shortcut value="↓" />
						kiezen
					</span>
					<span className="dashboard-search-key">
						<Shortcut value="↵" />
						openen
					</span>
					<span className="dashboard-search-key">
						<Shortcut value="esc" />
						sluiten
					</span>
					<span className="dashboard-search-note">Alleen wat jouw rang mag openen</span>
				</footer>
			</Command>
		</div>
	);
};

export default DashboardSearch;
