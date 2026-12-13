'use client';

// ConsPage is "Cons", at /dashboard/cons/: every convention DAC goes to, with its kind, its place, its next edition, how
// many editions it had and who at DAC keeps the contact, with a search and, from a tablet up, a filter per kind. A row
// opens the convention; "Nieuwe conventie" makes one and opens it.

import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

import { conventionsQuery, useCreateConvention } from '@/data/cons/conventions';
import type { ListedConvention } from '@/data/cons/conventions';
import { PHONE_QUERY } from '@/design-system/breakpoints.mjs';
import { useDashboard } from '@/hooks/useDashboard';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { buildConventionUrl } from '@/lib/cons/buildConsUrls';
import { CONVENTION_KINDS } from '@/lib/cons/conventionKinds';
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
import { Constants } from '@/types/database.types';
import type { Enums } from '@/types/database.types';

// "Alle", or one kind of convention.
type ConventionFilter = 'all' | Enums<'convention_kind'>;

// The next edition as the list writes it: "Zomer 2027 · 12 – 13 juni".
const formatNextEdition = (convention: ListedConvention): string | undefined => {
	const { nextEdition } = convention;

	return nextEdition && `${nextEdition.name} · ${nextEdition.days}`;
};

// How many editions, and since when: "9 edities · sinds 2023", "1 editie · in 2026".
const formatEditionCount = (convention: ListedConvention): string | undefined => {
	if (convention.editionCount === 0) {
		return undefined;
	}

	if (convention.editionCount === 1) {
		return `1 editie · in ${convention.firstYear}`;
	}

	return `${convention.editionCount} edities · sinds ${convention.firstYear}`;
};

// One convention as a row: its mark and its name over its place, its kind, its next edition, its editions and who keeps
// the contact. On a phone the line under the name says all of it.
const toConventionRow = (convention: ListedConvention): DataTableItem => {
	const kind = CONVENTION_KINDS[convention.kind];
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
				summary: [kind.label, convention.place, nextEdition ?? 'Nog niet gepland', editionCount].filter(Boolean).join(' · '),
				letterMark: {
					value: convention.shortName,
					tone: convention.colour,
				},
			},
			{
				kind: 'tag',
				value: kind.label,
				tone: kind.tone,
			},
			nextEdition
				? {
					kind: 'text',
					value: nextEdition,
				}
				: {
					kind: 'text',
					value: 'Nog niet gepland',
					tone: 'quiet',
				},
			editionCount
				? {
					kind: 'text',
					value: editionCount,
				}
				: {
					kind: 'text',
					value: 'Nog geen editie',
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
	// On a phone the list has only its search above it, and without a filter it shows every kind.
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
			<DashboardPage
				facts={[
					{
						text: 'De conventies waar DAC heen gaat, met hun edities',
					},
				]}
				actions={[
					{
						value: 'Nieuwe conventie',
						icon: 'plus',
						iconPosition: 'end',
						onClick: () => setIsNewOpen(true),
					},
				]}
				query={conventions}
				failedText="De conventies zijn niet geladen."
			>
				{(all) => {
					if (all.length === 0) {
						return (
							<EmptyState
								amelia="peeking"
								title="Nog geen conventies"
								text="Maak er een voor elke con waar DAC heen gaat."
							/>
						);
					}

					const ofKind = filter === 'all' || isPhone ? all : all.filter((convention) => convention.kind === filter);
					const visibleConventions = ofKind.filter((convention) => matchesSearch([convention.name, convention.place], search));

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
										...Constants.public.Enums.convention_kind.map((kind) => ({
											value: kind,
											label: CONVENTION_KINDS[kind].label,
											count: all.filter((convention) => convention.kind === kind).length,
										})),
									],
									value: filter,
									ariaLabel: 'Welke soort',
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
											heading: 'Soort',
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
								/>
							)}
						</>
					);
				}}
			</DashboardPage>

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
