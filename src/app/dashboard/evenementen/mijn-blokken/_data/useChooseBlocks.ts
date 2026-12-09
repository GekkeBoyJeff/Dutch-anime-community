// What: saves through choose_blocks() whether the viewer can come on one day of a con and which blocks they take, and
// loads the events again. A toast says what was saved, or that it did not work.
// Why: "Opslaan" on "Mijn blokken". The database checks every choice again (a block that just filled up, a roster that
// is fixed), so after a refusal the events load again too, and the page shows the roster as it is now.
// Use: const chooseBlocks = useChooseBlocks(); chooseBlocks.mutate({ day, canCome, blockIds, contactName });

'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';

import { formatTimeSpan, formatWeekday } from '@/lib/loadConvention';
import type { ConventionDay } from '@/lib/loadConvention';
import { getSupabase } from '@/lib/supabase';
import { notify } from '@/materials/components/Notification/Notification';

// What the viewer chose for one day.
type BlockChoice = {
	day: ConventionDay;
	canCome: boolean;
	// The blocks they take that day; none are saved when they cannot come.
	blockIds: Set<number>;
	// Who on the event team sees the choice in "Staff", for the toast.
	contactName: string;
};

const chooseBlocks = async ({ day, canCome, blockIds }: BlockChoice): Promise<void> => {
	const { error } = await getSupabase().rpc('choose_blocks', {
		target_day: day.id,
		can_come: canCome,
		chosen_blocks: canCome ? [...blockIds] : [],
	});

	if (error) {
		throw error;
	}
};

// What the toast says once the choice is saved: that the event team sees they cannot come, or when they stand on the
// stand ("Je staat zaterdag 10:00 – 14:00 op de stand.").
const buildSavedTitle = ({ day, canCome, blockIds, contactName }: BlockChoice): string => {
	const weekday = formatWeekday(day).toLowerCase();

	if (!canCome) {
		return `Opgeslagen. ${contactName} ziet in Staff dat je ${weekday} niet kunt.`;
	}

	const chosen = day.blocks.filter((block) => blockIds.has(block.id));
	const first = chosen[0];
	const last = chosen.at(-1);

	return first && last ? `Je staat ${weekday} ${formatTimeSpan(first.startsAt, last.endsAt)} op de stand.` : 'Opgeslagen.';
};

export const useChooseBlocks = () => {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: chooseBlocks,
		// The toast shows as soon as the choice is saved; the save stays pending until the events have loaded again.
		onSuccess: (_data, choice) => {
			notify({ title: buildSavedTitle(choice) });

			return queryClient.invalidateQueries({ queryKey: ['events'] });
		},
		onError: () => {
			notify({
				title: 'Opslaan lukte niet. Misschien is een blok net vol of staat het rooster vast.',
				type: 'error',
			});

			return queryClient.invalidateQueries({ queryKey: ['events'] });
		},
	});
};
