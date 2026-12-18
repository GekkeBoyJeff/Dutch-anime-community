'use client';

// ConsPage is "Cons", at /dashboard/cons/: every convention DAC goes to, with what DAC does there, its place, its next
// edition, how many editions it had and who at DAC keeps the contact, with a search and, from a tablet up, a filter on
// what DAC does; on a phone each is a card with its mark, what DAC does there and its next edition. A row opens the
// convention; "Nieuwe conventie" makes one and opens it.

import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

import { conventionsQuery, useCreateConvention } from '@/data/cons/conventions';
import type { ListedConvention } from '@/data/cons/conventions';
import { PHONE_QUERY } from '@/design-system/breakpoints.mjs';
import { useDashboard } from '@/hooks/useDashboard';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { buildConventionUrl } from '@/lib/cons/buildConsUrls';
import { CONVENTION_ACTIVITIES, CONVENTION_ACTIVITY_KEYS, formatConventionActivities } from '@/lib/cons/conventionActivities';
import type { ConventionActivity } from '@/lib/cons/conventionActivities';
import { hasEditAccess } from '@/lib/dashboardModules';
import { matchesSearch } from '@/lib/matchesSearch';
import { getFirstName } from '@/lib/members/getFirstName';
import EmptyState from '@/materials/components/EmptyState/EmptyState';
import ConventionDialog from '@/materials/dashboard/cons/ConventionDialog/ConventionDialog';
import type { ConventionDraft } from '@/materials/dashboard/cons/ConventionDialog/ConventionDialog';
import DashboardPage from '@/materials/dashboard/DashboardPage/DashboardPage';
import DataTable from '@/materials/dashboard/DataTable/DataTable';
import type { DataTableItem } from '@/materials/dashboard/DataTable/DataTable';
import FilterBar from '@/materials/dashboard/FilterBar/FilterBar';

// "Alle", or one thing DAC does at a con; a convention with a stand and events counts under both.
type ConventionFilter = 'all' | ConventionActivity;

// What the list says of a convention with no edition still to come, and of one without any edition.
const NOT_PLANNED = 'Nog niet gepland';
const NO_EDITION = 'Nog geen editie';

// The next edition as the list writes it: "Zomer 2027 · 12 – 13 juni".
const formatNextEdition = (convention: ListedConvention): string | undefined => {
	const { nextEdition } = convention;

	return nextEdition && `${nextEdition.name} · ${nextEdition.days}`;
};

// How many editions there were: "9 edities", "1 editie".
const formatEditionCount = (convention: ListedConvention): string | undefined => {
	if (convention.editionCount === 0) {
		return undefined;
	}

	return convention.editionCount === 1 ? '1 editie' : `${convention.editionCount} edities`;
};

// Since when, under the count: "sinds 2023", or for one edition "in 2026".
const formatFirstYear = (convention: ListedConvention): string => (
	convention.editionCount === 1 ? `in ${convention.firstYear}` : `sinds ${convention.firstYear}`
);

// One convention as a row: its mark and its name over its place, what DAC does there, its next edition, its editions
// and who keeps the contact. On a phone the lines under the name say what DAC does and where, then the next edition.
const toConventionRow = (convention: ListedConvention): DataTableItem => {
	const nextEdition = formatNextEdition(convention);
	const editionCount = formatEditionCount(convention);

	return {
		id: convention.id,
		cells: [
			{
				kind: 'title',
				value: convention.name,
				url: buildConventionUrl(convention.id),
				sub: convention.place,
				summary: `${formatConventionActivities(convention.activities)} · ${convention.place}`,
				summaryHighlight: nextEdition ?? NOT_PLANNED,
				letterMark: {
					value: convention.shortName,
					tone: convention.colour,
					src: convention.logoUrl,
				},
			},
			{
				kind: 'tags',
				items: convention.activities.map((activity) => ({
					value: CONVENTION_ACTIVITIES[activity].label,
					tone: CONVENTION_ACTIVITIES[activity].tone,
				})),
			},
			nextEdition
				? {
					kind: 'text',
					value: nextEdition,
				}
				: {
					kind: 'text',
					value: NOT_PLANNED,
					tone: 'quiet',
				},
			editionCount
				? {
					kind: 'text',
					value: editionCount,
					sub: formatFirstYear(convention),
				}
				: {
					kind: 'text',
					value: NO_EDITION,
					tone: 'quiet',
				},
			convention.contact && {
				kind: 'person',
				name: getFirstName(convention.contact.name),
				avatar: {
					src: convention.contact.avatarUrl,
				},
			},
		],
	};
};

