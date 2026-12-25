import { useQuery } from '@tanstack/react-query';

import { formatDate } from '@/lib/formatDates';
import InlineError from '@/materials/components/InlineError/InlineError';
import Field from '@/materials/forms/Field/Field';
import Select from '@/materials/forms/Select/Select';
import type { SelectOption } from '@/materials/forms/Select/Select';
import TextInput from '@/materials/forms/TextInput/TextInput';
import { eventChoicesQuery } from '@/modules/events/data/eventChoices';

export type BlockEventFieldProps = {
	// The field's label, as the block's editor file names it.
	label: string;
	// The line under the label that helps to fill it in.
	hint?: string;
	// The slug of the chosen event; empty when none is chosen yet.
	value: string;
	// Whether the choice is locked, for someone who may only read.
	disabled: boolean;
	// Called with the slug of the event that is chosen.
	onValueChange: (slug: string) => void;
};

// One published event, as the choice shows it.
type EventChoice = {
	slug: string;
	name: string;
	starts_at: string;
};

// "Spelletjesmiddag · 1 december 2026", stored as its slug.
const buildEventOption = (event: EventChoice): SelectOption => ({
	value: event.slug,
	label: `${event.name} · ${formatDate(event.starts_at, 'dayWithYear')}`,
});

/**
 * BlockEventField is the field of the block "Evenement in detail": which published event it shows, chosen by name and
 * date. A draft is not in the list, because the site only shows published events.
 *
 * The events that are still to come stand first, the soonest on top; then the ones that were, the last one on top. The
 * choices of "Inhoud" hold a draft too for the event team (RLS), which the field leaves out.
 */
const BlockEventField = ({
	label,
	hint,
	value,
	disabled,
	onValueChange,
}: BlockEventFieldProps) => {
	const choices = useQuery({
		...eventChoicesQuery(),
		select: (all) => all.filter((event) => event.status === 'published'),
	});
	const events = choices.data;
	const hasFailed = choices.isError;
	const now = new Date().toISOString();
	// The choices come newest first.
	const upcoming = (events ?? []).filter((event) => event.starts_at >= now).toReversed();
	const past = (events ?? []).filter((event) => event.starts_at < now);
	const isUnknown = value !== '' && events !== undefined && !events.some((event) => event.slug === value);
	// The block shows nothing without an event, and "Ter goedkeuring" stops on it: the field says so at once.
	let error: string | undefined;

	if (!value) {
		error = 'Kies een evenement.';
	} else if (isUnknown) {
		error = 'Dit evenement is niet (meer) gepubliceerd. Kies een ander.';
	}

	return (
		<Field
			label={label}
			description={hint}
			error={error}
			isInvalid={error !== undefined}
		>
			{!events && (
				<TextInput
					size="compact"
					aria-label={label}
					value={hasFailed ? '' : 'Evenementen laden…'}
					readOnly
					disabled
				/>
			)}
			{events && (
				<Select
					size="compact"
					ariaLabel={label}
					placeholder="Kies een evenement"
					value={value}
					disabled={disabled}
					items={[
						{
							label: 'Komend',
							items: upcoming.map(buildEventOption),
						},
						{
							label: 'Geweest',
							items: past.map(buildEventOption),
						},
					]}
					onValueChange={(slug) => {
						if (slug) {
							onValueChange(slug);
						}
					}}
				/>
			)}
			{hasFailed && (
				<InlineError
					text="De evenementen zijn niet geladen."
					onRetry={() => choices.refetch()}
				/>
			)}
		</Field>
	);
};

export default BlockEventField;
