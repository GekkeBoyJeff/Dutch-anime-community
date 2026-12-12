# Structured data (JSON-LD) and link previews for the site

**Status:** scope and questions settled by the owner on 12 December 2026 ("must + should", after the research in
`docs/context/JSONLD-ONDERZOEK-12-DEC.md` and a pass over every content block). Nothing is built.

## Why

Search engines, Bing's AI answers and chat apps read a page better when it says what it is. The site says none of it
today: no structured data, and no Open Graph tags, so a shared link has no image. Next.js recommends structured data as
a `<script type="application/ld+json">` in the page, with `<` escaped, because `JSON.stringify` does not
(`node_modules/next/dist/docs/01-app/02-guides/json-ld.md`).

## What the research found (sources in `docs/context/JSONLD-ONDERZOEK-12-DEC.md`)

- **Organization** and **WebSite** give the site name and logo in Google's results: must.
- **Open Graph** (`og:image`, `og:site_name`, title, description) drives link previews in WhatsApp and Discord, and
  Google reads it for the site name and the thumbnail: must.
- **Sponsored posts:** the visible label "Samenwerking" exists; `rel="sponsored"` on the partner's links is missing:
  must.
- **NewsArticle** per post: should. **BreadcrumbList**: should (desktop only since January 2025).
- **Event:** Google shows no event results in the Netherlands, and online-only events count nowhere since June 2025.
  Still worth marking up the event pages (correct, Bing uses it, ready when Google adds the Netherlands): should.
- **Not worth it:** FAQPage (Google stopped it for every site on 7 May 2026), ItemList carousels of events or posts
  (not supported for these), Person or ProfilePage (personal data, no benefit), Review for the "Citaten" block (a
  review of an organisation on its own site is "self-serving" and not eligible, and it has no rating).

## Every content block, checked

No block gets structured data of its own:
- the event blocks (EventDetail, EventGrid, EventListBlock, EventTimeline, WeeklyEventTabs): each event's own page has
  its `Event`; repeating it on a content page only duplicates it;
- FaqList and QuestionChat: FAQ results are gone;
- QuoteSwiper ("Citaten"): self-serving reviews, no rating;
- TeamGrid, MemberCardFan, SupporterList, SlidingRows: people, personal data;
- the photo and text blocks (Hero, CollageHeader, Gallery, PhotoCardGrid, PhotoTimeline, MediaGrid, MediaText,
  CardGrid, GroupedCards, NumberedList, PictureSteps, StatusTable, DownloadRows, TextWithContents, DonationPicker,
  ContactForm, PostGrid, PostOverview): no matching result type (HowTo for steps ended in 2023);
- PageHeader: has no breadcrumb trail. The `Breadcrumb` basic is used on every event page ("Agenda › the event", in
  EventDetail) and every post ("Nieuws", in Article), not on pages made in the page editor.

So the structured data comes per kind of page, not per block: no builder registry in `contentBlocks.ts`.

## Findability basics (the owner: "make DAC as findable as possible")

Checked on 12 December 2026: the site has no `sitemap.xml`, no `robots.txt` for live (the test deploy writes its own,
closed one), no canonical addresses, no `metadataBase`, and every page shares one description. In the same branch:
- `src/app/sitemap.ts` (Next.js writes `sitemap.xml` at build time): every content page, event and post, with its last
  change;
- `src/app/robots.ts`: everything open, with the sitemap's address (the test deploy keeps overwriting it with its
  closed one);
- `metadataBase` from the site's address, and `alternates.canonical` per page;
- a description per page: the page's own when it has one, else its first text, else the site's.
After the deploy to live, the owner registers the site in Google Search Console and Bing Webmaster Tools with the
sitemap.

## The design

- **One basic, `JsonLd`** (`src/materials/basics/JsonLd/`): writes one object as `<script type="application/ld+json">`
  with every `<` escaped; the only place that writes raw HTML for this.
- **Builders as plain functions** in `src/lib/structuredData/`: `buildOrganization` (a stable `@id`, so every node
  refers to one DAC; name, alternateName "DAC", url, logo, sameAs from Home's footer socials, description),
  `buildWebSite`, `buildNewsArticle`, `buildEvent`, `buildBreadcrumbs`.
- **Where:**
  - Home: `WebSite` and `Organization`; other pages refer to the organisation by its `@id`;
  - a post (`nieuws/[slug]`): `NewsArticle` (headline, dates, image, publisher by `@id`, `sponsor` for a paid
    partnership) and `BreadcrumbList` (Nieuws › the post);
  - an event (`events/[slug]`): `Event` from the event row (name, startDate and endDate as ISO, location as a `Place`
    or a `VirtualLocation` for an online event, image, description, `offers` with `price: 0` for a free event and the
    price for a paid one, `organizer` by `@id` only when DAC organises it, not for a con where DAC has a stand) and
    `BreadcrumbList` (Agenda › the event);
  - pages made in the page editor have no visible trail, so no `BreadcrumbList` (markup must match what a visitor
    sees); giving them a trail is a change of its own, for the owner to ask for.
- **Open Graph:** the root layout sets `metadataBase` and the site name; each route's `generateMetadata` adds its
  title, description and image (the event's or post's photo, else the page's first photo, else the logo).
- **`rel="sponsored"`:** on the partner's links of a paid partnership post.
- **Check:** the built HTML of Home, a post, an event and a page with a breadcrumb trail is parsed and run through the
  Schema Markup Validator and Google's Rich Results Test (the test site's HTML, since it stays out of search engines),
  and a shared test link shows its preview.

## Decided by the owner (12 December 2026)

1. **Scope:** must + should, as above; nothing per block; no editing of structured data in the page editor (it all
   follows what editors already fill in).
2. **Link preview without a photo of its own:** a card generated per page during the build, with the page's title on
   it (the logo and Amelia on the site's colour). Next.js's `opengraph-image` file convention makes such images at
   build time ("statically optimized"); the owner's other project chose pre-made cards in `public/` for its static
   host instead, so the first step of the build is a short check that `next build` with `output: 'export'` writes one
   card per page, event and post into `out/`. If it does not, a build script makes them with the same template.

## As built

- **The cards** are drawn by one route handler, `src/app/share-cards/[card]/route.tsx`, not by `opengraph-image`
  files: Next.js refuses an `opengraph-image` inside the optional catch-all `[[...slug]]`. Every address of the site
  gets a card (`loadSiteAddresses` in `livePage.ts`, which the sitemap reads as well); for a page, event or post with a
  photo of its own the card is that photo, cut to 1200 × 630 as a JPEG, because WhatsApp does not always show a WebP.
  next/og reads no WebP, so the route turns Amelia's photo into a PNG with sharp (already a dependency, for
  `npm run images`).
- **The builders** are one file, `src/lib/buildStructuredData.ts`, not a folder: one small family of functions.
- **A news post's author** is DAC, like its publisher: DAC has no pages per writer.
- **A con gets no offer.** A paid meetup gets one with its price once the event team gives its contribution an amount
  ("Bedrag" beside "Wat en hoe", `events.contribution_cents`); a contribution without an amount gets none. The same
  amount is the price visitors see ("€ 3,00 · aan de deur", `formatContribution`), so the two always match.
- **Description:** a page's own, else the site's. "Its first text" was left out: every page has a description.
- **The sitemap** gives a post the moment it was last saved; pages and events keep no date the signed-out build may
  read, so they get none.
- **Checked:** the Schema Markup Validator finds 0 errors and 0 warnings on Home, an online event, a con and a post.
  Google's Rich Results Test and a shared link's preview wait for the live site.
