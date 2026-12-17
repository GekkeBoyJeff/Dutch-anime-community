'use client';

// FilterMenu is the "Filter" button above a dashboard list and the choices it opens: a search over them, the choices in
// sections, each with how many rows it matches, and "Filter wissen"; under the button each chosen one stands as a chip
// that takes it off again. On a phone the choices open as a sheet from the bottom, whose button says how many rows they
// leave.

import { useState } from 'react';

import { PHONE_QUERY } from '@/design-system/breakpoints.mjs';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import Button from '@/materials/basics/Button/Button';
import Pill from '@/materials/basics/Pill/Pill';
import Title from '@/materials/basics/Title/Title';
import Popover from '@/materials/components/Popover/Popover';
import CheckboxGroup from '@/materials/forms/CheckboxGroup/CheckboxGroup';
import type { CheckboxOption } from '@/materials/forms/CheckboxGroup/CheckboxGroup';
import TextInput from '@/materials/forms/TextInput/TextInput';

// One section of choices, such as the mailboxes.
export type FilterMenuSection = {
	// The heading over the section ("Mailbox").
	heading: string;
	// Its choices, each with how many rows it matches as its detail. Their values are unique across all sections.
	items: CheckboxOption[];
};

export type FilterMenuProps = {
	// The sections of choices; a section without choices is left out.
	sections: FilterMenuSection[];
	// The values of the chosen choices; an empty list when none is chosen.
	value: string[];
	// Called with the new list of chosen values.
	onValueChange: (value: string[]) => void;
	// The grey text in the search over the choices ("Zoek een mailbox of onderwerp").
	searchPlaceholder: string;
	// How many rows the chosen choices leave, on the button that closes the sheet on a phone ("Laat 6 zien").
	resultCount: number;
};

// The text of a choice: its label, or else its value, as Select shows it.
const getChoiceText = (item: CheckboxOption): string => item.label ?? item.value;

// The sections with only the choices whose text holds what was typed, and without the sections that keep none.
const findMatchingSections = (sections: FilterMenuSection[], query: string): FilterMenuSection[] => {
	const typed = query.trim().toLowerCase();
	const matchingSections = sections.map((section) => ({
		...section,
		items: section.items.filter((item) => getChoiceText(item).toLowerCase().includes(typed)),
	}));

	return matchingSections.filter((section) => section.items.length > 0);
};

const FilterMenu = ({
	sections,
	value,
	onValueChange,
	searchPlaceholder,
	resultCount,
}: FilterMenuProps) => {
	const [isOpen, setIsOpen] = useState(false);
	const [query, setQuery] = useState('');
	const isPhone = useMediaQuery(PHONE_QUERY);
	const allItems = sections.flatMap((section) => section.items);
	const chosenItems = allItems.filter((item) => value.includes(item.value));

	// Each section's group sees only its own choices; what it ticks replaces those, and the choices of the other sections
	// stay.
	const handleSectionChange = (section: FilterMenuSection, sectionValue: string[]) => {
		const otherValues = value.filter((chosen) => !section.items.some((item) => item.value === chosen));

		onValueChange([...otherValues, ...sectionValue]);
	};

	return (
		<div className="filter-menu">
			<Popover
				open={isOpen}
				onOpenChange={setIsOpen}
				trigger={(
					<Pill
						value="Filter"
						icon="filter"
						count={chosenItems.length > 0 ? chosenItems.length : undefined}
						isCountApart
					/>
				)}
				title="Filter"
				confirmLabel={isPhone ? `Laat ${resultCount} zien` : undefined}
				cancelLabel=""
				onConfirm={() => setIsOpen(false)}
				action={chosenItems.length > 0
					? {
						value: 'Filter wissen',
						variant: 'text',
						size: 'small',
						onClick: () => onValueChange([]),
					}
					: undefined}
				className="filter-menu-panel"
			>
				<TextInput
					type="search"
					icon="search"
					size="small"
					placeholder={searchPlaceholder}
					aria-label={searchPlaceholder}
					value={query}
					onChange={(change) => setQuery(change.target.value)}
				/>
				{findMatchingSections(sections, query).map((section) => (
					<div
						key={section.heading}
						className="filter-menu-section"
					>
						<Title
							text={section.heading}
							size="caption"
							element="h3"
						/>
						<CheckboxGroup
							ariaLabel={section.heading}
							items={section.items}
							value={value.filter((chosen) => section.items.some((item) => item.value === chosen))}
							onValueChange={(sectionValue) => handleSectionChange(section, sectionValue)}
						/>
					</div>
				))}
			</Popover>
			{chosenItems.length > 0 && (
				<div className="filter-menu-chosen">
					{chosenItems.map((item) => (
						<Pill
							key={item.value}
							value={getChoiceText(item)}
							icon="close"
							iconPosition="end"
							ariaLabel={`${getChoiceText(item)} niet meer filteren`}
							isActive
							onClick={() => onValueChange(value.filter((chosen) => chosen !== item.value))}
						/>
					))}
					<Button
						value="Wissen"
						variant="text"
						size="small"
						onClick={() => onValueChange([])}
					/>
				</div>
			)}
		</div>
	);
};

export default FilterMenu;
