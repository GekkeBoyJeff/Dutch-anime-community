'use client';

// FilterMenu is the "Filter" button above a dashboard list and the choices it opens: a search over them, the choices in
// sections, each with how many rows it matches, and "Filter wissen"; under the button each chosen one stands as a chip
// that takes it off again. The button counts the chosen ones. On a phone the page opens it with a button of its own
// beside its title, and the choices open as a sheet from the bottom, without the search, whose button says how many
// rows they leave.

import { useState } from 'react';

import { PHONE_QUERY } from '@/design-system/breakpoints.mjs';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { classNames } from '@/lib/classNames';
import Button from '@/materials/basics/Button/Button';
import Icon from '@/materials/basics/Icon/Icon';
import Interactive from '@/materials/basics/Interactive/Interactive';
import Tag from '@/materials/basics/Tag/Tag';
import Title from '@/materials/basics/Title/Title';
import Popover from '@/materials/components/Popover/Popover';
import type { HeaderAction } from '@/materials/dashboard/DashboardHeader/DashboardHeader';
import CheckboxGroup from '@/materials/forms/CheckboxGroup/CheckboxGroup';
import type { CheckboxOption } from '@/materials/forms/CheckboxGroup/CheckboxGroup';
import TextInput from '@/materials/forms/TextInput/TextInput';

// One choice: a checkbox with how many rows it matches as its detail, and the text of its chip.
export type FilterMenuChoice = CheckboxOption & {
	// The text of its chip under the button, when that is shorter than its label ("info@" for a whole mail address).
	// Defaults to the label.
	chip?: string;
};

// One section of choices, such as the mailboxes.
export type FilterMenuSection = {
	// The heading over the section ("Mailbox").
	heading: string;
	// Its choices. Their values are unique across all sections.
	items: FilterMenuChoice[];
};

export type FilterMenuProps = {
	// Whether the choices are open. The page keeps track of it, because on a phone its own button opens them.
	open: boolean;
	// Called with whether the choices open or close.
	onOpenChange: (open: boolean) => void;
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

// The page's own button that opens the choices on a phone, where the Filter button above the list is hidden: a round
// "Filter" beside the page's title in its header. A page passes it with its FilterMenu, and leaves it out without one.
export const buildFilterMenuHeaderAction = (onOpen: () => void): HeaderAction => ({
	ariaLabel: 'Filter',
	icon: 'list-filter',
	variant: 'outline',
	mobilePlace: 'title',
	onClick: onOpen,
});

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
	open,
	onOpenChange,
	sections,
	value,
	onValueChange,
	searchPlaceholder,
	resultCount,
}: FilterMenuProps) => {
	const [query, setQuery] = useState('');
	const isPhone = useMediaQuery(PHONE_QUERY);
	const allItems = sections.flatMap((section) => section.items);
	const chosenItems = allItems.filter((item) => value.includes(item.value));
	const isChosen = chosenItems.length > 0;

	// Each section's group sees only its own choices; what it ticks replaces those, and the choices of the other sections
	// stay.
	const handleSectionChange = (section: FilterMenuSection, sectionValue: string[]) => {
		const otherValues = value.filter((chosen) => !section.items.some((item) => item.value === chosen));

		onValueChange([...otherValues, ...sectionValue]);
	};

	return (
		<div className="filter-menu">
			<Popover
				open={open}
				onOpenChange={onOpenChange}
				trigger={(
					<Interactive
						className={classNames('filter-menu-button', isChosen && 'is-active')}
						ariaLabel={isChosen ? `Filter, ${chosenItems.length} gekozen` : 'Filter'}
					>
						<Icon name="list-filter" />
						Filter
						{isChosen && (
							<Tag
								value={String(chosenItems.length)}
								tone="count"
							/>
						)}
					</Interactive>
				)}
				title="Filter"
				variant="list"
				confirmLabel={isPhone ? `Laat ${resultCount} zien` : undefined}
				cancelLabel=""
				onConfirm={() => onOpenChange(false)}
				className="filter-menu-panel"
			>
				{!isPhone && (
					<TextInput
						type="search"
						icon="search"
						size="small"
						placeholder={searchPlaceholder}
						aria-label={searchPlaceholder}
						value={query}
						onChange={(change) => setQuery(change.target.value)}
					/>
				)}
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
							variant="row"
							size="small"
						/>
					</div>
				))}
				{(isChosen || isPhone) && (
					<div className="filter-menu-foot">
						<Button
							variant="text-underline"
							value="Filter wissen"
							onClick={() => onValueChange([])}
						/>
					</div>
				)}
			</Popover>
			{isChosen && (
				<div className="filter-menu-chosen">
					{chosenItems.map((item) => (
						<Interactive
							key={item.value}
							className="filter-menu-chip"
							ariaLabel={`${getChoiceText(item)} niet meer filteren`}
							onClick={() => onValueChange(value.filter((chosen) => chosen !== item.value))}
						>
							{item.chip ?? getChoiceText(item)}
							<span className="filter-menu-chip-remove">
								<Icon name="close" />
							</span>
						</Interactive>
					))}
					<Button
						variant="text-underline"
						value="Wissen"
						onClick={() => onValueChange([])}
					/>
				</div>
			)}
		</div>
	);
};

export default FilterMenu;
