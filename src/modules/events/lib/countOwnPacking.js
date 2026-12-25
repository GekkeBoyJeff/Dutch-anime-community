// What: how many things the signed-in member brings to a con, and how many of them are packed.
// Why: Start shows it on a con day, counted the way the packing list is kept.
// Use: const { total, packed } = countOwnPacking(edition);

import type { LoadedConEdition } from '@/modules/events/data/conEdition';

// How many of the viewer's own things to bring are packed ("2 van 3 klaar").
export const countOwnPacking = (edition: LoadedConEdition) => {
	const own = edition.packing.filter((item) => item.staff_id === edition.ownStaffId);
	const packed = own.filter((item) => item.is_packed);

	return {
		packed: packed.length,
		total: own.length,
	};
};
