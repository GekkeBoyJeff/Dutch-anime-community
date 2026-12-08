// What: links a Ko-fi name to a member, and loads everything in "Geld" again. A toast says whether it worked.
// Why: "Ko-fi-naam koppelen" on "Geld › Inkomsten"; its dialog only asks, the page links. Every donation under that
// name, earlier and later, then counts for that member's supporter tier, which gives the rim of their member card.
// Use: const linkKofiName = useLinkKofiName(); linkKofiName.mutate({ name, member, hasLink }, { onSuccess: () => … });

'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';

import { getSupabase } from '@/lib/supabase';
import { notify } from '@/materials/components/Notification/Notification';

import type { FoundMoneyMember } from './searchMoneyMembers';

// A Ko-fi name to link: the name, the member it belongs to, and whether it is linked to someone already.
export type KofiLink = {
	name: string;
	member: FoundMoneyMember;
	hasLink: boolean;
};

// A name that was linked before moves to the new member; a new name gets its own row.
const linkKofiName = async (link: KofiLink): Promise<void> => {
	const { error } = link.hasLink
		? await getSupabase().from('kofi_names').update({ member_id: link.member.id }).eq('name', link.name)
		: await getSupabase().from('kofi_names').insert({
			name: link.name,
			member_id: link.member.id,
		});

	if (error) {
		throw error;
	}
};

// A link changes the line under every donation of that name, so everything under 'money' loads again.
export const useLinkKofiName = () => {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: linkKofiName,
		// The toast shows as soon as the name is linked; the save stays pending until the incomes have loaded again.
		onSuccess: (_data, link) => {
			notify({ title: `${link.name} hoort nu bij ${link.member.name}.` });

			return queryClient.invalidateQueries({ queryKey: ['money'] });
		},
		onError: () => notify({
			type: 'error',
			title: 'Niet gekoppeld. Probeer het opnieuw.',
		}),
	});
};
