// What: a number of minutes as hours: 90 → "1,5 uur".
// Why: the length of a con's blocks, and how long someone stands there, show on every page about the roster.
// Use: `Blokken van ${formatHours(settings.block_minutes)}`

import { formatCount } from '@/lib/formatCount';

export const formatHours = (minutes: number): string => `${formatCount(minutes / 60)} uur`;
