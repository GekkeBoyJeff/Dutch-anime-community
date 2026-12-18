---
paths:
  - src/materials/**
  - src/modules/*/pages/**
  - src/modules/*/components/**
---

# Components

A component is one job with a name. Before every prop, variant, default or fallback, ask: **does this serve the job
the name promises, and does some consumer actually need it?** A component that answers yes to everything grows into
five jobs nobody can follow (Media did; see "Media, the worked example" at the bottom).

## The rules

1. **Meaning first, in one sentence: "<Name> is …".** That sentence is the header comment. If it needs "and" twice,
   the component does more than one job: split it, or move the extra to the consumer that wanted it.
2. **Data is leading.** A prop says what to show (an icon name, a text, a url, a media), never a yes/no that makes the
   component pick a value it hides: a link has an icon that happens to be an arrow, so `icon="arrow-right"`, never
   `hasArrow`. Ask of every boolean: is it a state (`open`, `disabled`), a layout choice (`isDrawer`), or hidden data?
   Hidden data becomes the data itself.
3. **A prop belongs when it serves the job and a consumer passes it.** A wish of one consumer is solved in that
   consumer, which picks the value and passes plain data. The picture for an event without a photo is chosen by the
   event card or its loader and passed as a plain `src`.
4. **No domain knowledge in basics**: DAC, Amelia, events, ranks, Dutch copy, Supabase. A component that *is* a domain
   thing may carry it (MemberCard, Roster, WarnStatus, DashboardMenu).
5. **The page loads, the component shows.** A component in a tier (`basics`, `components`, `forms`, `structures`,
   `contentBlocks`, `dashboard/<Name>`) gets the thing it shows as one prop (`event`, `cost`), a few choices, and `onX`
   for what the page saves. It never takes an id to load data, and never calls Supabase, so its story works with plain
   data. A page or part of one subject (`dashboard/<subject>/`, `site/`) may read a query and call a save from
   `src/data` (`placing-code.md`), never Supabase itself; its story answers its requests with Mock Service Worker (below).
6. **Controlled only:** `open` + `onOpenChange`, `value` + `onValueChange`. No second, uncontrolled way
   (`defaultOpen`), and no `ref` unless a consumer passes one. A menu that opens only from its own trigger may leave
   `open` out, because Base UI keeps it; a page that opens or closes it itself passes both. Modal has no trigger of its
   own: the page opens it by setting `open`, so it reports only a close, as `onClose`, and so does every dialog built
   on it. A dialog that also draws the button that opens it follows the menu: `open` + `onOpenChange` when the page
   closes it too, neither when it keeps them itself (DeleteAccount, DownloadOwnData).
7. **Fixed Dutch words live in the code**, not in props. A label prop with a default nobody overrides (`closeLabel`,
   `translations`) serves a need that does not exist.
8. **Content comes in as data, never as markup.** A text is a string (`title`, `text`, `value`), a link
   `{ value, url }`, a picture `media`, a list `items`; the component draws the element, its heading level and its
   classes itself, so every card has the same head. A prop is therefore never typed `ReactNode` or `ReactElement`:
   `header={<h2 className="title is-h4">Te doen</h2>}` is `title="Te doen"`. Rich text is data too: a string with
   simple HTML (an editor's text, a title with a `<br>`), which the component shows through Content (running text) or
   Title (a heading), the two places that clean and render HTML. A mail that came in is the third: MailHtml shows it in
   its own layout, in a sandboxed frame where no script can run, its HTML cleaned once by mail-sync when it is stored.
   The exception is a component whose job is to hold other components (Section, Container, Columns, Column, Stack, Card,
   Form, Field, FieldSet, Swiper, Modal, Popover, PrintSheet, DashboardPanel, TimelineItem): it takes them as
   `children`, its only prop that takes markup, so it can hold whatever a page puts in it. Menu and Popover take the one element that opens
   them, because Base UI gives that element the popup's behaviour: Menu as `children`, because it holds no markup of its
   own; Popover as `trigger`, because its `children` are the fields it holds, as Modal's are.
   CameraScreen holds what its camera shows, and Viewfinder what stands under its frame while the camera is off.
   A frame that draws its content from a query's data (DashboardPage, QueryContent) takes it as
   `children: (data) => ReactNode`; a hero page's frame (DashboardPage with the header's look `hero`) also takes what
   stands on the page colour under that header as a second `heroContent: (data) => ReactNode`; DashboardPage without a
   query takes the page as plain `children` (`dashboard-pages.md`, "One query per frame").
9. **Every picture or video goes through Media**, a logo too (`variant="plain"`), so loading, `alt`, sizes and any later
   optimisation live in one place. Never a bare `<img>`: ESLint (`no-img-element`) fails on it. The component that draws
   a Media sets its `size`, `ratio` and `crop`, because they tell the browser which width of the photo to load.
10. **Every link or button goes through Button, Link or Interactive**, never a bare `<a>` or `<button>`, so focus,
    hover, disabled and the `url` prop work the same everywhere. Rich text from the editor, and a mail in MailHtml, are
    the exception.
11. **Every heading, and every text with a heading's look, goes through Title** (`<Title value="Te doen" size={4}
    element="h2" />`), never a hand-written `className="title is-h4"`, so how big it looks and which element it is are
    chosen the same way everywhere. Text from outside the team goes in as `text`, shown exactly as typed; only the
    editor's text is `value`, which may hold a little HTML that Title cleans. Only a heading that holds more than its
    text (a link, a count, a caption in its own span) or is itself a field keeps its own element with those classes.
    Rich text from the editor holds its own headings.
12. **A basic with a good definition stays** (VisuallyHidden, Divider, Shortcut, Skeleton), trimmed to that definition.
    A component that only adds styling to another component is not a component: its consumer styles it.
13. **Unused is a signal, not an automatic delete.** It usually means something was forgotten. Never remove a component
    on your own: the owner decides per item to remove it, keep it, or use it where it was meant to be.
14. **What shows in many places is drawn once.** Every row of a list goes through ListItem (a face, an icon or a time, a
    title with a line under it, and what stands at its end), every icon or number on a coloured square or circle through
    IconMark, every message that stays in the page through Alert, every person, address or filter in a small pill
    through Chip, and every moment on a line through time through TimelineItem; never drawn by hand, so they are as
    high, as large and as easy to press everywhere. A row with a field in it is a part of a form.

## Before adding a prop, variant, default or fallback

1. Does it fit the meaning sentence without a new "and"?
2. Who passes it? Name the consumer. Only one consumer needs it: solve it there.
3. Is it a value or a decision? A value comes in as a prop. A decision about *what* to show (which picture when there is
   none, which word for a kind) belongs to the caller or the loader.
4. Could it be plain CSS from the consumer? Placement, spacing and size belong in the consumer's stylesheet, through the
   component's root class nested in its own classes (`.card .card-photo .media`) or a custom property the component
   reads (`--media-radius`). Only Media's `size`, `ratio` and `crop` are props, because they decide which file is
   loaded.
5. Can a story show it with plain data? If not, the design is wrong.

## Smells

| Smell | Do this |
| --- | --- |
| a prop no consumer passes (check spreads and stored page data too) | remove it |
| a prop that takes markup (`header`, `image`, `content` typed `ReactNode` or `ReactElement`; a `trigger` outside Popover) | the data itself (`title`, `link`, `media`); `children` only where rule 8 allows it |
| a variant only one consumer uses | the consumer styles it, or it is a component of its own |
| several components behind one `variant` (a header with a contact form and house rules inside) | separate components |
| a domain map inside a generic component (`KIND_LABELS`, Amelia per colour) | the caller passes the word or the picture |
| a second link prop that always equals the first (`signUpUrl` = `href`) | keep one |
| the same thing built twice (a Drawer that is a Modal with other CSS) | merge, with one boolean for the difference |
| a field with its own label, hint and error next to Field | let Field do it |
| `{...storedObject}` spread onto something that renders a DOM element | pass named props (`value`, `url`): a stored object could carry `dangerouslySetInnerHTML` |
| a component with one consumer that is only markup | ask the owner; the markup can move to that consumer |

**Before calling a prop or component unused, measure it** in all three places a value comes from: its consumers in code
(`grep -rn "materials/<tier>/<Name>/<Name>'" src --include='*.tsx' | grep -v stories`), the props they pass (follow every
`{...spread}` back to its loader), and for a content block the editor file and the stored pages of the test project.
knip finds unused files and exports, not an unused prop.

## Files and props type

- One folder per component in `src/materials/<tier>/<Name>/`, or `src/materials/dashboard/<subject>/<Name>/` and
  `src/materials/site/<Name>/` for a subject's pages and parts: `<Name>.tsx`, `<Name>.scss`, `<Name>.stories.tsx`.
  Every component has a story. The component does not import its stylesheet (`scss.md`, "Where a stylesheet is
  loaded"); the story of a screen of the site does, as its route does.
- `export type <Name>Props` in `<Name>.tsx`, a plain `type`, one comment line per prop: what it does, and its default.
- General words, and the same name for the same thing in every component (`readable-code.md`).
- A shape another component reuses (`IconName`, `MediaProps`, `Colorset`), or a small rule about it (`hasOwnName` in
  MemberCard), lives in the component that owns it; import it from there.

## Stories

A story shows what the component *is*; everything that changes through props is tried with the controls.
- `args` are the props: no `render`, no decorators, no wrapper `<div>`, no `style`, no JSX in args. A component that
  takes `children` (rule 8) is the exception: its story puts a few in with `render`, and Popover's `trigger`, and every
  other prop still comes from `args`.
- An environment (on a photo, on a dark surface) comes from a parameter and the shared `withSetting` decorator in
  `.storybook/preview.tsx`; a new environment goes there, never in a story. A story of something that draws a whole
  dashboard page (it brings its own white panel, DashboardPanel) or a header on the page colour stands where the
  dashboard's frame puts a page, `dashboardFrame: true`, instead of in a section of the site's frame.
- `Default`, plus one story for each variant that looks really different (a card layout next to a row layout).
- No theme stories (`Dark`, `Light`, `OnDark`, `isDarkTheme`, a `colorset` arg): Storybook has its own colorset switch.
- No state stories (`Hover`, `Active`, `Focus`, `Disabled`, `Empty`, `Loading`, `Error`, `Open`, `ReadOnly`). You see
  hover and active by using it; the rest is a prop in the controls.
- **A component that reads a query of its own** (a page, a part such as `MemberList`) gets its data from Mock Service
  Worker: the story lists the requests its part makes and answers them with rows in the shape the table or function
  gives them, `parameters: { dashboard: true, msw: [http.get('*/rest/v1/members', () => HttpResponse.json(MEMBERS))] }`
  (`http` and `HttpResponse` from `msw/http`; every story has a query cache of its own, `dashboard: true` gives it the
  dashboard, `dashboard: 'web-developer'` the same as a web developer, `dashboard: 'member'` a member's without an
  internal role). It has one story per state its page draws
  (loaded, empty, missing, failed), the one exception to "no state stories": a request the story does not answer is
  refused, and that is the failed state. A story that clicks a save answers that request too; Storybook's Supabase address does not exist, so
  nothing reaches the test project. Its meta also sets `docs: { story: { inline: false, height: '…' } }`: on the Docs
  page each story then runs in a frame of its own, with its own answers, instead of every story showing the last one's.

