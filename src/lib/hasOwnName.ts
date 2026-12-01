// What: whether a member gave a name of their own, or their name is only their Discord username.
// Why: TeamMember and TeamMemberViewer show the username under the name, and without a name of their own it would
// only repeat it.
// Use: const isHandleShown = hasOwnName(card);

import type { MemberCardProps } from '@/materials/components/MemberCard/MemberCard';

export const hasOwnName = (card: MemberCardProps): boolean => {
	const username = card.handle.replace(/^@/, '');

	return card.name.toLocaleLowerCase() !== username.toLocaleLowerCase();
};
