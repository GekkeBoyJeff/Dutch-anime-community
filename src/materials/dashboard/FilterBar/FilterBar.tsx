// FilterBar is the row above a dashboard list or overview that chooses what it shows: a choice (such as the mailbox),
// the filters with their counts, a search and one button at its end. On a phone the search comes first and the button
// last, each at full width; from a tablet up the filters stand on the left and the search and the button on the right.

import type { ButtonProps } from '@/materials/basics/Button/Button';
import Button from '@/materials/basics/Button/Button';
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

export type FilterBarProps<Value extends string> = {
	// A choice before the filters, such as the mailbox on "Berichten › Mail". Defaults to none.
	choice?: SelectProps;
	// The filters that choose which rows show, each with its count. Defaults to none.
	filters?: SegmentedControlProps<Value>;
	// The search over the list. Defaults to none.
	search?: FilterBarSearch;
	// One button at the end of the bar, such as "Staff toevoegen". Defaults to none.
	action?: ButtonProps;
};

const FilterBar = <Value extends string>({
	choice,
	filters,
	search,
	action,
}: FilterBarProps<Value>) => (
	<div className="filter-bar">
		{choice && (
			<Select
				{...choice}
				size="small"
			/>
		)}
		{filters && <SegmentedControl {...filters} />}
		{search && (
			<TextInput
				type="search"
				size="small"
				icon="search"
				placeholder={search.placeholder}
				aria-label={search.ariaLabel}
				value={search.value}
				onChange={(change) => search.onValueChange(change.target.value)}
			/>
		)}
		{action && (
			<Button
				{...action}
				size="small"
			/>
		)}
	</div>
);

export default FilterBar;
