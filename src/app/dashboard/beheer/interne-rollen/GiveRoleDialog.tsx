'use client';

// 'use client' makes this dialog also run in the browser: it searches members as you type and keeps the choice in
// state.

import { useEffect, useState } from 'react';

import { RANK_LABELS } from '@/lib/dashboardModules';
import type { Rank } from '@/lib/dashboardModules';
import { getSupabase } from '@/lib/supabase';
import Alert from '@/materials/basics/Alert/Alert';
import Modal from '@/materials/components/Modal/Modal';
import { notify } from '@/materials/components/Notification/Notification';
import Field from '@/materials/forms/Field/Field';
import RadioGroup from '@/materials/forms/RadioGroup/RadioGroup';
import TextInput from '@/materials/forms/TextInput/TextInput';

import type { InternalRole } from '../internalRoles';
import { INTERNAL_ROLES } from '../internalRoles';

// "Beheer › Interne rollen › Rol geven": find a member by name and give them "Redacteur", "Penningmeester" or (for the
// Oyabun) "Web-developer". The database checks the same rules (RLS on member_internal_roles), logs the step and sends
// the member a notification; this dialog only asks.

type GiveRoleDialogProps = {
	// The role chosen when the dialog opens, from a role's own panel. Defaults to none.
	initialRole?: InternalRole;
	// Whether the viewer is the Oyabun: only the Oyabun gives "Web-developer".
	isOyabun: boolean;
	// Called when the dialog wants to close.
	onClose: () => void;
	// Called after the role is given, to load the list again.
	onGiven: () => void;
};

// A member found by the search.
type FoundMember = {
	id: number;
	name: string;
	rank: Rank;
};

// How many people the search shows.
const FOUND_LIMIT = 5;

const GiveRoleDialog = ({
	initialRole,
	isOyabun,
	onClose,
	onGiven,
}: GiveRoleDialogProps) => {
	const [query, setQuery] = useState('');
	const [found, setFound] = useState<FoundMember[]>([]);
	const [chosenId, setChosenId] = useState<string>();
	const [role, setRole] = useState<InternalRole | undefined>(initialRole);
	const [isGiving, setIsGiving] = useState(false);
	const chosen = found.find((person) => String(person.id) === chosenId);

	useEffect(() => {
		// The search is part of a PostgREST filter, where commas, brackets and wildcards mean something; a name needs none.
		const search = query.trim().replace(/[,()*%\\:"]/g, '');

		if (search.length < 2) {
			return;
		}

		// Waits a moment after the last key, so typing a name is one search, not one per letter. Beheer reads every
		// member (RLS), so this is a plain select; only members with an account can sign in to use a role.
		const timer = setTimeout(() => {
			getSupabase()
				.from('members')
				.select('id, display_name, discord_name, rank')
				.not('auth_user_id', 'is', null)
				.or(`display_name.ilike.*${search}*,discord_name.ilike.*${search}*,discord_handle.ilike.*${search}*`)
				.order('discord_name')
				.limit(FOUND_LIMIT)
				.then(({ data, error }) => {
					if (error) {
						return;
					}

					setFound(data.map((member) => ({
						id: member.id,
						name: member.display_name ?? member.discord_name,
						rank: member.rank,
					})));
				});
		}, 250);

		return () => clearTimeout(timer);
	}, [query]);

	const handleGive = async () => {
		if (!chosen || !role) {
			return;
		}

		setIsGiving(true);
		const { error } = await getSupabase().from('member_internal_roles').insert({
			member_id: chosen.id,
			internal_role: role,
		});
		setIsGiving(false);

		const label = INTERNAL_ROLES.find((entry) => entry.key === role)?.label ?? '';

		// 23505 is Postgres's "unique violation": this member already has this role.
		if (error?.code === '23505') {
			notify({
				type: 'error',
				title: `${chosen.name} is al ${label.toLowerCase()}.`,
			});
			return;
		}

		if (error) {
			notify({
				type: 'error',
				title: 'Niet gegeven. Probeer het opnieuw.',
			});
			return;
		}

		notify({ title: `${chosen.name} is nu ${label.toLowerCase()}.` });
		onGiven();
	};

	return (
		<Modal
			open
			onOpenChange={(isOpen) => {
				if (!isOpen) {
					onClose();
				}
			}}
			title="Interne rol geven"
			text="Je geeft een rol hier, niet in Discord. Het gaat meteen in."
			confirmLabel="Rol geven"
			isConfirmDisabled={!chosen || !role || isGiving}
			onConfirm={handleGive}
			className="beheer-dialog"
			content={(
				<>
					<Field label="Wie">
						<TextInput
							type="search"
							size="small"
							icon="search"
							placeholder="Zoek op naam of Discord-naam"
							value={query}
							onChange={(change) => setQuery(change.target.value)}
						/>
					</Field>
					{query.trim().length >= 2 && found.length > 0 && (
						<RadioGroup
							variant="card"
							ariaLabel="Wie"
							options={found.map((person) => ({
								value: String(person.id),
								label: person.name,
								description: RANK_LABELS[person.rank],
							}))}
							value={chosenId ?? ''}
							onValueChange={setChosenId}
						/>
					)}
					<RadioGroup
						variant="card"
						columns={3}
						ariaLabel="Welke rol"
						options={INTERNAL_ROLES.map((entry) => {
							// "Web-developer" adds and removes site pages, so only the Oyabun gives it; for anyone else it
							// shows locked. The database refuses it from anyone else as well.
							const isLocked = entry.key === 'web_developer' && !isOyabun;

							return {
								value: entry.key,
								label: entry.label,
								description: isLocked ? 'Alleen de oyabun' : entry.short,
								icon: isLocked ? 'lock' : entry.icon,
								disabled: isLocked,
							};
						})}
						value={role ?? ''}
						onValueChange={(value) => setRole(value as InternalRole)}
					/>
					{role === 'web_developer' && (
						<Alert
							variant="warning"
							value="Een web-developer voegt pagina’s toe en haalt ze weg, en keurt wat de redactie verandert goed. Geef het alleen aan wie de site echt bouwt."
						/>
					)}
				</>
			)}
		/>
	);
};

export default GiveRoleDialog;
