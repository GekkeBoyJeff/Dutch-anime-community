'use client';

// 'use client' makes this component also run in the browser: it loads the published events there.

import { useEffect, useState } from 'react';

import { getSupabase } from '@/lib/supabase';
import InlineError from '@/materials/components/InlineError/InlineError';
import Field from '@/materials/forms/Field/Field';
import Select from '@/materials/forms/Select/Select';
import type { SelectOption } from '@/materials/forms/Select/Select';
import TextInput from '@/materials/forms/TextInput/TextInput';

// The field of the block "Evenement": which published event it shows, chosen by name and date. A concept is not in the
// list, because the site only shows published events.

type EventFieldProps = {
	// The field's label, as the block's editor file names it.
	label: string;
	// The line under the label that helps to fill it in. Defaults to none.
	hint?: string;
	// The slug of the chosen event; empty when none is chosen yet.
	value: string;
	// Whether the choice is locked, for someone who may only read.
	disabled: boolean;
	// Called with the slug of the event that is chosen.
	onChange: (slug: string) => void;
};

// One published event, as the choice shows it.
type EventChoice = {
	slug: string;
	name: string;
	starts_at: string;
};

const DATE_FORMAT = new Intl.DateTimeFormat('nl-NL', {
	day: 'numeric',
	month: 'long',
	year: 'numeric',
});

// "Spelletjesmiddag · 1 december 2026", stored as its slug.
const buildEventOption = (event: EventChoice): SelectOption => ({
	value: event.slug,
	label: `${event.name} · ${DATE_FORMAT.format(new Date(event.starts_at))}`,
});

// The events that are still to come stand first, the soonest on top; then the ones that were, the last one on top. RLS
// lets everyone signed in read the published events.
const EventField = ({
	label,
	hint,
	value,
	disabled,
	onChange,
}: EventFieldProps) => {
	const [events, setEvents] = useState<EventChoice[]>();
	const [hasFailed, setHasFailed] = useState(false);

	useEffect(() => {
		getSupabase()
			.from('events')
			.select('slug, name, starts_at')
			.eq('status', 'published')
			.order('starts_at')
			.then(({ data, error }) => {
				if (error) {
					setHasFailed(true);

					return;
				}

				setEvents(data);
			});
	}, []);

	const now = new Date().toISOString();
	const upcoming = (events ?? []).filter((event) => event.starts_at >= now);
	const past = (events ?? []).filter((event) => event.starts_at < now).toReversed();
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
			{/* The choice comes once the events are there: Select keeps its list of options the same from its first render
			on. Its value is always given, empty for none, so it never switches between keeping its own state and not. */}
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
					options={[
						{
							label: 'Komend',
							options: upcoming.map(buildEventOption),
						},
						{
							label: 'Geweest',
							options: past.map(buildEventOption),
						},
					]}
					onValueChange={(slug) => {
						if (slug) {
							onChange(slug);
						}
					}}
				/>
			)}
			{hasFailed && <InlineError text="De evenementen zijn niet geladen. Probeer het later opnieuw." />}
		</Field>
	);
};

export default EventField;
