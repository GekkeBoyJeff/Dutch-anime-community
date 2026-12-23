// The member searches of the dashboard's dialogs. Each is its own query, because each reaches members the way its
// subject may: "Met wie" in a dossier's "Koppeling toevoegen" through Leden's own read of every member, also those
// without an account; "Wie" on "Beheer › Interne rollen" through the policy "Beheer reads every member"; "Welk lid" on
// "Geld › Inkomsten" through search_money_members(), which only Geld with edit access may call; and "Staff toevoegen"
// and the host of a programme part through search_hosts(), which answers only the event team. Neither Geld nor the
// event team may read the members table. "Zoek op gebruikersnaam" in "Kaart scannen" goes through search_visitors(),
// which answers only whoever may scan at that con today.
// Each hands TanStack Query's `signal` to its request, so the search for an older text stops once a newer one starts.

import { keepPreviousData, queryOptions } from '@tanstack/react-query';

import { getSupabase } from '@/data/supabase';
import { cleanSearch, MIN_SEARCH_LENGTH } from '@/lib/cleanSearch';
import type { Rank } from '@/lib/dashboardModules';
import { buildMemberNameFilter } from '@/modules/members/data/buildMemberNameFilter';
import { selectLinkedMembers, toLinkedMember } from '@/modules/members/data/dossier';

// A member a search found.
export type FoundMember = {
	id: number;
	name: string;
	rank: Rank;
};

// How many people the search shows.
const FOUND_LIMIT = 5;

// Up to five members with an account whose name, Discord name or handle holds what was typed: only a member with an
// account can sign in to use a role. A search of fewer than two letters finds nobody.
const searchMembersWithAccount = async (search: string, signal: AbortSignal): Promise<FoundMember[]> => {
	if (search.length < MIN_SEARCH_LENGTH) {
		return [];
	}

	const { data } = await getSupabase()
		.from('members')
		.select('id, display_name, discord_name, rank')
		.not('auth_user_id', 'is', null)
		.or(buildMemberNameFilter(search))
		.order('discord_name')
		.limit(FOUND_LIMIT)
		.abortSignal(signal)
		.throwOnError();

	return data.map((member) => ({
		id: member.id,
		name: member.display_name ?? member.discord_name,
		rank: member.rank,
	}));
};

// The members found for "Wie" in the dialog "Interne rol geven". What was typed is cleaned before it goes into the
// key; while the next search loads, the dialog keeps the members it showed, so the choices do not flicker away.
export const memberWithAccountSearchQuery = (query: string) => {
	const search = cleanSearch(query);

	return queryOptions({
		queryKey: ['members', 'with-account', search],
		queryFn: ({ signal }) => searchMembersWithAccount(search, signal),
		placeholderData: keepPreviousData,
	});
};

// A member "Welk lid" found, with their Discord handle.
export type FoundMoneyMember = {
	id: number;
	name: string;
	handle: string;
	rank: Rank;
};

// Up to eight members with an account whose name or Discord handle holds what was typed, with their handle and rank;
// a search of fewer than two letters finds nobody.
const searchMoneyMembers = async (search: string, signal: AbortSignal): Promise<FoundMoneyMember[]> => {
	if (search.length < MIN_SEARCH_LENGTH) {
		return [];
	}

	const { data } = await getSupabase().rpc('search_money_members', { search }).abortSignal(signal).throwOnError();

	return data.map((person) => ({
		id: person.member_id,
		name: person.name,
		handle: person.handle,
		rank: person.rank,
	}));
};

// The members found for "Welk lid" in the dialog "Ko-fi-naam koppelen". What was typed is cleaned before it goes into
// the key; while the next search loads, the dialog keeps the members it showed, so the choices do not flicker away.
export const moneyMemberSearchQuery = (query: string) => {
	const search = cleanSearch(query);

	return queryOptions({
		queryKey: ['members', 'money', search],
		queryFn: ({ signal }) => searchMoneyMembers(search, signal),
		placeholderData: keepPreviousData,
	});
};

