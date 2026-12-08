'use client';

// 'use client' makes this page also run in the browser: it reads ?id= and loads the con's packing list there.

import { usePathname, useSearchParams } from 'next/navigation';
import { Suspense, useCallback, useEffect, useState } from 'react';

import { useDashboard } from '@/hooks/useDashboard';
import { hasEditAccess } from '@/lib/dashboardModules';
import { loadConvention } from '@/lib/loadConvention';
import type { ConventionStaff, LoadedConvention } from '@/lib/loadConvention';
import { buildEventPageUrl } from '@/lib/loadEvents';
import { getSupabase } from '@/lib/supabase';
import Avatar from '@/materials/basics/Avatar/Avatar';
import Button from '@/materials/basics/Button/Button';
import Tag from '@/materials/basics/Tag/Tag';
import VisuallyHidden from '@/materials/basics/VisuallyHidden/VisuallyHidden';
import Card from '@/materials/components/Card/Card';
import EmptyState from '@/materials/components/EmptyState/EmptyState';
import InlineError from '@/materials/components/InlineError/InlineError';
import { notify } from '@/materials/components/Notification/Notification';
import DashboardHeader from '@/materials/dashboard/DashboardHeader/DashboardHeader';
import Hint from '@/materials/dashboard/Hint/Hint';
import Checkbox from '@/materials/forms/Checkbox/Checkbox';
import Field from '@/materials/forms/Field/Field';
import Select from '@/materials/forms/Select/Select';
import TextInput from '@/materials/forms/TextInput/TextInput';

import '../evenementen.scss';
import './meenemen.scss';

// "Evenementen › Meenemen", at /dashboard/evenementen/meenemen/?id=…: what the con's staff brings, and who brings it.
// Everyone ticks only their own things, because only who brings a thing knows it is packed; the event team adds and
// removes things.

// What the page has: loading, a con the viewer may see the packing list of, nothing, or a failure.
type PageState =
	| { status: 'loading' }
	| { status: 'missing' }
	| { status: 'failed' }
	| { status: 'ready'; convention: LoadedConvention };

type PackingStatusTagProps = {
	// Whether the thing is packed: "Ingepakt" in green, otherwise "Nog niet" in yellow.
	isPacked: boolean;
};

// The tag beside a thing on the list: packed or not yet.
const PackingStatusTag = ({ isPacked }: PackingStatusTagProps) => (
	<Tag
		value={isPacked ? 'Ingepakt' : 'Nog niet'}
		tone={isPacked ? 'good' : 'yellow'}
		isPill
	/>
);

