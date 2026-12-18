'use client';

// SearchField is a search over a page: the field, with a chosen thing that narrows the search as a chip in it, the key
// "/" that puts the cursor in it and a cross that empties it. With results it finds as you type: under it what it found
// in sections, the typed word marked, each to choose, and at the foot the line that puts every match in the page's
// list. On a phone that search takes the whole screen while it is used, the results under the field.

import { Autocomplete } from '@base-ui/react/autocomplete';
import { useRef, useState } from 'react';

import { PHONE_QUERY } from '@/design-system/breakpoints.mjs';
import { useHotkey } from '@/hooks/useHotkey';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { useOverlay } from '@/hooks/useOverlay';
import { classNames } from '@/lib/classNames';
import Button from '@/materials/basics/Button/Button';
import Icon from '@/materials/basics/Icon/Icon';
import type { IconName } from '@/materials/basics/Icon/Icon';
import IconMark from '@/materials/basics/IconMark/IconMark';
import Interactive from '@/materials/basics/Interactive/Interactive';
import MarkedText from '@/materials/basics/MarkedText/MarkedText';
import Shortcut from '@/materials/basics/Shortcut/Shortcut';
import EmptyState from '@/materials/components/EmptyState/EmptyState';

// One thing it found.
export type SearchFieldResult = {
	// Unique within the results.
	key: string;
	// The icon before it, the kind of thing it is.
	icon: IconName;
	// What it is ("Jaarbeurs Utrecht", a subject).
	title: string;
	// The line under it ("3 adressen · 6 mails", who wrote and the text around the typed word). Defaults to none.
	text?: string;
	// What kind of thing it is, as a small label at the end ("Organisatie"), for a result that narrows the list to all of
	// its own; on a phone an arrow stands there instead. Defaults to none.
	kind?: string;
	// A time at the end ("11:02"). Defaults to none.
	detail?: string;
	// Called when it is chosen, with a click or Enter.
	onClick: () => void;
};

// The things it found of one kind, under their heading ("Mails").
export type SearchFieldSection = {
	heading: string;
	items: SearchFieldResult[];
};

// What the field finds as you type.
export type SearchFieldResults = {
	// The sections; a section without results is left out.
	sections: SearchFieldSection[];
	// What it looked through, under "Niets gevonden voor …" on a phone when it found nothing; on a larger screen the page
	// says so in its list.
	emptyText: string;
	// The line at the foot that puts every match in the page's list ("Alle 6 mails met ‘jaarbeurs’"). Defaults to none.
	action?: {
		value: string;
		onClick: () => void;
	};
};

// A chosen thing that narrows the search, as a chip in the field, and taking it off.
export type SearchFieldChip = {
	value: string;
	icon: IconName;
	onRemove: () => void;
};

export type SearchFieldProps = {
	// What was typed.
	value: string;
	// The grey text in the empty field.
	placeholder: string;
	// What the field is for, for a screen reader.
	ariaLabel: string;
	// Called with what was typed.
	onValueChange: (value: string) => void;
	// What it finds as you type. Defaults to none: the field only filters the page as you type.
	results?: SearchFieldResults;
	// The chosen thing that narrows the search. Defaults to none.
	chip?: SearchFieldChip;
};

// The results of one section as the list holds them, by the section's heading.
type SearchFieldGroup = {
	value: string;
	items: SearchFieldResult[];
};

// The group the line at the foot is in: the last, without a heading, so the arrow keys reach it as any result.
const ACTION_GROUP = 'action';

// Whether a key goes into a field that is being typed in, where "/" is just a character.
const isTypingTarget = (target: EventTarget | null): boolean => (
	target instanceof HTMLElement && (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName))
);

