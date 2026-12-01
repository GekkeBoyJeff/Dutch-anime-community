---
name: designing-components
description: Keeps every component in src/materials (basics, components, contentBlocks, dashboard, forms, structures) to the one job its name promises. Use when creating, changing, reviewing or slimming down a component; when adding a prop, variant, default text, fallback or story; or when the user says component, basic, contentblok, props, story, "over-engineered", "betekenis", "doet te veel", "hoort daar niet", or names one (Media, Card, Modal, PageHeader, NumberField …).
paths:
  - src/materials/**
---

# Designing components

A component here is one job with a name. Many grew far beyond that job: Media was meant to be a figure that shows an
image or a video (with a poster when it does not autoplay), and it collected an Amelia picture per colour for events
without a photo, a video name and length, a credit line, a logo mode and a ratio system. The owner's words: *"find
meaning in what they want and need, not just randomly add things where they don't belong."*

The fix is one question, asked before every prop, variant, default or fallback:
**does this serve the job the name promises, and does some consumer actually need it?**

## The rules

1. **Say the meaning first, in one sentence: "<Name> is …".** If that sentence needs "and" twice, the component does
   more than one job. Split it, or move the extra to the consumer that wanted it.
2. **Data is leading.** A prop says what to show (an icon name, a text, a url, a media), never a yes/no that makes the
   component pick a fixed value it hides (`hasArrow` → `icon="arrow-right"`: "een link heeft een icon dat toevallig een
   arrow is"). Ask of every boolean: is this a state (`open`, `disabled`), a layout choice (`isDrawer`), or hidden data?
   Hidden data becomes the data itself.
3. **A prop belongs when it serves that job and a consumer passes it.**
   - A wish of one consumer is solved in that consumer: it picks the value and passes plain data. It does not become a
     new prop or variant here.
   - Example: the "event without a photo" picture is chosen by the event card or the loader and passed as a plain `src`.
4. **No domain knowledge in basics**: DAC, Amelia, events, ranks, Dutch copy, Supabase. A component that *is* a domain
   thing may carry it (MemberCard, Roster, WarnStatus, DashboardMenu).
5. **The page loads, the component shows.**
   - A component gets the thing it shows as one prop (`event`, `cost`), plus a few choices, plus `onX` for what the
     page saves.
   - It never takes an id to load data itself, and never calls Supabase. Then its story works with plain data.
6. **Controlled only**: `open` + `onOpenChange`, `value` + `onValueChange`. Do not add a second uncontrolled way
   (`defaultOpen`, `defaultValue`), and do not declare `ref` unless a consumer passes one.
7. **Fixed Dutch words live in the code, not in props.** A label prop with a default that nobody overrides
   (`closeLabel`, `retryLabel`, `translations`) is a prop for a need that does not exist.
8. **Every component has a story**, also every new or moved one. A story shows what the component *is*. Everything
   that changes through props is tried with the controls, so it does not need a story of its own.
   - `args` are the props. No `render`, no decorators, no wrapper `<div>`, no `style`, no JSX in args.
   - The one exception: a component whose job is to hold other components (Section, Container, Columns, Column, Card,
     Form, Field, FieldSet, Swiper) takes them as `children`. Its story puts a few in with `render`; every other prop
     still comes from `args`.
   - An environment comes from a parameter plus the shared `withSetting` decorator in `.storybook/preview.tsx`.
   - Write `Default`, plus one story for each variant that looks really different (a card layout next to a row
     layout).
   - **No theme stories**: no `Dark`, `Light`, `OnDark` or `isDarkTheme`, and no `colorset` args. Storybook has its own
     colorset switch for that.
   - **No state stories**: no `Hover`, `Active`, `Focus`, `Disabled`, `Empty`, `Loading`, `Error`, `Open` or
     `ReadOnly`. You see hover and active by using the component. The other states are a prop you switch in the
     controls.
9. **Basics stay when their definition is good** (VisuallyHidden, Divider, Shortcut, Skeleton). They get trimmed to
   that definition. A component that only adds styling to *another component* is not a component: its consumer styles
   it.
10. **Unused is a signal, not an automatic delete.** It usually means something was forgotten during development. Never
   remove a component on your own. The owner decides per item: remove, keep, or use it where it was meant to be.

## Before adding a prop, variant, default or fallback

1. Write the meaning sentence. Does the new thing fit in it without a new "and"?
2. Who passes it? Name the consumer. If only one consumer needs it, solve it there.
3. Is it a value or a decision? A value comes in as a prop. A decision about *what to show* (which picture when there is
   none, which word for a kind) belongs to the caller or the loader.
4. Could it be plain CSS from the consumer? Placement, spacing and size per screen width belong in the consumer's scss,
   or in a CSS custom property the component reads (`--media-radius`, `--media-block-size`). A picture's size, shape
   and crop point per screen width are the exception: they are props on Media (`size`, `ratio`, `crop`), set by the
   component that draws the Media: they tell the browser which width of the photo to load.
5. Does the story show it with plain data? If you cannot write that story, the design is wrong.

## Smells and what to do

| Smell | Do this |
| --- | --- |
| a prop no consumer passes (check spreads and stored page data too) | remove it |
| a variant only one consumer uses | the consumer styles it, or it is its own component |
| several components behind one `variant` (PageHeader had a contact form and house rules inside) | separate components |
| a domain map inside a generic component (`KIND_LABELS`, Amelia per colour) | the caller passes the word or the picture |
| a second link prop that always equals the first (`signUpUrl` = `href`) | keep one |
| the same thing built twice (Drawer = Modal with other CSS; PhotoCard = ActivityCard) | merge, with one boolean for the difference |
| a field component with its own label/hint/error system next to Field (NumberField) | let Field do it |
| `{...storedObject}` spread onto something that renders a DOM element | pass named props (`value`, `url`): a stored object could carry `dangerouslySetInnerHTML` |
| a component with one consumer that is only markup (List in EventHighlights, Category in MoneyList) | ask the owner; the markup can move to that consumer |
| links called `href` here and `url` there | `url`, like Link, Button and Interactive |

## How to measure use

- Consumers: `grep -rn "materials/<tier>/<Name>/<Name>'" src --include='*.tsx' | grep -v stories`.
- Props passed: read each consumer's JSX. Then follow every `{...spread}` back to the data that fills it: loaders in
  `src/app`, and for content blocks the stored pages (test project) and the editor fields.
- Content blocks get their props from stored pages, not from JSX. Check what the editor offers and what pages set before
  calling a block prop unused.

## Props type

- `export type <Name>Props` in `<Name>.tsx`, a plain `type`.
- One comment line per prop: what it does, and its default.
- General words (`title`, `value`, `items`, `url`), not domain words (`expenseAmount`, `rank`).
- The same thing has the same name in every component: the list a component shows is always `items` (`items?:
  HouseRule[]`, not `rules`). The full list of shared names is in the writing-readable-code skill.
- A shape another component reuses (`MediaProps`) lives in the component that owns it.

## Worked example: Media

**Meaning:** every picture or video on the site and in the dashboard: a `<figure>` with one picture or one video, in a
frame whose shape you give it, or at its own size without a frame (`variant="plain"`, for a logo or an illustration). A
video shows its poster (the picture until it plays) and either autoplays, muted, or waits for the play button.

**Every image goes through Media; never write a bare `<img>` elsewhere.** The owner made Media so that loading, `alt`,
sizes and later optimisation live in one place. Phase 5a once replaced 24 plain Media with bare `<img>` "because a logo is
not media in a frame"; the owner rejected that: "waarom denk je dat ik een media component maak? voor de sier?". ESLint's
`@next/next/no-img-element` stays on, so `npm run check` fails on a bare `<img>` outside Media.

| Was in Media | Belongs? | Now |
| --- | --- | --- |
| `fallback`, Amelia per colour, TV icon | no: "what to show for an event without a photo" is DAC knowledge | a small `PhotoPlaceholder` component; the caller renders `media ? <Media/> : <PhotoPlaceholder/>` |
| `title`, `length`, `credit` | no; nobody used them | gone |
| `variant: 'plain'` for logos | yes: a logo is a picture, and every picture goes through Media | kept (it was wrongly removed once; see above) |
| named ratios, a per-width object | yes, since 29 Nov: the build cuts each picture to its size and shape | `size`, `ratio` (`'16by10'`) and `crop`, each one value or one per screen width, set by the component that draws the Media; a content block passes none |
| YouTube/Vimeo/TikTok/Wistia embeds | not in the definition | gone |
| `type`, `src`, `alt`, `poster`, `autoplay`, `crop`, `mode`, `caption`, `eager` | yes | kept |
| `width`/`height` | no: the file's size says nothing about how large it is shown | gone; `size` and `ratio` give the width and height |

19 props became 13. The rule it teaches is the general one: when a component grows a prop, first ask whose need it is.

## Done when

- The meaning sentence is the component's header comment, and every prop fits in it.
- Every prop is passed by some consumer, or is data from stored pages or a loader.
- The story shows it with data only.
- `npm run check` is clean, and every page that uses it was looked at in the dev server.
