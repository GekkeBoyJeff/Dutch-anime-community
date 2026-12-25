'use client';

import { Command } from 'cmdk';
import { useRouter } from 'next/navigation';
import { useCallback, useState } from 'react';

import { useHotkey } from '@/hooks/useHotkey';
import { useOverlay } from '@/hooks/useOverlay';
import Avatar from '@/materials/basics/Avatar/Avatar';
import Button from '@/materials/basics/Button/Button';
import Icon from '@/materials/basics/Icon/Icon';
import IconMark from '@/materials/basics/IconMark/IconMark';
import Interactive from '@/materials/basics/Interactive/Interactive';
import LetterMark from '@/materials/basics/LetterMark/LetterMark';
import Pill from '@/materials/basics/Pill/Pill';
import Shortcut from '@/materials/basics/Shortcut/Shortcut';
import Spinner from '@/materials/basics/Spinner/Spinner';
import Tag from '@/materials/basics/Tag/Tag';
import EmptyState from '@/materials/components/EmptyState/EmptyState';

// The groups of the results, in the order they stand, each the results of one kind under its heading.
const GROUPS = [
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

// Everything: the scope the search opens with, its name above the results and the kinds it shows.
const ALL_SCOPE = {
	label: 'Alles',
	kinds: GROUPS.map((group) => group.kind),
};

// The scopes above the results, in order: everything, or the kinds of one part of the dashboard.
const SCOPES = [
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
	// The result the mark stands for.
	result,
	// How wide the mark is drawn, in pixels: 32 in the list, 48 in the preview.
	size,
}) => {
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
			size={32}
			tone={result.kind === 'event' ? 'purple' : 'muted'}
			shape="square"
		/>
	);
};

// The preview of the chosen result beside the list, on a tablet and a desktop: its mark, name and line, its status,
// its facts and its buttons.
const SearchPreviewPanel = ({
	// The chosen result. Without a preview it has no panel.
	result,
}) => {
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

/**
 * DashboardSearch is the search of the dashboard, opened with ⌘K or from the menu: a field, the scopes, the results
 * grouped by kind, a preview of the chosen one and the keys at the foot. It only finds what your rank may open, and
 * says so.
 *
 * On a phone it fills the screen, so it also works at the door of a con. The list and its arrow keys come from the cmdk
 * library.
 */
const DashboardSearch = ({
	// Whether the search is open.
	open,
	// What is typed in the field, the query.
	value,
	// The kinds the member can find: a scope that holds none of them is left out.
	kinds,
	// What was found for the query, only what the member's rank may open.
	items = [],
	// Whether what was typed is still being looked up: "Zoeken…" with a spinner stands above the results, and "Niets
	// gevonden" waits until it is done. Defaults to false.
	isSearching = false,
	// Called with the query on every keystroke, to find new results.
	onValueChange,
	// Called when it wants to open or close: ⌘K, Escape, the esc key in the field, or a click beside it.
	onOpenChange,
}) => {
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
	const handleKeyDown = (event) => {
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