// The results open once something is typed and close with a chosen result, Escape or a click beside it; on a larger
// screen only when there is something to choose. A chosen result does what it says and leaves the field as it was, so
// choosing an organisation does not type its name in the field. On a phone the field and its results are a page of
// their own from the moment the field is tapped until a result is chosen, or "Annuleren" or Escape is pressed; the page
// behind it does not scroll meanwhile (useOverlay).
const SearchField = ({
	value,
	placeholder,
	ariaLabel,
	onValueChange,
	results,
	chip,
}: SearchFieldProps) => {
	const [isOpen, setIsOpen] = useState(false);
	const [isPageOpen, setIsPageOpen] = useState(false);
	const inputRef = useRef<HTMLInputElement>(null);
	const isPhone = useMediaQuery(PHONE_QUERY);
	const isPage = isPhone && isPageOpen && results !== undefined;
	const isEmpty = value === '' && !chip;
	const sections = (results?.sections ?? []).filter((section) => section.items.length > 0);
	const actionGroups: SearchFieldGroup[] = results?.action && sections.length > 0
		? [{
			value: ACTION_GROUP,
			items: [{
				key: ACTION_GROUP,
				icon: 'enter',
				title: results.action.value,
				onClick: results.action.onClick,
			}],
		}]
		: [];
	const groups: SearchFieldGroup[] = [
		...sections.map((section) => ({
			value: section.heading,
			items: section.items,
		})),
		...actionGroups,
	];
	const isTyped = value.trim() !== '';

	useHotkey(['/', 'shift+/'], (event) => {
		if (isTypingTarget(event.target)) {
			return false;
		}

		inputRef.current?.focus();
	});

	const handleClear = () => {
		onValueChange('');
		chip?.onRemove();
		inputRef.current?.focus();
	};

	const handleCancel = () => {
		onValueChange('');
		setIsPageOpen(false);
	};

	useOverlay(isPage, handleCancel);

	const handleChoose = (item: SearchFieldResult) => {
		setIsPageOpen(false);
		item.onClick();
	};

	return (
		<Autocomplete.Root
			items={groups}
			mode="none"
			inline={isPage}
			open={isPage ? isTyped : isOpen && isTyped && sections.length > 0}
			onOpenChange={setIsOpen}
			openOnInputClick
			autoHighlight
			value={value}
			onValueChange={(typed, details) => {
				if (details.reason !== 'item-press') {
					onValueChange(typed);
				}
			}}
			itemToStringValue={(item: SearchFieldResult) => item.title}
		>
			<div className={classNames('search-field', isPage && 'is-page')}>
				<div className="search-field-bar">
					<div className="search-field-box">
						<Icon name="search" />
						{chip && (
							<span className="body is-small search-field-chip">
								<Icon name={chip.icon} />
								<span className="search-field-chip-value">{chip.value}</span>
								<Interactive
									className="search-field-chip-remove"
									ariaLabel={`${chip.value} niet meer zoeken`}
									onClick={chip.onRemove}
								>
									<Icon name="close" />
								</Interactive>
							</span>
						)}
						{results && (
							<Autocomplete.Input
								ref={inputRef}
								className="search-field-input"
								placeholder={chip ? undefined : placeholder}
								aria-label={ariaLabel}
								onFocus={() => setIsPageOpen(true)}
							/>
						)}
						{!results && (
							<input
								ref={inputRef}
								type="search"
								className="search-field-input"
								placeholder={placeholder}
								aria-label={ariaLabel}
								value={value}
								onChange={(change) => onValueChange(change.target.value)}
							/>
						)}
						{isEmpty && <Shortcut value="/" />}
						{!isEmpty && (
							<Interactive
								className="search-field-clear"
								ariaLabel="Zoekterm wissen"
								onClick={handleClear}
							>
								<Icon name="close" />
							</Interactive>
						)}
					</div>
					{isPage && (
						<Button
							variant="text"
							value="Annuleren"
							onClick={handleCancel}
						/>
					)}
				</div>
				{isPage && results && (
					<div className="search-field-results">
						<Autocomplete.Empty>
							<EmptyState
								icon="search"
								title={`Niets gevonden voor ‘${value.trim()}’`}
								text={results.emptyText}
							/>
						</Autocomplete.Empty>
						<SearchFieldList
							query={value}
							onChoose={handleChoose}
						/>
					</div>
				)}
			</div>
			{!isPage && (
				<Autocomplete.Portal>
					<Autocomplete.Positioner
						className="search-field-results"
						side="bottom"
						align="end"
						sideOffset={8}
					>
						<Autocomplete.Popup
							className="search-field-popup"
							data-colorset="white"
						>
							<SearchFieldList
								query={value}
								onChoose={handleChoose}
							/>
						</Autocomplete.Popup>
					</Autocomplete.Positioner>
				</Autocomplete.Portal>
			)}
		</Autocomplete.Root>
	);
};

type SearchFieldListProps = {
	// What was typed, marked in every result.
	query: string;
	// Called with the result that is chosen.
	onChoose: (item: SearchFieldResult) => void;
};

// The sections of results, each under its heading, and the line at the foot: under the field on a larger screen, in the
// page on a phone. Each result has its icon in a small tile.
const SearchFieldList = ({
	query,
	onChoose,
}: SearchFieldListProps) => (
	<Autocomplete.List className="search-field-list">
		{(group: SearchFieldGroup) => (
			<Autocomplete.Group
				key={group.value}
				items={group.items}
				className="search-field-section"
			>
				{group.value !== ACTION_GROUP && <Autocomplete.GroupLabel className="body is-caption search-field-heading">{group.value}</Autocomplete.GroupLabel>}
				<Autocomplete.Collection>
					{(item: SearchFieldResult) => (group.value === ACTION_GROUP
						? (
							<Autocomplete.Item
								key={item.key}
								value={item}
								className="search-field-action"
								onClick={() => onChoose(item)}
							>
								<span className="body is-small search-field-action-value">{item.title}</span>
								<span className="search-field-action-key">
									<Icon name={item.icon} />
								</span>
							</Autocomplete.Item>
						)
						: (
							<Autocomplete.Item
								key={item.key}
								value={item}
								className="search-field-result"
								onClick={() => onChoose(item)}
							>
								<IconMark
									icon={item.icon}
									size="s"
									tone="muted"
									shape="square"
								/>
								<span className="search-field-result-text">
									<span className="body is-small search-field-result-title">
										<MarkedText
											text={item.title}
											query={query}
										/>
									</span>
									{item.text && (
										<span className="body is-caption search-field-result-line">
											<MarkedText
												text={item.text}
												query={query}
											/>
										</span>
									)}
								</span>
								{item.kind && <span className="body is-caption search-field-result-kind">{item.kind}</span>}
								{item.kind && <Icon name="chevron-right" />}
								{item.detail && <span className="body is-caption search-field-result-detail">{item.detail}</span>}
							</Autocomplete.Item>
						))}
				</Autocomplete.Collection>
			</Autocomplete.Group>
		)}
	</Autocomplete.List>
);

export default SearchField;