const ConsPage = () => {
	const router = useRouter();
	const { modules } = useDashboard();
	// On a phone the list has only its search above it, and without a filter it shows every convention.
	const isPhone = useMediaQuery(PHONE_QUERY);
	const conventions = useQuery(conventionsQuery());
	const create = useCreateConvention();
	const [filter, setFilter] = useState<ConventionFilter>('all');
	const [search, setSearch] = useState('');
	const [isNewOpen, setIsNewOpen] = useState(false);
	const canEdit = hasEditAccess(modules, 'cons');

	const handleCreate = (draft: ConventionDraft) => create.mutate(draft, {
		onSuccess: (conventionId) => router.push(buildConventionUrl(conventionId)),
	});

	return (
		<>
			<div className="cons">
				<DashboardPage
					facts={[
						isPhone
							? { text: 'De conventies waar DAC heen gaat' }
							: {
								icon: 'ticket',
								text: 'De conventies waar DAC heen gaat, met hun edities',
							},
					]}
					actions={canEdit
						? [
							{
								value: 'Nieuwe conventie',
								icon: 'plus',
								mobilePlace: 'inline',
								onClick: () => setIsNewOpen(true),
							},
						]
						: undefined}
					query={conventions}
					failedText="De conventies zijn niet geladen."
				>
					{(all) => {
						if (all.length === 0) {
							return (
								<EmptyState
									icon="ticket"
									size="page"
									title="Nog geen conventies"
									text="Maak er een voor elke con waar DAC heen gaat. Bestaande cons onder Evenementen hang je er daarna aan als editie."
								/>
							);
						}

						const filtered = filter === 'all' || isPhone ? all : all.filter((convention) => convention.activities.includes(filter));
						const visibleConventions = filtered.filter((convention) => matchesSearch([convention.name, convention.place], search));

						return (
							<>
								<FilterBar
									filters={isPhone ? undefined : {
										items: [
											{
												value: 'all',
												label: 'Alle',
												count: all.length,
											},
											...CONVENTION_ACTIVITY_KEYS.map((activity) => ({
												value: activity,
												label: CONVENTION_ACTIVITIES[activity].label,
												count: all.filter((convention) => convention.activities.includes(activity)).length,
											})),
										],
										value: filter,
										ariaLabel: 'Wat DAC doet',
										onValueChange: setFilter,
									}}
									search={{
										value: search,
										placeholder: 'Zoek een conventie',
										ariaLabel: 'Zoek een conventie',
										onValueChange: setSearch,
									}}
								/>

								{visibleConventions.length === 0 && (
									<EmptyState
										amelia="peeking"
										text="Geen conventie gevonden."
									/>
								)}

								{visibleConventions.length > 0 && (
									<DataTable
										columns={[
											{
												heading: 'Conventie',
											},
											{
												heading: 'Wat DAC doet',
												isDetail: true,
											},
											{
												heading: 'Volgende editie',
												isDetail: true,
											},
											{
												heading: 'Edities',
												isDetail: true,
											},
											{
												heading: 'Bij DAC',
												isDetail: true,
											},
										]}
										items={visibleConventions.map(toConventionRow)}
										trailingIcon="chevron-right"
										phoneLook="cards"
									/>
								)}
							</>
						);
					}}
				</DashboardPage>
			</div>

			{isNewOpen && (
				<ConventionDialog
					isPending={create.isPending}
					onClose={() => setIsNewOpen(false)}
					onConfirm={handleCreate}
				/>
			)}
		</>
	);
};

export default ConsPage;