// The database refuses a tick on someone else's thing too (the update policy on packing_list); the lock on the page
// only shows it.
const PackingPage = () => {
	const pathname = usePathname();
	const searchParams = useSearchParams();
	const eventId = Number(searchParams.get('id'));
	const { modules, ownModule } = useDashboard();
	const canEdit = hasEditAccess(modules, '/dashboard/evenementen/');
	const [state, setState] = useState<PageState>({ status: 'loading' });
	const [newName, setNewName] = useState('');
	const [newBringer, setNewBringer] = useState<string | null>(null);

	const showConvention = useCallback(() => {
		loadConvention(eventId)
			.then((convention) => setState(convention && (convention.ownStaffId !== undefined || canEdit)
				? {
					status: 'ready',
					convention,
				}
				: { status: 'missing' }))
			.catch(() => setState({ status: 'failed' }));
	}, [eventId, canEdit]);

	useEffect(() => {
		showConvention();
	}, [showConvention]);

	if (state.status !== 'ready') {
		return (
			<>
				<DashboardHeader
					modules={modules}
					ownModule={ownModule}
					currentPath={`${pathname}?id=${eventId}`}
					title="Meenemen"
					isOwn
				/>
				{state.status === 'failed' && (
					<InlineError
						text="Meenemen is niet geladen."
						onRetry={showConvention}
					/>
				)}
				{state.status === 'missing' && (
					<EmptyState
						amelia="peeking"
						title="Deze pagina bestaat niet"
						text="Meenemen is voor de staff van een con."
						action={{
							value: 'Naar het overzicht',
							url: '/dashboard/evenementen/',
						}}
					/>
				)}
			</>
		);
	}

	const { convention } = state;
	const { packing, staff } = convention;
	const packed = packing.filter((item) => item.is_packed).length;
	const total = packing.length;
	const findBringer = (staffId: number): ConventionStaff | undefined => staff.find((person) => person.id === staffId);
	const own = packing.filter((item) => item.staff_id === convention.ownStaffId);
	const others = packing.filter((item) => item.staff_id !== convention.ownStaffId);

	const handleTick = async (itemId: number, isPacked: boolean) => {
		const { error } = await getSupabase().from('packing_list').update({ is_packed: isPacked }).eq('id', itemId);

		if (error) {
			notify({
				title: 'Afvinken lukte niet. Probeer het opnieuw.',
				type: 'error',
			});
		}

		showConvention();
	};

	const handleAdd = async () => {
		if (!newName.trim() || !newBringer) {
			return;
		}

		const { error } = await getSupabase().from('packing_list').insert({
			event_id: eventId,
			name: newName.trim(),
			staff_id: Number(newBringer),
		});

		if (error) {
			notify({
				title: 'Toevoegen lukte niet. Probeer het opnieuw.',
				type: 'error',
			});
			return;
		}

		setNewName('');
		showConvention();
	};

	const handleRemove = async (itemId: number) => {
		const { error } = await getSupabase().from('packing_list').delete().eq('id', itemId);

		if (error) {
			notify({
				title: 'Weghalen lukte niet. Probeer het opnieuw.',
				type: 'error',
			});
		}

		showConvention();
	};

	return (
		<>
			<DashboardHeader
				modules={modules}
				ownModule={ownModule}
				currentPath={`${pathname}?id=${eventId}`}
				title="Meenemen"
				parent={{
					value: convention.loaded.event.name,
					url: buildEventPageUrl(eventId),
				}}
				facts={[{ text: `${convention.loaded.event.name} · ${packed} van ${total} ingepakt` }]}
				isOwn
			/>

			<div className="meenemen-list">
				{packing.length === 0 && <p className="body is-small">Er staat nog niets op de lijst.</p>}

				{packing.length > 0 && (
					<table className="meenemen-table">
						<thead>
							<tr>
								<th
									className="meenemen-table-heading"
									scope="col"
								>
									Wat
								</th>
								<th
									className="meenemen-table-heading"
									scope="col"
								>
									Wie neemt het mee
								</th>
								<th
									className="meenemen-table-heading"
									scope="col"
								>
									Status
								</th>
								{canEdit && (
									<th
										className="meenemen-table-heading"
										scope="col"
									>
										<VisuallyHidden value="Weghalen" />
									</th>
								)}
							</tr>
						</thead>
						<tbody>
							{packing.map((item) => {
								const bringer = findBringer(item.staff_id);
								const isMine = item.staff_id === convention.ownStaffId;

								return (
									<tr key={item.id}>
										<td className="meenemen-table-cell">
											<span className="meenemen-table-label">
												<Checkbox
													checked={item.is_packed}
													isLocked={!isMine}
													ariaLabel={`${item.name} ingepakt`}
													onCheckedChange={isMine ? (checked) => handleTick(item.id, checked) : undefined}
												/>
												{item.name}
											</span>
										</td>
										<td className="meenemen-table-cell">
											<span className="meenemen-table-label">
												<Avatar
													src={bringer?.avatarUrl}
													size={24}
												/>
												{isMine ? 'Jij' : bringer?.name}
											</span>
										</td>
										<td className="meenemen-table-cell">
											<PackingStatusTag isPacked={item.is_packed} />
										</td>
										{canEdit && (
											<td className="meenemen-table-cell">
												<Button
													variant="outline"
													size="small"
													icon="trash"
													ariaLabel={`${item.name} weghalen`}
													onClick={() => handleRemove(item.id)}
												/>
											</td>
										)}
									</tr>
								);
							})}
						</tbody>
					</table>
				)}

				{convention.ownStaffId !== undefined && (
					<Card
						variant="outline"
						title={`Bij jou · ${own.filter((item) => item.is_packed).length} van ${own.length}`}
						className="meenemen-cards"
					>
						{own.length === 0 && <p className="body is-small">Jij hoeft niets mee te nemen.</p>}
						{own.map((item) => (
							<Checkbox
								key={item.id}
								variant="row"
								label={item.name}
								description="Bij jou"
								checked={item.is_packed}
								onCheckedChange={(checked) => handleTick(item.id, checked)}
							/>
						))}
					</Card>
				)}

				{others.length > 0 && (
					<Card
						variant="outline"
						title="Bij de anderen"
						className="meenemen-cards"
					>
						<ul className="event-waitlist">
							{others.map((item) => {
								const bringer = findBringer(item.staff_id);

								return (
									<li
										key={item.id}
										className="event-waitlist-item"
									>
										<Avatar
											src={bringer?.avatarUrl}
											size={32}
										/>
										<span className="event-waitlist-name">
											<span className="body is-small">{item.name}</span>
											<span className="body is-caption meenemen-bringer">{`Bij ${bringer?.name ?? 'iemand'}`}</span>
										</span>
										<PackingStatusTag isPacked={item.is_packed} />
									</li>
								);
							})}
						</ul>
					</Card>
				)}

				<Hint
					icon="lock"
					text="Je vinkt alleen je eigen spullen af. De rest zie je, met een slot: dat doet wie het meeneemt."
				/>

				{canEdit && (
					<Card
						variant="outline"
						title="Iets toevoegen"
					>
						<div className="event-form-pair">
							<Field label="Wat">
								<TextInput
									size="small"
									maxLength={100}
									placeholder="Tafelkleed"
									value={newName}
									onChange={(change) => setNewName(change.target.value)}
								/>
							</Field>
							<Field label="Wie neemt het mee">
								<Select
									size="small"
									placeholder="Kies iemand uit de staff"
									value={newBringer}
									onValueChange={setNewBringer}
									items={staff.map((person) => ({
										value: String(person.id),
										label: person.name,
									}))}
								/>
							</Field>
						</div>
						<Button
							variant="outline"
							size="small"
							value="Toevoegen"
							icon="plus"
							disabled={!newName.trim() || !newBringer}
							onClick={handleAdd}
						/>
					</Card>
				)}
			</div>
		</>
	);
};

// useSearchParams needs a Suspense boundary in a static export: the page is built without an address, and reads ?id=
// in the browser.
const PackingPageWithSearchParams = () => (
	<div className="meenemen">
		<Suspense>
			<PackingPage />
		</Suspense>
	</div>
);

export default PackingPageWithSearchParams;
