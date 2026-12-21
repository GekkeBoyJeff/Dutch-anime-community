// What: the exact address of an event, asked in the browser for a member who signed up.
// Why: the address is only for who has a place (RLS lets nobody else read it), so the built page never holds it; once
// who_goes() says you go, an event's page shows it under the place and in the sign-up.
// Use: const address = useEventAddress(eventId, live?.ownStatus === 'signed_up');

import { useQuery } from '@tanstack/react-query';

import { getSupabase } from '@/data/supabase';

// The address, or undefined until it is in, when you may not read it, or when isAllowed is false: then nothing is asked.
export const useEventAddress = (eventId: number, isAllowed: boolean): string | undefined => {
	const address = useQuery({
		queryKey: ['events', 'address', eventId],
		queryFn: async () => {
			const { data } = await getSupabase()
				.from('event_addresses')
				.select('address')
				.eq('event_id', eventId)
				.maybeSingle()
				.throwOnError();

			return data?.address ?? null;
		},
		enabled: isAllowed,
	});

	return address.data ?? undefined;
};