## Loading and movement

How a screen waits and moves is built once, where every page or picture already passes through: `DashboardPage` (the
wait before a page's data is there, the page entering, and the move from one page to the next), `Media` (a picture
fading in once it has loaded), `Avatar` (a face drawn at once from the cache), `Link`/`Interactive` (fetching a page's
data ahead when the pointer rests on it or a finger touches it) and `Viewfinder` (a camera: its frame and the text under
it entering, the frame opening from the small, dim frame of a camera that is off and breathing with a spinner while the
camera starts, and the live picture fading in, as the spinner fades out, once it has played a moment without changing
size: a stream, which Media does not show). The other entering movements are those of "Kaart scannen" (`BadgeScanPage`):
the bar that slides in over the top of the frame after a scan and fades out a few seconds later, so the scanner's answer is
noticed without the frame moving, and its tabs rising in once its camera is on; in `ToolBar`, each of the bar's own
round buttons fades and grows in when it is drawn; and the tab bar at the bottom (`DashboardMenu`), whose card grows
upward when the open page's header puts its buttons in it (`DashboardHeader`, through a portal) and shrinks back
without them, the buttons fading and rising in as it grows; a main button of its own width (`isWide: false`) floats at
the right above the tabs instead, without the card (`data-floating`). No
other component shows its own spinner, skeleton or entering movement for these. The search (⌘K, `DashboardSearch`)
shows a spinner with "Zoeken…" while what was typed is looked up, in place of the results of the text typed before.
A dashboard page enters as a wave in reading order. DashboardPage sets the entrance on its root (`--enter-animation`,
and `--enter-step`, 40 ms, only when the system allows motion) and, with the mixin `children-enter-in-turn`, passes it
to its sections and to what the Columns, Column and Stack in the page hold.
A card's turn (`--enter-turn`) is its section's place plus its cell's
place plus its own place, up to the eighth, so cards in neighbouring cells can share a turn. Each layout piece copies
its own turn to `--<name>-enter-turn` for its children to add to, because a custom property cannot be computed from
itself; so never place a Stack after another child inside a Stack (its turns would fall back to 0). A layout piece
never moves itself (`animation: none`), so no fade is doubled. The entrance stops at what enters (`--enter-animation`
does not inherit), so nothing inside a card or in a dialog moves, and its rule has no weight (`:where`), so a
component's own animation, such as a skeleton's shimmer, wins. A list enters as one, and `animateListRows` moves its
rows after that.
The move from one dashboard page to the next is the page transition. A link of the dashboard (Interactive's
`onNavigate`) hands its navigation to `usePageTransition`, which the dashboard's layout provides; all of its CSS is in
`DashboardPage.scss`. The page on screen leaves as a picture (`document.startViewTransition`; React's
`<ViewTransition>` does not start one here); the new page is the real page underneath, and its wave waits
`--enter-delay`, with its header fading in. How the old page leaves follows the kind of move (`getPageTransition`, from
the map of modules): to another module, or into or out of a detail, it fades out quickly; to a page beside it in the
same module it also slides aside while the new cards come from the other side (`--dashboard-page-leave-to` and
`--dashboard-page-enter-from`), and below the desktop width, where the header shows the module's tabs, the header stands
still and only the tab's marker slides (Tabs' `--tabs-marker-name`). Into a detail, the row or card of the tapped link
grows into the detail's header, and its face or photo flies into the header's; out of it, the header shrinks into the
row whose link opens that detail; when there is no such pair, both fade with their pages (usePageTransition says when).
No list or page says anything about it: a row or card that opens a detail is a stretched link (an absolutely placed
`::after` over a placed box) or the link itself, with at most one Avatar or Media. Nothing else is in the picture: the root has no picture of its
own (`view-transition-name: none`) and the overlay lets taps through, so the menu and the bars can be tapped
throughout. The tab bar at the bottom (on a phone and a tablet), with the page's buttons in its card or floating above
it, and the toasts are named in their own stylesheets and held still above the leaving page; like the new page, they cannot be tapped while the transition runs, which ends at the latest
when the new page is shown or after `UPDATE_TIMEOUT_MS` (usePageTransition), whichever comes first. There is no
transition for a part of a detail (`&deel=`), a link in a dialog or a menu (the search, the notifications), the
browser's back and forward, a full-screen tool, under "reduce motion" or without view transitions in the browser: the
new page then appears at once with its wave. DashboardPage's own root has no box (`display: contents`), so it cannot be
taken as a picture: its head is one, and of the page under it the panel, or beside a page of the same module what stands
in the panel, so the white stays.
A button that saves shows Button's spinner while it saves (`isPending`; a dialog's main button `isConfirmPending`),
never a disabled look.
A control's feedback (a press, a toggle, a popup opening and closing, a toast, the marker of the chosen item, a row that
enters, leaves or moves) is built once, in the shared component that draws that control; a page adds none of its own.
Movement uses only `opacity` and the transform properties (`transform`, `translate`, `scale`, `rotate`), never a
property that moves other content, and stops under `prefers-reduced-motion`; movement made in JavaScript respects it
too. A marker that CSS anchor positioning places on the chosen item (SegmentedControl, Tabs, the tab bar at the bottom in
DashboardMenu) moves by its inset, which the anchor sets; it is absolutely placed, so it moves nothing else. For rows that leave or move, which CSS cannot
animate, the owner allowed the small library `@formkit/auto-animate`, through one function, `animateListRows`
(`src/lib`), on the element whose direct children are the rows, and on one level of a list only: the level whose rows
come and go (in EventList the events of a month, or on a phone the days, not both), because each list it is on keeps
measuring its rows. Besides fading and sliding the rows, it eases the list's own height while rows come and go,
so what stands below follows instead of jumping.

