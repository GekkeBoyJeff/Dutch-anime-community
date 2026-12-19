// FilterBar is the row above a dashboard list or overview that chooses what it shows: a choice (such as the mailbox),
// the filters with their counts as a row of pills (or as a track, when the filters ask for it), a second set of filters
// as a track after them, a search, a short line on how the list works and one button at its end. On a phone the search
// comes first and the button last, each at full width, and the pills scroll sideways; from a tablet up the filters
// stand on the left and the search, the line and the button on the right, and a short upright line parts the choice
// from the filters. Without filters the search leads, with the choice beside it. The search is the dashboard's small
// field (46 high), as high as the dashboard's buttons.

import type { ButtonProps } from '@/materials/basics/Button/Button';
import Button from '@/materials/basics/Button/Button';
import Hint from '@/materials/dashboard/Hint/Hint';
import type { SegmentedControlProps } from '@/materials/dashboard/SegmentedControl/SegmentedControl';
import SegmentedControl from '@/materials/dashboard/SegmentedControl/SegmentedControl';
import type { SelectProps } from '@/materials/forms/Select/Select';
import Select from '@/materials/forms/Select/Select';
import TextInput from '@/materials/forms/TextInput/TextInput';

// The search over the list.
export type FilterBarSearch = {
	// What was typed.
	value: string;
	// The grey text in the empty field.
	placeholder: string;
	// What the field is for, for a screen reader.
	ariaLabel: string;
	// Called with what was typed.
	onValueChange: (value: string) => void;
};

export type FilterBarProps<Value extends string, SecondValue extends string = string> = {
	// A choice before the filters, such as the edition above a convention's documents. Defaults to none.
	choice?: SelectProps;
	// The filters that choose which rows show, each with its count if it has one; a row of pills unless they pass the
	// variant 'track'.
	// Defaults to none.
	filters?: SegmentedControlProps<Value>;
	// A second set of filters after the first, as a track, for rows that can be split two ways, such as who paid
	// ("Alles · DAC-rekening · Declaraties") after the groups on "Kosten"; a row shows when it fits both. Defaults to
	// none.
	secondFilters?: SegmentedControlProps<SecondValue>;
	// The search over the list. Defaults to none.
	search?: FilterBarSearch;
	// A short line on how the list works, before the button ("Klik een kop om te sorteren"). Defaults to none.
	hint?: string;
	// One button at the end of the bar, such as "Staff toevoegen". Defaults to none.
	action?: ButtonProps;
};

const FilterBar = <Value extends string, SecondValue extends string = string>({
	choice,
	filters,
	secondFilters,
	search,
	hint,
	action,
}: FilterBarProps<Value, SecondValue>) => (
	<div className="filter-bar">
		{choice && (
			<Select
				{...choice}
			/>
		)}
		{choice && filters && (
			<span
				className="filter-bar-divider"
				aria-hidden="true"
			/>
		)}
		{filters && (
			<SegmentedControl
				variant="pills"
				{...filters}
			/>
		)}
		{secondFilters && (
			<SegmentedControl
				{...secondFilters}
			/>
		)}
		{search && (
			<TextInput
				type="search"
				icon="search"
				size="small"
				placeholder={search.placeholder}
				aria-label={search.ariaLabel}
				value={search.value}
				onChange={(change) => search.onValueChange(change.target.value)}
			/>
		)}
		{hint && <Hint text={hint} />}
		{action && (
			<Button
				{...action}
			/>
		)}
	</div>
);

export default FilterBar;
