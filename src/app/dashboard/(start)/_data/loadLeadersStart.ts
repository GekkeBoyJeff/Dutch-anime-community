// What: loads what "Start" shows the yakuza and the Oyabun above the events: the numbers of "Leden", the claims to pay,
// the new forms, the member's own things ("Van jou") and what members want according to the newest survey.
// Why: LeadersStart.tsx shows these blocks. Each part is only asked for with access to its module, so nobody waits for
// a request the database would refuse anyway; RLS still decides what each request returns.
// Use: const leaders = await loadLeadersStart(leadersAccess, events);

import { getStartOfWeek } from '@/lib/getStartOfWeek';
import type { LoadedEvent } from '@/lib/loadEvents';
import { loadMoneyEvents, loadMoneyPeople } from '@/lib/loadMoney';
import type { ClaimRow, MoneyPerson } from '@/lib/loadMoney';
import type { MessageTopic } from '@/lib/messageTopics';
import { getSupabase } from '@/lib/supabase';


// Which modules the member may open, from my_access().
export type LeadersAccess = {
	canOpenMembers: boolean;
	canOpenMoney: boolean;
	canOpenMessages: boolean;
	canOpenContent: boolean;
};

// A declaration waiting to be paid, with who asked for it and where it was for.
export type ClaimToPay = {
	claim: ClaimRow;
	person?: MoneyPerson;
	// The event it was for ("Dutch Comic Con winter"), or "Algemeen".
	group: string;
};

// A form from the site that is not read yet and still in the inbox.
export type NewForm = {
	id: number;
	name: string;
	message: string;
	topic: MessageTopic;
	created_at: string;
};

// One of the member's own things: a declaration on its way, or a coming event they host a part of.
export type OwnThing =
	| { kind: 'claim'; claim: ClaimRow }
	| { kind: 'host'; event: LoadedEvent; time: string };

// What members want: the first choice question of the newest sent survey, with its numbers.
export type MembersWish = {
	surveyId: number;
	surveyTitle: string;
	responses: number;
	choices: string[];
	counts: number[];
	answered: number;
	// The survey's first open question, for "Ideeën uit de enquête". Undefined when it has none.
	openQuestionId?: number;
};

export type LeadersStartData = {
	// "Leden": members in the server, how many joined this month, and the tickets opened this week.
	memberCount?: number;
	newMembersThisMonth?: number;
	ticketsThisWeek?: number;
	// "Geld": the declarations approved and waiting to be paid.
	claimsToPay?: ClaimToPay[];
	// "Berichten": the forms not read yet and not archived, newest first.
	newForms?: NewForm[];
	// "Van jou": the member's own declarations and the parts of the programme they host. Every leader gets these.
	ownThings: OwnThing[];
	// "Inhoud": what members want, from the newest survey. Undefined when no sent survey has a choice question.
	wish?: MembersWish;
};

// How many rows the lists on "Start" show; the rest is one click away.
export const LIST_LENGTH = 3;

// The first of this month, in the browser's time (Dutch time for the members).
const getStartOfMonth = (now: Date): Date => new Date(now.getFullYear(), now.getMonth(), 1);

// "Leden": three counts. head: true only counts, without reading the rows.
const loadMemberNumbers = async (now: Date) => {
	const supabase = getSupabase();
	const [members, newMembers, tickets] = await Promise.all([
		supabase.from('members').select('id', {
			count: 'exact',
			head: true,
		}).eq('in_server', true),
		supabase.from('members').select('id', {
			count: 'exact',
			head: true,
		}).eq('in_server', true).gte('created_at', getStartOfMonth(now).toISOString()),
		supabase.from('tickets').select('id', {
			count: 'exact',
			head: true,
		}).gte('opened_at', getStartOfWeek(now).toISOString()),
	]);

	if (members.error || newMembers.error || tickets.error) {
		throw members.error ?? newMembers.error ?? tickets.error;
	}

	return {
		memberCount: members.count ?? 0,
		newMembersThisMonth: newMembers.count ?? 0,
		ticketsThisWeek: tickets.count ?? 0,
	};
};

// "Geld": every approved declaration that waits to be paid, with its claimant and event.
const loadClaimsToPay = async (): Promise<ClaimToPay[]> => {
	const { data, error } = await getSupabase()
		.from('expense_claims')
		.select('*')
		.eq('status', 'approved')
		.order('submitted_at');

	if (error) {
		throw error;
	}

	const [people, events] = await Promise.all([
		loadMoneyPeople(data.map((claim) => claim.member_id)),
		loadMoneyEvents(),
	]);

	return data.map((claim) => ({
		claim,
		person: people.get(claim.member_id),
		group: (claim.event_id && events.get(claim.event_id)?.name) || 'Algemeen',
	}));
};

