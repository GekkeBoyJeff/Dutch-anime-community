// What: loads one post for its editor: the post, its paid partnership, the events it can be about (with their days),
// who wrote it, and a thank-you post's staff, as a query; null when the post does not exist.
// Why: "Inhoud › Posts" › one post shows the post as it will be on the site, with its settings beside it. Until it is
// published, the one who writes it is the signed-in member.
// Use: const post = useQuery(postQuery(postId, own.id));

import { queryOptions } from '@tanstack/react-query';
import type { QueryClient } from '@tanstack/react-query';

import { getSupabase } from '@/lib/supabase';

import { loadContentPeople } from '../../../_data/loadContentPeople';
import type { ContentPerson } from '../../../_data/loadContentPeople';
import { eventChoicesQuery } from '../../../_data/loadEventChoices';
import type { EventChoice } from '../../../_data/loadEventChoices';
import type { EventOption, PartnershipDraft, PostRow } from '../_parts/PostSettings';

import { loadStaff } from './loadThanks';
import type { StaffMember } from './loadThanks';

// Everything the editor starts with.
export type LoadedPost = {
	post: PostRow;
	partnership: PartnershipDraft | null;
	events: EventOption[];
	author?: ContentPerson;
	// The staff of a thank-you post's event, so a name that is switched off still shows.
	staff: StaffMember[];
};

// A short day, "21 nov", for an event's days.
const DAY_FORMAT = new Intl.DateTimeFormat('nl-NL', {
	day: 'numeric',
	month: 'short',
});

// An event as a choice: its name and its days ("Dutch Comic Con winter · 21 en 22 nov").
const formatEventLabel = (event: EventChoice): string => {
	const start = new Date(event.starts_at);
	const end = event.ends_at ? new Date(event.ends_at) : start;
	const startDay = DAY_FORMAT.format(start).replace('.', '');

	if (start.toDateString() === end.toDateString()) {
		return `${event.name} · ${startDay}`;
	}

	return `${event.name} · ${start.getDate()} en ${DAY_FORMAT.format(end).replace('.', '')}`;
};

const loadPost = async (postId: number, ownMemberId: number, client: QueryClient): Promise<LoadedPost | null> => {
	const supabase = getSupabase();
	const [postResult, partnershipResult, events] = await Promise.all([
		supabase.from('posts').select('*').eq('id', postId).maybeSingle(),
		supabase.from('post_partnerships').select('amount_cents, live_until').eq('post_id', postId).maybeSingle(),
		client.fetchQuery(eventChoicesQuery()),
	]);

	if (postResult.error) {
		throw postResult.error;
	}

	if (partnershipResult.error) {
		throw partnershipResult.error;
	}

	const post = postResult.data;

	if (!post) {
		return null;
	}

	const authorId = post.published_by ?? ownMemberId;
	const people = await loadContentPeople([authorId]);
	let staff: StaffMember[] = [];

	if (post.kind === 'thank_you' && post.event_id !== null) {
		// A failure leaves the staff out instead of failing the post: the names already on the post still show, only
		// without their photo, so the post can still be written.
		staff = await loadStaff(post.event_id).catch(() => []);
	}

	return {
		post,
		partnership: partnershipResult.data
			? {
				amountCents: partnershipResult.data.amount_cents,
				liveUntil: partnershipResult.data.live_until,
			}
			: null,
		events: events.map((event) => ({
			id: event.id,
			name: event.name,
			label: formatEventLabel(event),
		})),
		author: people.get(authorId),
		staff,
	};
};

// One post under the key ['content', 'posts', id], inside the posts' key, so publishing it loads the list again too.
// The events come from the list Inhoud shares.
export const postQuery = (postId: number, ownMemberId: number) => queryOptions({
	queryKey: ['content', 'posts', postId],
	queryFn: ({ client }) => loadPost(postId, ownMemberId, client),
});
