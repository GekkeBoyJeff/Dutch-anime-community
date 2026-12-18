// ProgrammePartFields are the fields of one part of an event's programme: what, from when until when, where, for a con
// whether only the staff sees it, and a host found by name. "Onderdeel toevoegen" on an event and the step "Programma"
// of a con both ask for a part, so they ask the same.

import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';

import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { cleanSearch, MIN_SEARCH_LENGTH } from '@/lib/cleanSearch';
import InlineError from '@/materials/components/InlineError/InlineError';
import ListItem from '@/materials/components/ListItem/ListItem';
import Checkbox from '@/materials/forms/Checkbox/Checkbox';
import Field from '@/materials/forms/Field/Field';
import FieldRow from '@/materials/forms/FieldRow/FieldRow';
import Select from '@/materials/forms/Select/Select';
import TextInput from '@/materials/forms/TextInput/TextInput';
import { buildTimeChoices } from '@/modules/events/lib/buildTimeChoices';
import { addMinutes, countMinutesUntil } from '@/modules/events/lib/calculateConDay';
import { hostSearchQuery } from '@/modules/members/data/memberSearches';

// What the fields hold.
export type ProgrammePartValue = {
	// From when ("13:00"), or empty while none is chosen. On a con a time before six is in the night after its day.
	startsAt: string;
	// Until when ("13:30"), or empty when nobody said.
	endsAt: string;
	// What happens ("Meet & greet").
	title: string;
	// Where, or what comes with it ("Zaal 2"), or empty.
	place: string;
	// Whether only the con's staff and the event team see it, such as setting up.
	isStaffOnly: boolean;
	// The member who hosts it. Defaults to none.
	host?: {
		id: number;
		name: string;
	};
};

export type ProgrammePartFieldsProps = {
	// The part as it is filled in now.
	value: ProgrammePartValue;
	// The day of the con it is on ("2027-12-11"), which names the night after it in the list of times. Defaults to none.
	day?: string;
	// Asks whether only the staff sees it, for a con. Defaults to false.
	canBeStaffOnly?: boolean;
	// Called with the part after every change.
	onValueChange: (value: ProgrammePartValue) => void;
};

// How many minutes a new part takes until someone says otherwise.
export const DEFAULT_PART_MINUTES = 60;

// The times go by a quarter of an hour, which is how far a part on a con day usually moves.
const TIME_STEP = 15;

const ProgrammePartFields = ({
	value,
	day,
	canBeStaffOnly = false,
	onValueChange,
}: ProgrammePartFieldsProps) => {
	// What was typed as the host, before one is picked.
	const [hostQuery, setHostQuery] = useState('');
	// The same once typing pauses: the search the hosts are loaded for.
	const hosts = useQuery(hostSearchQuery(useDebouncedValue(hostQuery, 250)));
	const hostResults = hosts.data ?? [];

	const change = (changed: Partial<ProgrammePartValue>) => onValueChange({
		...value,
		...changed,
	});

	// A part that moves keeps how long it takes.
	const handleStartChange = (startsAt: string) => {
		if (!value.startsAt) {
			change({
				startsAt,
				endsAt: addMinutes(startsAt, DEFAULT_PART_MINUTES),
			});
			return;
		}

		change({
			startsAt,
			endsAt: value.endsAt && addMinutes(startsAt, countMinutesUntil(value.startsAt, value.endsAt)),
		});
	};

	return (
		<>
			<Field label="Naam">
				<TextInput
					required
					maxLength={100}
					value={value.title}
					onChange={(input) => change({ title: input.target.value })}
				/>
			</Field>
			<FieldRow>
				<Field label="Van">
					<Select
						items={buildTimeChoices(day, {
							value: value.startsAt,
							step: TIME_STEP,
						})}
						value={value.startsAt || null}
						placeholder="Kies een tijd"
						onValueChange={(startsAt) => handleStartChange(startsAt ?? value.startsAt)}
					/>
				</Field>
				<Field label="Tot">
					<Select
						items={[
							{
								value: '',
								label: 'Geen eindtijd',
							},
							...buildTimeChoices(day, {
								after: value.startsAt,
								value: value.endsAt,
								step: TIME_STEP,
							}),
						]}
						value={value.endsAt}
						disabled={!value.startsAt}
						onValueChange={(endsAt) => change({ endsAt: endsAt ?? '' })}
					/>
				</Field>
			</FieldRow>
			<Field label="Waar of wat erbij">
				<TextInput
					maxLength={100}
					placeholder="Mag leeg"
					value={value.place}
					onChange={(input) => change({ place: input.target.value })}
				/>
			</Field>
			{canBeStaffOnly && (
				<Checkbox
					label="Alleen voor de staff"
					description="Zoals de opbouw: de bezoekers zien het niet"
					checked={value.isStaffOnly}
					onCheckedChange={(isStaffOnly) => change({ isStaffOnly })}
				/>
			)}
			<Field
				label="Host"
				description="Iemand uit de community, of leeg laten."
			>
				<TextInput
					icon="search"
					placeholder="Zoek op naam"
					value={value.host ? value.host.name : hostQuery}
					onChange={(input) => {
						change({ host: undefined });
						setHostQuery(input.target.value);
					}}
				/>
			</Field>
			{!value.host && hosts.isError && (
				<InlineError
					text="De leden zijn niet geladen."
					onRetry={() => hosts.refetch()}
				/>
			)}
			{!value.host && cleanSearch(hostQuery).length >= MIN_SEARCH_LENGTH && hostResults.length > 0 && (
				<ul>
					{hostResults.map((host) => (
						<ListItem
							key={host.memberId}
							avatar={{ name: host.name }}
							title={host.name}
							onClick={() => change({
								host: {
									id: host.memberId,
									name: host.name,
								},
							})}
						/>
					))}
				</ul>
			)}
		</>
	);
};

export default ProgrammePartFields;
