// What: the structured data (schema.org, written as JSON-LD) of the public site: DAC as an organisation, the site
// itself, a news post, an event and a page's breadcrumb trail, each as a plain object, and the graph a page puts them in.
// Why: search engines read a page better when it says what it is; Google uses the organisation and the site for the
// name and logo in its results, a post for its title, image and date, and the trail for the path above a result. Every
// node refers to DAC by one @id, so there is one organisation, not one per page. Only what the page itself shows goes
// in (search engines punish markup that does not match the page).
// Use: <JsonLd data={buildGraph([buildOrganization(socials), buildWebSite()])} />

import { buildSiteUrl, SITE_NAME, SITE_SHORT_NAME } from '@/lib/buildSiteUrl';
import type { Crumb } from '@/materials/basics/Breadcrumb/Breadcrumb';

// One schema.org object, as JSON-LD writes it.
export type StructuredDataNode = Record<string, unknown>;

// What an event is, as its page shows it.
export type StructuredEvent = {
	path: string;
	name: string;
	description?: string;
	startsAt: Date;
	endsAt?: Date;
	// Online events have no place of their own: Discord.
	isOnline: boolean;
	place?: string;
	// A photo in Supabase's storage, or one of the site's own in /media; written out as a full address either way.
	imageUrl?: string;
	// Free to come, on DAC's own page: the offer then says a price of 0. A contribution is free text, not an amount, and
	// a con sells its tickets on its own site, so neither gets an offer.
	isFree: boolean;
	// DAC organises meetups and online evenings; at a con it only has a stand.
	isOrganisedByDac: boolean;
};

// What a news post is, as its page shows it.
export type StructuredPost = {
	path: string;
	headline: string;
	publishedAt: string;
	updatedAt: string;
	imageUrl?: string;
	// The partner of a paid partnership, shown on the page as "Samenwerking".
	sponsorName?: string;
};

// The one id of DAC as an organisation, which every other node points at.
const getOrganizationId = (): string => `${buildSiteUrl('/')}#organization`;

// DAC where another node names it (a post's author and publisher, an event's organiser): its id with its name and
// address, because only Home holds the whole organisation and a page is read on its own.
const buildOrganizationReference = (): StructuredDataNode => ({
	'@type': 'Organization',
	'@id': getOrganizationId(),
	name: SITE_NAME,
	url: buildSiteUrl('/'),
});

// DAC as an organisation: its names, its address, its logo, what it is, and its profiles elsewhere (the footer's
// social links).
export const buildOrganization = (profileUrls: string[]): StructuredDataNode => ({
	'@type': 'Organization',
	'@id': getOrganizationId(),
	name: SITE_NAME,
	alternateName: SITE_SHORT_NAME,
	url: buildSiteUrl('/'),
	logo: buildSiteUrl('/icon-512.png'),
	description: 'De Nederlandse anime-community: online avonden, meetups en samen naar de cons.',
	sameAs: profileUrls,
});

// The site itself, for the site's name in search results.
export const buildWebSite = (): StructuredDataNode => ({
	'@type': 'WebSite',
	'@id': `${buildSiteUrl('/')}#website`,
	name: SITE_NAME,
	alternateName: SITE_SHORT_NAME,
	url: buildSiteUrl('/'),
	inLanguage: 'nl-NL',
	publisher: buildOrganizationReference(),
});

// A news post: its headline, date and image, written and published by DAC, which has no pages per writer; a paid
// partnership names its partner.
export const buildNewsArticle = (post: StructuredPost): StructuredDataNode => ({
	'@type': 'NewsArticle',
	headline: post.headline,
	url: buildSiteUrl(post.path),
	mainEntityOfPage: buildSiteUrl(post.path),
	datePublished: post.publishedAt,
	dateModified: post.updatedAt,
	image: post.imageUrl ? [buildSiteUrl(post.imageUrl)] : undefined,
	author: buildOrganizationReference(),
	publisher: buildOrganizationReference(),
	sponsor: post.sponsorName
		? {
			'@type': 'Organization',
			name: post.sponsorName,
		}
		: undefined,
	inLanguage: 'nl-NL',
});

// Where an event happens: Discord for an online evening, otherwise the place its page names.
const buildEventLocation = (event: StructuredEvent): StructuredDataNode => {
	if (event.isOnline) {
		return {
			'@type': 'VirtualLocation',
			url: buildSiteUrl(event.path),
		};
	}

	return {
		'@type': 'Place',
		name: event.place,
		address: event.place,
	};
};

// An event: its name, times, place, image and whether it is free, organised by DAC unless it is a con.
export const buildEvent = (event: StructuredEvent): StructuredDataNode => ({
	'@type': 'Event',
	name: event.name,
	description: event.description,
	url: buildSiteUrl(event.path),
	startDate: event.startsAt.toISOString(),
	endDate: event.endsAt?.toISOString(),
	eventStatus: 'https://schema.org/EventScheduled',
	eventAttendanceMode: event.isOnline
		? 'https://schema.org/OnlineEventAttendanceMode'
		: 'https://schema.org/OfflineEventAttendanceMode',
	location: buildEventLocation(event),
	image: event.imageUrl ? [buildSiteUrl(event.imageUrl)] : undefined,
	offers: event.isFree
		? {
			'@type': 'Offer',
			price: 0,
			priceCurrency: 'EUR',
			url: buildSiteUrl(event.path),
		}
		: undefined,
	organizer: event.isOrganisedByDac ? buildOrganizationReference() : undefined,
});

// The trail a page shows above its title (Breadcrumb), from the top down. The last step, the page itself, has no
// address: search engines then take the address of the page that holds it.
export const buildBreadcrumbs = (items: Crumb[]): StructuredDataNode => ({
	'@type': 'BreadcrumbList',
	itemListElement: items.map((item, index) => ({
		'@type': 'ListItem',
		position: index + 1,
		name: item.value,
		item: item.url ? buildSiteUrl(item.url) : undefined,
	})),
});

// The nodes of one page together, as the one object its JSON-LD holds.
export const buildGraph = (nodes: StructuredDataNode[]): StructuredDataNode => ({
	'@context': 'https://schema.org',
	'@graph': nodes,
});
