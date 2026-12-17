'use client';

// SearchField is a search over a page that finds as you type: the field, with a chosen thing that narrows the search as
// a chip in it, and under it what it found in sections, the typed word marked, each to choose; at the foot the line that
// puts every match in the page's list, or what it looked through when it found nothing.

import { Autocomplete } from '@base-ui/react/autocomplete';
import { useState } from 'react';
import type { ReactNode } from 'react';

import Icon from '@/materials/basics/Icon/Icon';
import type { IconName } from '@/materials/basics/Icon/Icon';
import Interactive from '@/materials/basics/Interactive/Interactive';
import EmptyState from '@/materials/components/EmptyState/EmptyState';

// One thing it found.
export type SearchFieldResult = {
	// Unique within the results.
	key: string;
	// The icon before it, the kind of thing it is.
	icon: IconName;
	// What it is ("Jaarbeurs Utrecht", a subject).
	title: string;
	// The line under it ("3 adressen · 6 mails", who wrote and the start of the text). Defaults to none.
	text?: string;
	// A short word or a time at the end ("Organisatie", "11:02"). Defaults to none.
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
	// What it looked through, under "Niets gevonden voor …" when it found nothing.
	emptyText: string;
	// The line at the foot that puts every match in the page's list ("Alle 6 mails met 'jaarbeurs'"). Defaults to none.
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
	// What it finds as you type.
	results: SearchFieldResults;
	// The chosen thing that narrows the search. Defaults to none.
	chip?: SearchFieldChip;
};

// The group the line at the foot is in: the last, without a heading, so the arrow keys reach it as any result.
const ACTION_GROUP = 'action';

// The text with every place the typed word stands in marked, case ignored.
const markTyped = (text: string, typed: string): ReactNode[] => {
	const word = typed.trim().toLowerCase();

	if (!word) {
		return [text];
	}

	const parts: ReactNode[] = [];
	let start = 0;
	let found = text.toLowerCase().indexOf(word);

	while (found !== -1) {
		parts.push(text.slice(start, found));
		parts.push(
			<mark
				key={found}
				className="search-field-mark"
			>
				{text.slice(found, found + word.length)}
			</mark>,
		);
		start = found + word.length;
		found = text.toLowerCase().indexOf(word, start);
	}

	parts.push(text.slice(start));

	return parts;
};

// The list opens once something is typed and closes with a chosen result, Escape or a click beside it. A chosen result
// does what it says and leaves the field as it was, so choosing an organisation does not type its name in the field.
const SearchField = ({
	value,
	placeholder,
	ariaLabel,
	onValueChange,
	results,
	chip,
}: SearchFieldProps) => {
	const [isOpen, setIsOpen] = useState(false);
	const sections = results.sections.filter((section) => section.items.length > 0);
	const actionGroups = results.action && sections.length > 0
		? [{
			value: ACTION_GROUP,
			items: [{
				key: ACTION_GROUP,
				icon: 'arrow-right' as const,
				title: results.action.value,
				onClick: results.action.onClick,
			}],
		}]
		: [];
	const groups = [
		...sections.map((section) => ({
			value: section.heading,
			items: section.items,
		})),
		...actionGroups,
	];

	return (
		<Autocomplete.Root
			items={groups}
			mode="none"
			open={isOpen && value.trim() !== ''}
			onOpenChange={setIsOpen}
			openOnInputClick
			value={value}
			onValueChange={(typed, details) => {
				if (details.reason !== 'item-press') {
					onValueChange(typed);
				}
			}}
			itemToStringValue={(item: SearchFieldResult) => item.title}
		>
			<div className="search-field is-small">
				<Icon name="search" />
				{chip && (
					<span className="body is-small search-field-chip">
						<Icon name={chip.icon} />
						{chip.value}
						<Interactive
							className="search-field-chip-remove"
							ariaLabel={`${chip.value} niet meer zoeken`}
							onClick={chip.onRemove}
						>
							<Icon name="close" />
						</Interactive>
					</span>
				)}
				<Autocomplete.Input
					className="search-field-input"
					placeholder={chip ? undefined : placeholder}
					aria-label={ariaLabel}
				/>
			</div>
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
						<Autocomplete.Empty>
							<EmptyState
								icon="search"
								title={`Niets gevonden voor '${value.trim()}'`}
								text={results.emptyText}
							/>
						</Autocomplete.Empty>
						<Autocomplete.List>
							{(group: (typeof groups)[number]) => (
								<Autocomplete.Group
									key={group.value}
									items={group.items}
									className="search-field-section"
								>
									{group.value !== ACTION_GROUP && <Autocomplete.GroupLabel className="body is-caption search-field-heading">{group.value}</Autocomplete.GroupLabel>}
									<Autocomplete.Collection>
										{(item: SearchFieldResult) => (
											<Autocomplete.Item
												key={item.key}
												value={item}
												className={group.value === ACTION_GROUP ? 'search-field-action' : 'search-field-result'}
												onClick={item.onClick}
											>
												{group.value !== ACTION_GROUP && <Icon name={item.icon} />}
												<span className="search-field-result-text">
													<span className="body is-small search-field-result-title">{markTyped(item.title, value)}</span>
													{item.text && <span className="body is-caption search-field-result-line">{markTyped(item.text, value)}</span>}
												</span>
												{item.detail && <span className="body is-caption search-field-result-detail">{item.detail}</span>}
												{group.value === ACTION_GROUP && <Icon name={item.icon} />}
											</Autocomplete.Item>
										)}
									</Autocomplete.Collection>
								</Autocomplete.Group>
							)}
						</Autocomplete.List>
					</Autocomplete.Popup>
				</Autocomplete.Positioner>
			</Autocomplete.Portal>
		</Autocomplete.Root>
	);
};

export default SearchField;