// Members to put in the staff or to host a part of the programme; a search of fewer than two letters finds nobody.
const searchHosts = async (search: string, signal: AbortSignal) => {
	if (search.length < MIN_SEARCH_LENGTH) {
		return [];
	}

	const { data } = await getSupabase().rpc('search_hosts', { search }).abortSignal(signal).throwOnError();

	return data.map((member) => ({
		memberId: member.member_id,
		name: member.name,
		avatarUrl: member.avatar_url ?? undefined,
		handle: member.handle,
		rank: member.rank,
	}));
};

// The members found for the staff of a con and the host of a programme part. While the next search loads, the dialog
// keeps the members it showed, so the choices do not flicker away while you type.
export const hostSearchQuery = (query: string) => {
	const search = cleanSearch(query);

	return queryOptions({
		queryKey: ['members', 'hosts', search],
		queryFn: ({ signal }) => searchHosts(search, signal),
		placeholderData: keepPreviousData,
	});
};

// Up to eight members of the server, with or without an account, whose name or Discord username holds what was typed,
// with their username, for "Iemand toevoegen" under "Met dank aan" in a thank-you post, through search_thanks_members(),
// which answers only Inhoud with edit access. A search of fewer than two letters finds nobody.
const searchThanksMembers = async (search: string, signal: AbortSignal) => {
	if (search.length < MIN_SEARCH_LENGTH) {
		return [];
	}

	const { data } = await getSupabase().rpc('search_thanks_members', { search }).abortSignal(signal).throwOnError();

	return data.map((member) => ({
		memberId: member.member_id,
		name: member.name,
		handle: member.handle,
	}));
};

// The members found for "Iemand toevoegen" under "Met dank aan". What was typed is cleaned before it goes into the key;
// while the next search loads, the list keeps the members it showed.
export const thanksMemberSearchQuery = (query: string) => {
	const search = cleanSearch(query);

	return queryOptions({
		queryKey: ['members', 'thanks', search],
		queryFn: ({ signal }) => searchThanksMembers(search, signal),
		placeholderData: keepPreviousData,
	});
};

// Up to ten members with an account whose handle holds what was typed, with their name, handle and the photo on their
// card, for "Zoek een bezoeker" in "Kaart scannen", through search_visitors(), which answers only whoever may scan at
// that event today. A search of fewer than two letters finds nobody.
const searchVisitors = async (eventId: number, search: string, signal: AbortSignal) => {
	if (search.length < MIN_SEARCH_LENGTH) {
		return [];
	}

	const { data } = await getSupabase().rpc('search_visitors', {
		target_event: eventId,
		search,
	}).abortSignal(signal).throwOnError();

	return data.map((member) => ({
		memberId: member.member_id,
		name: member.name,
		handle: member.handle,
		photoUrl: member.photo_url ?? undefined,
	}));
};

// The visitors found by their handle at the con of `eventId`. While the next search loads, the dialog keeps the
// visitors it showed, so the choices do not flicker away while you type.
export const visitorSearchQuery = (eventId: number, query: string) => {
	const search = cleanSearch(query);

	return queryOptions({
		queryKey: ['members', 'visitors', eventId, search],
		queryFn: ({ signal }) => searchVisitors(eventId, search, signal),
		placeholderData: keepPreviousData,
	});
};

// Up to five members whose name or Discord name holds what was typed, leaving out one member: "Met wie" in the dialog
// "Koppeling toevoegen" leaves out the member of the dossier itself. A search of fewer than two letters finds nobody.
const searchMembers = async (search: string, exceptId: number, signal: AbortSignal) => {
	if (search.length < MIN_SEARCH_LENGTH) {
		return [];
	}

	const { data } = await selectLinkedMembers()
		.or(buildMemberNameFilter(search))
		.neq('id', exceptId)
		.order('discord_name')
		.limit(FOUND_LIMIT)
		.abortSignal(signal)
		.throwOnError();

	return data.map(toLinkedMember);
};

// The members found, shaped as a dossier shows the other member of a link. What was typed is cleaned before it goes
// into the key; while the next search loads, the dialog keeps the members it showed, so the choices do not flicker
// away.
export const linkedMemberSearchQuery = (query: string, exceptId: number) => {
	const search = cleanSearch(query);

	return queryOptions({
		queryKey: ['members', 'search', search, exceptId],
		queryFn: ({ signal }) => searchMembers(search, exceptId, signal),
		placeholderData: keepPreviousData,
	});
};
