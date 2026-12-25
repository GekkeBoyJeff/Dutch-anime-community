import Button from '@/materials/basics/Button/Button';
import Hint from '@/materials/dashboard/Hint/Hint';
import SegmentedControl from '@/materials/forms/SegmentedControl/SegmentedControl';
import Select from '@/materials/forms/Select/Select';
import TextInput from '@/materials/forms/TextInput/TextInput';

/**
 * FilterBar is the row above a dashboard list or overview that chooses what it shows: a choice (such as the mailbox),
 * the filters with their counts as a row of pills (or as a track, when the filters ask for it), a second set of filters
 * as a track after them, a search, a short line on how the list works and one button at its end. On a phone the search
 * comes first and the button last, each at full width, and the pills scroll sideways; from a tablet up the filters
 * stand on the left and the search, the line and the button on the right, and a short upright line parts the choice
 * from the filters. Without filters the search leads, with the choice beside it. The search is the dashboard's small
 * field (46 high), as high as the dashboard's buttons.
 */
const FilterBar = ({
	choice,
	filters,
	secondFilters,
	search,
	hint,
	action,
}) => (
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
				onValueChange={search.onValueChange}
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
