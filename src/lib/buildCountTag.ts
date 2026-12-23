// What: the tag that says how many things wait behind a row of a list, or none when nothing does.
// Why: what to arrange for a con and "Te doen" on Start count what waits the same way.
// Use: <ListItem title="Meenemen" tag={buildCountTag(left)} />

import type { TagProps } from '@/materials/basics/Tag/Tag';

export const buildCountTag = (count = 0): TagProps | undefined => (count > 0
	? {
		value: String(count),
		tone: 'count',
	}
	: undefined);
