// ConventionPicker is the choice of which convention a con is an edition of, in the event form: a search, "Nieuwe
// conventie" on top for whoever may change Cons, the conventions with their logo, editions and place, and a one-off con
// without a convention. It loads the conventions itself and makes a new one, which is then chosen; the form saves the choice
// with the con.

import { useQuery } from '@tanstack/react-query';
import { useId, useState } from 'react';

import { conventionsQuery, useCreateConvention } from '@/data/cons/conventions';
import type { ListedConvention } from '@/data/cons/conventions';
import { useDashboard } from '@/hooks/useDashboard';
import { hasEditAccess } from '@/lib/dashboardModules';
import { matchesSearch } from '@/lib/matchesSearch';
import ListItem from '@/materials/components/ListItem/ListItem';
import ConventionDialog from '@/materials/dashboard/cons/ConventionDialog/ConventionDialog';
import type { ConventionDraft } from '@/materials/dashboard/cons/ConventionDialog/ConventionDialog';
import Hint from '@/materials/dashboard/Hint/Hint';
import QueryContent from '@/materials/dashboard/QueryContent/QueryContent';
import RadioGroup from '@/materials/forms/RadioGroup/RadioGroup';
import TextInput from '@/materials/forms/TextInput/TextInput';

export type ConventionPickerProps = {
	// The id of the chosen convention; null for a one-off con.
	value: number | null;
	// Called with the id of the convention chosen, also one just made under "Nieuwe conventie", or null for a one-off
	// con.
	onValueChange: (value: number | null) => void;
};

type ConventionChoicesProps = ConventionPickerProps & {
	// The conventions to choose from, by name.
	items: ListedConvention[];
	// The id of the question above the choices, which names them.
	questionId: string;
	// Opens "Nieuwe conventie". Defaults to none: whoever may not change Cons cannot make one.
	onCreate?: () => void;
};

// The choices hand back strings; this one stands for a con without a convention.
const NO_CONVENTION = 'none';

// The line under a convention's name: "9 edities · Jaarbeurs Utrecht", "Nog geen editie · Ahoy, Rotterdam".
const formatConventionLine = (convention: ListedConvention): string => {
	if (convention.editionCount === 0) {
		return `Nog geen editie · ${convention.place}`;
	}

	const editions = convention.editionCount === 1 ? '1 editie' : `${convention.editionCount} edities`;

	return `${editions} · ${convention.place}`;
};

// The search, "Nieuwe conventie", the conventions that match it and the one-off con, once the conventions have loaded.
const ConventionChoices = ({
	items,
	questionId,
	value,
	onValueChange,
	onCreate,
}: ConventionChoicesProps) => {
	const [search, setSearch] = useState('');
	const matching = items.filter((convention) => matchesSearch([convention.name, convention.place], search));
	const choices = [
		...matching.map((convention) => ({
			value: String(convention.id),
			label: convention.name,
			description: formatConventionLine(convention),
			letterMark: {
				value: convention.shortName,
				tone: convention.colour,
				src: convention.logoUrl,
			},
		})),
		{
			value: NO_CONVENTION,
			label: 'Eenmalig, zonder conventie',
			description: 'Komt niet onder Cons; je vult de stand en de kaartverkoop zelf in',
		},
	];

	return (
		<>
			{items.length > 0 && (
				<TextInput
					type="search"
					icon="search"
					placeholder="Zoek een conventie"
					aria-label="Zoek een conventie"
					value={search}
					onChange={(change) => setSearch(change.target.value)}
				/>
			)}
			{onCreate && (
				<ul>
					<ListItem
						title="Nieuwe conventie"
						sub="Een con waar DAC nog niet heen ging"
						mark={{ icon: 'plus' }}
						onClick={onCreate}
					/>
				</ul>
			)}
			{matching.length === 0 && items.length > 0 && (
				<Hint text="Geen conventie gevonden met die naam of plek." />
			)}
			<RadioGroup
				variant="card"
				dotPosition="end"
				aria-labelledby={questionId}
				items={choices}
				value={value === null ? NO_CONVENTION : String(value)}
				onValueChange={(choice) => onValueChange(choice === NO_CONVENTION ? null : Number(choice))}
			/>
		</>
	);
};

const ConventionPicker = ({
	value,
	onValueChange,
}: ConventionPickerProps) => {
	const { modules } = useDashboard();
	const conventions = useQuery(conventionsQuery());
	const create = useCreateConvention();
	const [isNewOpen, setIsNewOpen] = useState(false);
	const questionId = useId();
	const canCreate = hasEditAccess(modules, 'cons');

	const handleCreate = (convention: ConventionDraft) => create.mutate(convention, {
		onSuccess: (conventionId) => {
			setIsNewOpen(false);
			onValueChange(conventionId);
		},
	});

	return (
		<div className="convention-picker">
			<p
				id={questionId}
				className="body is-small convention-picker-question"
			>
				Van welke con is dit een editie?
			</p>
			<QueryContent
				query={conventions}
				failedText="De conventies zijn niet geladen."
			>
				{(items) => (
					<ConventionChoices
						items={items}
						questionId={questionId}
						value={value}
						onValueChange={onValueChange}
						onCreate={canCreate ? () => setIsNewOpen(true) : undefined}
					/>
				)}
			</QueryContent>
			{isNewOpen && (
				<ConventionDialog
					isPending={create.isPending}
					onClose={() => setIsNewOpen(false)}
					onConfirm={handleCreate}
				/>
			)}
		</div>
	);
};

export default ConventionPicker;
