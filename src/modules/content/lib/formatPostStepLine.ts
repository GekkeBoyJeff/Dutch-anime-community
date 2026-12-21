// What: where a post stands, in one line above the post in its editor below the desktop width: the step, and for a
// draft when it was saved ("Concept · opgeslagen om 10:42").
// Why: below the desktop width the settings, with the status card, are in a sheet.
// Use: <Tag {...getPostStep(post)} value={formatPostStepLine(post)} />

import { formatDate } from '@/lib/formatDates';
import { getPostStep } from '@/modules/content/lib/getPostStep';
import type { Tables } from '@/types/database.types';

export const formatPostStepLine = (post: Tables<'posts'>): string => {
	const step = getPostStep(post);

	return post.status === 'draft' ? `${step.value} · opgeslagen om ${formatDate(post.updated_at, 'time')}` : step.value;
};
