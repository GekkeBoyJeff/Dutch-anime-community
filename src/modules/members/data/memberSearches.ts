// The member searches of the dashboard's dialogs. Each is its own query, because each reaches members the way its
// subject may: "Met wie" in a dossier's "Koppeling toevoegen" through Leden's own read of every member, also those
// without an account; "Wie" on "Beheer › Interne rollen" through the policy "Beheer reads every member"; "Welk lid" on
// "Geld › Inkomsten" through search_money_members(), which only Geld with edit access may call; and "Staff toevoegen"
// and the host of a programme part through search_hosts(), which answers only the event team. Neither Geld nor the
// event team may read the members table. "Zoek op gebruikersnaam" in "Kaart scannen" goes through search_visitors(),
// which answers only whoever may scan at that con today.
// Each hands TanStack Query's `signal` to its request, so the search for an older text stops once a newer one starts.

import { keepPreviousData, queryOptions } from '@tanstack/react-query';
import type { QueryKey } from '@tanstack/react-query';

import { getSupabase } from '@/data/supabase';
import type { Rank } from '@/data/viewer';
import { cleanSearch, MIN_SEARCH_LENGTH } from '@/lib/cleanSearch';
import { selectLinkedMembers, toLinkedMember } from '@/modules/members/data/dossier';

// The PostgREST filter that finds the members whose display name, Discord name or Discord handle holds a search: .or()
// with it. It cleans the search first (cleanSearch), so what was typed can never change the filter itself. "Leden" (the
// list, "Met wie" in a dossier), "Beheer › Interne rollen" ("Wie") and the dashboard search (⌘K) all use it, so the
// same letters find the same members.
export const buildMemberNameFilter = (search: string): string => {
	const cleanedSearch = cleanSearch(search);

	return `display_name.ilike.*${cleanedSearch}*,discord_name.ilike.*${cleanedSearch}*,discord_handle.ilike.*${cleanedSearch}*`;
};

// A member a search found.
export type FoundMember = {
	id: number;
	name: string;
	rank: Rank;
};

// How many people the search shows.
const FOUND_LIMIT = 5;

// One member search as a query. What was typed is cleaned before it goes into the key (buildKey), a search of fewer
// than two letters finds nobody without asking the database, and while the next search loads, the field keeps the
// people it showed, so the choices do not flicker away while you type.
const buildSearchQuery = <Found, Key extends QueryKey>(
	query: string,
	buildKey: (search: string) => Key,
	find: (search: string, signal: AbortSignal) => Promise<Found[]>,
) => {
	const search = cleanSearch(query);

	return queryOptions({
		queryKey: buildKey(search),
		queryFn: ({ signal }) => (search.length < MIN_SEARCH_LENGTH ? [] : find(search, signal)),
		placeholderData: keepPreviousData,
	});
};

// Up to five members with an account whose name, Discord name or handle holds what was typed: only a member with an
// account can sign in to use a role.
const searchMembersWithAccount = async (search: string, signal: AbortSignal): Promise<FoundMember[]> => {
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

// The members found for "Wie" in the dialog "Interne rol geven".
export const memberWithAccountSearchQuery = (query: string) => buildSearchQuery(
	query,
	(search) => ['members', 'with-account', search],
	searchMembersWithAccount,
);

// A member "Welk lid" found, with their Discord handle.
export type FoundMoneyMember = {
	id: number;
	name: string;
	handle: string;
	rank: Rank;
};

// Up to eight members with an account whose name or Discord handle holds what was typed, with their handle and rank.
const searchMoneyMembers = async (search: string, signal: AbortSignal): Promise<FoundMoneyMember[]> => {
	const { data } = await getSupabase().rpc('search_money_members', { search }, { get: true }).abortSignal(signal).throwOnError();

	return data.map((person) => ({
		id: person.member_id,
		name: person.name,
		handle: person.handle,
		rank: person.rank,
	}));
};

// The members found for "Welk lid" in the dialog "Ko-fi-naam koppelen".
export const moneyMemberSearchQuery = (query: string) => buildSearchQuery(
	query,
	(search) => ['members', 'money', search],
	searchMoneyMembers,
);

// Members to put in the staff or to host a part of the programme.
const searchHosts = async (search: string, signal: AbortSignal) => {
	const { data } = await getSupabase().rpc('search_hosts', { search }, { get: true }).abortSignal(signal).throwOnError();

	return data.map((member) => ({
		memberId: member.member_id,
		name: member.name,
		avatarUrl: member.avatar_url ?? undefined,
		handle: member.handle,
		rank: member.rank,
	}));
};

// The members found for the staff of a con and the host of a programme part.
export const hostSearchQuery = (query: string) => buildSearchQuery(
	query,
	(search) => ['members', 'hosts', search],
	searchHosts,
);

// Up to eight members of the server, with or without an account, whose name or Discord username holds what was typed,
// with their username, for "Iemand toevoegen" under "Met dank aan" in a thank-you post, through search_thanks_members(),
// which answers only Inhoud with edit access.
const searchThanksMembers = async (search: string, signal: AbortSignal) => {
	const { data } = await getSupabase().rpc('search_thanks_members', { search }, { get: true }).abortSignal(signal).throwOnError();

	return data.map((member) => ({
		memberId: member.member_id,
		name: member.name,
		handle: member.handle,
	}));
};

// The members found for "Iemand toevoegen" under "Met dank aan".
export const thanksMemberSearchQuery = (query: string) => buildSearchQuery(
	query,
	(search) => ['members', 'thanks', search],
	searchThanksMembers,
);

// Up to ten members with an account whose handle holds what was typed, with their name, handle and the photo on their
// card, for "Zoek een bezoeker" in "Kaart scannen", through search_visitors(), which answers only whoever may scan at
// that event today.
const searchVisitors = async (eventId: number, search: string, signal: AbortSignal) => {
	const { data } = await getSupabase().rpc('search_visitors', {
		target_event: eventId,
		search,
	}, { get: true }).abortSignal(signal).throwOnError();

	return data.map((member) => ({
		memberId: member.member_id,
		name: member.name,
		handle: member.handle,
		photoUrl: member.photo_url ?? undefined,
	}));
};

// The visitors found by their handle at the con of `eventId`.
export const visitorSearchQuery = (eventId: number, query: string) => buildSearchQuery(
	query,
	(search) => ['members', 'visitors', eventId, search],
	(search, signal) => searchVisitors(eventId, search, signal),
);

// Up to five members whose name or Discord name holds what was typed, leaving out one member: "Met wie" in the dialog
// "Koppeling toevoegen" leaves out the member of the dossier itself.
const searchMembers = async (search: string, exceptId: number, signal: AbortSignal) => {
	const { data } = await selectLinkedMembers()
		.or(buildMemberNameFilter(search))
		.neq('id', exceptId)
		.order('discord_name')
		.limit(FOUND_LIMIT)
		.abortSignal(signal)
		.throwOnError();

	return data.map(toLinkedMember);
};

// The members found, shaped as a dossier shows the other member of a link.
export const linkedMemberSearchQuery = (query: string, exceptId: number) => buildSearchQuery(
	query,
	(search) => ['members', 'search', search, exceptId],
	(search, signal) => searchMembers(search, exceptId, signal),
);
