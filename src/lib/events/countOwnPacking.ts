// What: how many things the signed-in member brings to a con, and how many of them are packed.
// Why: Start shows it on a con day, counted the way the packing list is kept.
// Use: const { total, packed } = countOwnPacking(convention);

import type { LoadedConvention } from '@/data/events/convention';

// How many of the viewer's own things to bring are packed ("2 van 3 klaar").
export const countOwnPacking = (convention: LoadedConvention) => {
	const own = convention.packing.filter((item) => item.staff_id === convention.ownStaffId);
	const packed = own.filter((item) => item.is_packed);

	return {
		packed: packed.length,
		total: own.length,
	};
};