// "Berichten": the forms nobody read yet and nobody archived, newest first.
const loadNewForms = async (): Promise<NewForm[]> => {
	const { data, error } = await getSupabase()
		.from('form_messages')
		.select('id, name, message, topic, created_at')
		.is('read_at', null)
		.is('archived_at', null)
		.order('created_at', { ascending: false });

	if (error) {
		throw error;
	}

	return data;
};

// How long "Van jou" still shows a declaration after it was paid out: two weeks, as "Te doen" on a member's "Start".
const PAID_CLAIM_DAYS = 14;

// "Van jou": the member's declarations that are still on their way or were paid out lately, and the coming events where
// they host a part of the programme. A member reads their own declarations (RLS); the programme of a published event is
// for everyone.
const loadOwnThings = async (events: LoadedEvent[]): Promise<OwnThing[]> => {
	const supabase = getSupabase();
	const { data: { session } } = await supabase.auth.getSession();
	const own = await supabase.from('members').select('id').eq('auth_user_id', session?.user.id ?? '').maybeSingle();

	if (own.error) {
		throw own.error;
	}

	if (!own.data) {
		return [];
	}

	const ownMemberId = own.data.id;
	const paidSince = new Date(Date.now() - PAID_CLAIM_DAYS * 24 * 60 * 60 * 1000).toISOString();
	const [claims, hosting] = await Promise.all([
		supabase
			.from('expense_claims')
			.select('*')
			.eq('member_id', ownMemberId)
			.or(`status.in.(open,approved),paid_at.gte.${paidSince}`)
			.order('submitted_at'),
		supabase.from('programme_items').select('event_id, starts_at').eq('host_member_id', ownMemberId).order('starts_at'),
	]);

	if (claims.error || hosting.error) {
		throw claims.error ?? hosting.error;
	}

	const things: OwnThing[] = claims.data.map((claim) => ({
		kind: 'claim',
		claim,
	}));

	for (const item of hosting.data) {
		const event = events.find((loaded) => loaded.event.id === item.event_id);
		const isListed = things.some((thing) => thing.kind === 'host' && thing.event === event);

		if (event && !isListed) {
			things.push({
				kind: 'host',
				event,
				time: item.starts_at.slice(0, 5),
			});
		}
	}

	return things;
};

// How many of the newest sent surveys are looked at for a choice question.
const RECENT_SURVEYS = 10;

// "Inhoud": the first choice question of the newest sent survey that has one, with its numbers (survey_results gives
// them to anyone with access to Inhoud, without names). A survey with only scores and open questions is skipped.
const loadMembersWish = async (): Promise<MembersWish | undefined> => {
	const supabase = getSupabase();
	const surveys = await supabase
		.from('surveys')
		.select('id, title')
		.neq('status', 'draft')
		.order('sent_at', { ascending: false })
		.limit(RECENT_SURVEYS);

	if (surveys.error) {
		throw surveys.error;
	}

	const questions = await supabase
		.from('survey_questions')
		.select('*')
		.in('survey_id', surveys.data.map((survey) => survey.id))
		.order('position')
		.order('id');

	if (questions.error) {
		throw questions.error;
	}

	const isChoice = (kind: string) => kind === 'single' || kind === 'multiple';
	const survey = surveys.data.find((each) => questions.data.some((question) => question.survey_id === each.id && isChoice(question.kind)));
	const ownQuestions = questions.data.filter((question) => question.survey_id === survey?.id);
	const choiceQuestion = ownQuestions.find((question) => isChoice(question.kind));

	if (!survey || !choiceQuestion) {
		return undefined;
	}

	const results = await supabase.rpc('survey_results', { target_survey: survey.id });

	if (results.error) {
		throw results.error;
	}

	const numbers = results.data as {
		responses: number;
		questions: { id: number; answered: number; counts: number[] }[];
	};
	const choiceNumbers = numbers.questions.find((question) => question.id === choiceQuestion.id);

	return {
		surveyId: survey.id,
		surveyTitle: survey.title,
		responses: numbers.responses,
		choices: choiceQuestion.items,
		counts: choiceNumbers?.counts ?? [],
		answered: choiceNumbers?.answered ?? 0,
		openQuestionId: ownQuestions.find((question) => question.kind === 'open')?.id,
	};
};

// Loads the parts side by side; a part without access stays undefined.
export const loadLeadersStart = async (access: LeadersAccess, events: LoadedEvent[]): Promise<LeadersStartData> => {
	const now = new Date();
	const [memberNumbers, claimsToPay, newForms, ownThings, wish] = await Promise.all([
		access.canOpenMembers ? loadMemberNumbers(now) : undefined,
		access.canOpenMoney ? loadClaimsToPay() : undefined,
		access.canOpenMessages ? loadNewForms() : undefined,
		loadOwnThings(events),
		access.canOpenContent ? loadMembersWish() : undefined,
	]);

	return {
		...memberNumbers,
		claimsToPay,
		newForms,
		ownThings,
		wish,
	};
};
