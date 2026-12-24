// The people around a convention, under its tab "Contacten": someone at the con (a name, role, organisation, e-mail,
// phone and a note), and the members of DAC with what they do for this con: adding, changing and removing them. They
// load with the convention (conventions.ts). Cons with edit access reads and changes them; with read access only the
// members of DAC (RLS); the staff of an edition never sees them. Whoever adds someone is noted by the column's default.
// Mail finds their organisations by name: whoever answers mail or forms reads, of each contact with an organisation and
// an address, those two with the name and role (list_mail_organisations), never their phone or note.

import { queryOptions } from '@tanstack/react-query';

import { getSupabase } from '@/data/supabase';
import { useSave } from '@/data/useSave';
import type { ConsEditor } from '@/modules/cons/components/ConventionDialog/ConventionDialog';
import type { ConventionContact, ConventionMember } from '@/modules/cons/data/conventions';

// An organisation of the cons as Mail finds it: its name, and each of its addresses with the name of the contact behind
// it ("Mark Peters").
export type MailOrganisation = {
	name: string;
	addresses: {
		address: string;
		name: string;
	}[];
};

// Someone at the con as the dialog hands them back: what was typed, an empty field for none.
export type ConventionContactDraft = {
	name: string;
	role: string;
	organisation: string;
	email: string;
	phone: string;
	note: string;
};

// Someone at the con to add, and the convention they are at.
type NewConventionContact = {
	conventionId: number;
	draft: ConventionContactDraft;
};

// What was typed for a contact in "Aanpassen".
type ConventionContactChange = {
	contactId: number;
	draft: ConventionContactDraft;
};

// A member of DAC to add, with what they do for the convention.
type NewConventionMember = {
	conventionId: number;
	member: ConsEditor;
	role: string;
};

// The new role of a member of DAC at the convention.
type ConventionMemberChange = {
	member: ConventionMember;
	role: string;
};

// The columns "Contact toevoegen" and "Aanpassen" both save, as the database keeps them: an empty field is none.
const toContactColumns = (draft: ConventionContactDraft) => ({
	name: draft.name.trim(),
	role: draft.role.trim(),
	organisation: draft.organisation.trim() || null,
	email: draft.email.trim() || null,
	phone: draft.phone.trim() || null,
	note: draft.note.trim() || null,
});

// The toast when a contact was not saved: the database refuses an e-mail address that does not look like one (23514),
// or something else failed. The dialog keeps the other checks (a name and a role, their lengths) from being broken.
const describeContactFailure = (error: Error): string => {
	if ('code' in error && error.code === '23514') {
		return 'Het e-mailadres klopt niet.';
	}

	return 'Opslaan lukte niet. Probeer het opnieuw.';
};

const loadMailOrganisations = async (): Promise<MailOrganisation[]> => {
	const { data } = await getSupabase().rpc('list_mail_organisations').throwOnError();
	const organisations = new Map<string, MailOrganisation>();

	for (const row of data) {
		const organisation = organisations.get(row.organisation) ?? {
			name: row.organisation,
			addresses: [],
		};

		organisation.addresses.push({
			address: row.address,
			name: row.name,
		});
		organisations.set(row.organisation, organisation);
	}

	return [...organisations.values()];
};

// The organisations of the cons with their addresses, for the search of "Berichten › Mail". Its key starts with 'cons',
// so a contact added, changed or removed in Cons loads it again.
export const mailOrganisationsQuery = () => queryOptions({
	queryKey: ['cons', 'organisations'],
	queryFn: loadMailOrganisations,
});

// "Contact toevoegen" under "Contacten".
export const useAddConventionContact = () => useSave({
	save: ({ conventionId, draft }: NewConventionContact) => getSupabase()
		.from('convention_contacts')
		.insert({
			convention_id: conventionId,
			...toContactColumns(draft),
		})
		.throwOnError(),
	success: ({ draft }) => `${draft.name.trim()} staat bij de contacten.`,
	failure: describeContactFailure,
	refresh: [['cons']],
});

// "Aanpassen" in the ⋯ menu of a contact.
export const useChangeConventionContact = () => useSave({
	save: ({ contactId, draft }: ConventionContactChange) => getSupabase()
		.from('convention_contacts')
		.update(toContactColumns(draft))
		.eq('id', contactId)
		.throwOnError(),
	success: 'Opgeslagen.',
	failure: describeContactFailure,
	refresh: [['cons']],
});

// Takes someone off the convention's contacts: "Verwijderen" in the ⋯ menu of someone at the con, and "Weghalen" beside
// a member under "Bij DAC", who stays a member, only not for this con. Both are one row of the convention's contacts.
export const useRemoveConventionContact = () => useSave({
	save: (contact: ConventionContact | ConventionMember) => getSupabase()
		.from('convention_contacts')
		.delete()
		.eq('id', contact.id)
		.throwOnError(),
	success: (contact) => `${contact.name} is weggehaald.`,
	failure: 'Weghalen lukte niet. Probeer het opnieuw.',
	refresh: [['cons']],
});

// "Iemand van DAC" under "Bij DAC": a member who may change Cons, with what they do for this con. The database keeps a
// member once per convention; the dialog offers only who is not on the list yet.
export const useAddConventionMember = () => useSave({
	save: ({ conventionId, member, role }: NewConventionMember) => getSupabase()
		.from('convention_contacts')
		.insert({
			convention_id: conventionId,
			member_id: member.memberId,
			role: role.trim(),
		})
		.throwOnError(),
	success: ({ member }) => `${member.name} staat onder Bij DAC.`,
	failure: 'Opslaan lukte niet. Probeer het opnieuw.',
	refresh: [['cons']],
});

// "Aanpassen" beside a member under "Bij DAC": what they do for this con.
export const useChangeConventionMember = () => useSave({
	save: ({ member, role }: ConventionMemberChange) => getSupabase()
		.from('convention_contacts')
		.update({ role: role.trim() })
		.eq('id', member.id)
		.throwOnError(),
	success: 'Opgeslagen.',
	failure: 'Opslaan lukte niet. Probeer het opnieuw.',
	refresh: [['cons']],
});
