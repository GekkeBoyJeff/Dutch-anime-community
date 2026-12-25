import type { Rank } from '@/data/viewer';
import type { MemberCardRank } from '@/modules/members/data/team';

// The rank as the member card writes it: the database writes ranks with an underscore (head_yakuza), the card with a
// hyphen (head-yakuza). Not in MemberCard.tsx: the site's build calls it (team.ts), and a server cannot call a function
// of a 'use client' file.
export const toCardRank = (rank: Rank): MemberCardRank => rank.replace('_', '-') as MemberCardRank;