## Done when

The meaning sentence is the header comment and every prop fits in it; every prop is passed by a consumer or comes from
stored pages or a loader; the story shows it with data only; `npm run check` is clean and every page that uses it was
looked at.

## Media, the worked example

Media is every picture or video: a `<figure>` with one picture or video, in a frame whose shape you give it, or at its
own size without a frame (`variant="plain"`, a logo or an illustration). It had collected an Amelia picture per colour,
a video name and length, a credit line and embeds. Asking "whose need is this?" per prop took it from 19 props to 13:
- the picture for an event without a photo became a small PhotoPlaceholder that the caller chooses
  (`media?.src ? <Media/> : <PhotoPlaceholder/>`): that is DAC knowledge;
- `title`, `length`, `credit` and the YouTube, Vimeo, TikTok and Wistia embeds went: nobody used them, or they were not
  in its meaning;
- `width` and `height` went: the file's size says nothing about how large it is shown, so `size` and `ratio` say it;
- `size`, `ratio` and `crop` stayed, set by the component that draws the Media, because the build cuts each picture to
  its size and shape;
- `variant="plain"` stayed: a logo is a picture too. Replacing Media with a bare `<img>` "because a logo is not media in
  a frame" once had to be undone in 24 places, which is why ESLint's `no-img-element` stays on.
