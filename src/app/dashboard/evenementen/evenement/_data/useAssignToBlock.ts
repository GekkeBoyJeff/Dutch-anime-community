// What: plans someone of a con's staff into a block that is short of people, and loads the events again. A toast says
// whether it worked.
// Why: "Inplannen" in the panel beside the roster on a con's "Rooster" tab. assign_to_block() refuses a block that is
// full or has begun, also when someone else filled it a moment before.
// Use: const assignToBlock = useAssignToBlock(); assignToBlock.mutate({ block, person, day }, { onSuccess: () => … });

'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';

import { formatTimeSpan, formatWeekday } from '@/lib/loadConvention';
import type { ConventionBlock, ConventionDay, ConventionStaff } from '@/lib/loadConvention';
import { getSupabase } from '@/lib/supabase';
import { notify } from '@/materials/components/Notification/Notification';

// The block, who goes in it, and its day, for the toast.
type BlockAssignment = {
	block: ConventionBlock;
	person: ConventionStaff;
	// The day the block is on. Defaults to none: the toast leaves the weekday out.
	day?: ConventionDay;
};

const assignToBlock = async ({ block, person }: BlockAssignment): Promise<void> => {
	const { error } = await getSupabase().rpc('assign_to_block', {
		target_block: block.id,
		target_staff: person.id,
	});

	if (error) {
		throw error;
	}
};

export const useAssignToBlock = () => {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: assignToBlock,
		// The toast shows as soon as the person is in the block; the save stays pending until the con has loaded again. A
		// member is told; someone without an account is not.
		onSuccess: (_data, { block, person, day }) => {
			const until = formatTimeSpan(block.startsAt, block.endsAt).split(' – ')[1];

			notify({ title: `${person.name} staat ${day ? formatWeekday(day).toLowerCase() : ''} tot ${until}.${person.memberId ? ' Die krijgt een melding.' : ''}` });

			return queryClient.invalidateQueries({ queryKey: ['events'] });
		},
		onError: () => notify({
			title: 'Inplannen lukte niet. Misschien is het blok net vol of begonnen.',
			type: 'error',
		}),
	});
};
