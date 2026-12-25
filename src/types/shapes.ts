// The types of the shapes in src/materials that the data files read, so a data file takes no type from a component.

import type { MouseEvent, MouseEventHandler } from 'react';

import type { ICONS } from '@/materials/basics/Icon/Icon';
import type { ICON_MARK_TONES } from '@/materials/basics/IconMark/IconMark';
import type { LETTER_MARK_TONES } from '@/materials/basics/LetterMark/LetterMark';
import type { COLORSETS } from '@/materials/basics/Section/Section';

// One schema.org object, as JSON-LD writes it.
export type StructuredDataNode = Record<string, unknown>;

// One value for every screen width, or one per screen such as `{ default: x, desktop: y }`: x on a phone and a
// tablet, y on a desktop. `default` is the phone; each value holds from that width up, until a wider one sets another.
export type Responsive<Value> = Value | {
	default?: Value;
	tablet?: Value;
	desktop?: Value;
};

// One button in a row of actions, as plain data. It holds only what you write in content (no click
// handlers or class names), so it can come from a page's stored data.
export type Action = {
	// The button text.
	value: string;
	// Where the button links to. Without one the button stands there disabled: where it goes is not known yet.
	url?: string;
	// How the button looks. Defaults to the row's defaultVariant.
	variant?: ButtonVariant;
	// The link target, e.g. "_blank" to open a new tab.
	target?: string;
	// An icon after the text.
	icon?: IconName;
};

export type AvatarProps = {
	// The member's photo: in the dashboard their Discord photo, on the site the photo on their card. Defaults to none:
	// the letters of the name show, or Amelia without a name.
	src?: string;
	// The member's name, for the letters shown without a photo: 'Name Surname' shows "NS".
	name?: string;
	// What the photo shows, for screen readers. Usually empty, because the name stands next to it. Defaults to ''.
	alt?: string;
	// The diameter in pixels. Defaults to 40.
	size?: AvatarSize;
};

// The diameters an avatar comes in, in pixels: 24 in a dashboard row or table, 32 in a row of faces or a person
// chip, 40 in a list item or the user chip, 48 beside a name (who wrote a post), 64 on a profile.
export type AvatarSize = 24 | 32 | 40 | 48 | 64;

// A Button takes everything a clickable thing takes (url, disabled, onClick, ariaLabel, …) plus these.
export type ButtonProps = InteractiveProps & {
	// How the button looks (see ButtonVariant). Defaults to primary.
	variant?: ButtonVariant;
	// How tall the button is (see ButtonSize). Defaults to the frame's size (useButtonDefaults), else default.
	size?: ButtonSize;
	// Where the icon goes: start (before the text, as on a back button) or end. Defaults to the frame's side
	// (useButtonDefaults), else end. Name it only where a button differs from its frame.
	// A button with an icon and no `value` becomes a round icon button, which then needs an ariaLabel.
	iconPosition?: 'start' | 'end';
	// Stretches the button to the full width of its container. Defaults to false.
	isWide?: boolean;
};

// How tall a button is:
// default: 52 high, everywhere on the site.
// small: 46 high (an icon on its own 40), for a smaller spot of the site, such as the footer or a sign-in card, and every
// button with words in the dashboard (useButtonDefaults).
// compact: 36 high with small type and square corners, without lifting: for a narrow panel full of fields, such as the
// page editor's. Keyboard focus looks like the pointer on it.
export type ButtonSize = 'default' | 'small' | 'compact';

// How a button looks:
// primary: the one main action on a screen, in the colorset's action colour (yellow; dark on the yellow 'primary'
// colorset).
// secondary: a quieter action, a white control.
// tertiary: a firm action without the yellow, filled in the colour of the text with the surface's colour as its words:
// dark on a light surface, light on a dark one ("Kaart tonen").
// outline: only a line, for an action next to a more important one.
// outline-danger: the same line with red words, for a way out next to a more important action that throws something
// away ("Niet opslaan").
// outline-on-photo: a light line, only on top of a photo, beside a primary button.
// discord: sign in with Discord, the one place Discord's own colour is used.
// danger: an action that removes something for good.
// dashed: only a dashed line, for adding one more of something at the end of a list (a card, a line, a question).
// text: only its words, in the quieter text colour, small and without lifting, for a quiet action in a dense panel
// ("Inklappen"). It takes no size.
// text-danger: the same in red, for a quiet action that takes something away ("Weghalen").
// text-strong: only its words, in the colour of the text and semibold, for adding one more at the end of a list in a
// dense panel ("Regel", "Contact toevoegen"). It takes no size.
// text-underline: only its words, underlined, in the quieter text colour and at the size of the line it stands in, for
// clearing or putting back what is chosen ("Wissen", "Terugzetten"). It takes no size.
export type ButtonVariant =
	| 'primary'
	| 'secondary'
	| 'tertiary'
	| 'outline'
	| 'outline-danger'
	| 'outline-on-photo'
	| 'discord'
	| 'danger'
	| 'dashed'
	| 'text'
	| 'text-danger'
	| 'text-strong'
	| 'text-underline';

// The name of one icon in ICONS, such as 'search' or 'chevron-down'. A typo is a type error.
export type IconName = keyof typeof ICONS;

export type IconMarkProps = {
	// The icon on the tint. Defaults to none: then the mark shows value.
	icon?: IconName;
	// A number instead of an icon: which hint or question this is.
	value?: number;
	// How large the mark is, in pixels (see IconMarkSize). Defaults to 40.
	size?: IconMarkSize;
	// The tint and the icon's colour (see ICON_MARK_TONES). Defaults to 'default'.
	tone?: IconMarkTone;
	// The outline (see IconMarkShape). Defaults to 'circle'.
	shape?: IconMarkShape;
};

// The outline of the tint: a circle, or a square with rounded corners.
export type IconMarkShape = 'circle' | 'square';

// How large the mark is, in pixels: 24 beside one line of text, 32 beside a fact or a small row, 40 beside a title
// with a line under it, 48 beside a heading, 64 above a large text in an empty space.
export type IconMarkSize = 24 | 32 | 40 | 48 | 64;

export type IconMarkTone = (typeof ICON_MARK_TONES)[number];

// The props every clickable thing shares. Button, Link and Pill build on this type.
export type InteractiveProps = {
	// Where it goes. Without a url it is a <button>; a path on this site becomes a Next.js <Link>;
	// an http(s) address or target="_blank" becomes a normal <a> that leaves the site.
	url?: string;
	// The <a> target, e.g. "_blank" to open a new tab.
	target?: string;
	// Asks the browser to download the file instead of opening it (links only). Defaults to false.
	download?: boolean;
	// A link someone paid for, such as a partner's in a paid partnership: search engines are told so (rel="sponsored").
	// Links that leave the site only. Defaults to false.
	isSponsored?: boolean;
	// Keeps the scroll position when a link opens a page on this site, instead of jumping to the top. Defaults to false.
	isScrollKept?: boolean;
	// The <button> type when there is no url. Defaults to 'button', so it never submits a form by accident.
	type?: 'button' | 'submit' | 'reset';
	// Blocks the click and the navigation. Defaults to false.
	disabled?: boolean;
	// Blocks the click like `disabled` while what an earlier click started still runs (a save), but keeps the keyboard
	// focus. Defaults to false.
	isPending?: boolean;
	// An icon. Interactive itself then shows only the icon, and `value` becomes the name a screen reader reads out;
	// Button, Link and Pill show it beside their text.
	icon?: IconName;
	// The visible text; with an icon on Interactive itself, only a screen reader reads it.
	value?: string;
	// The accessible name, needed when an icon replaces the text.
	ariaLabel?: string;
	// For a trigger that opens a menu or panel: whether it is open now.
	ariaExpanded?: boolean;
	// Marks the current one: the link to the page you are on ('page'), or the open item of a list ('true').
	ariaCurrent?: 'page' | 'step' | 'location' | 'date' | 'time' | 'true';
	// For a toggle button: whether it is switched on. Not allowed on a link.
	ariaPressed?: boolean;
	// What happens on a click. It is not called while `disabled` or `isPending` is on.
	onClick?: (event: MouseEvent<HTMLElement>) => void;
	// Extra class names on the root element, for the consumer's own styling.
	className?: string;
};

export type LetterMarkProps = {
	// The short name: 'DCC'. A longer one makes the square wider.
	value: string;
	// The colour of the square (see LETTER_MARK_TONES).
	tone: LetterMarkTone;
	// The address of its logo, which stands in place of the letters. Defaults to none: the letters show.
	src?: string;
	// The width and height in pixels. Defaults to 40.
	size?: LetterMarkSize;
};

// The widths a letter mark comes in, in pixels: 32 in a row of search results, 40 in a table row, 48 in a preview and a
// card of a list, 52 beside a text field, as high as that field, and 56 in a page's header.
export type LetterMarkSize = 32 | 40 | 48 | 52 | 56;

export type LetterMarkTone = (typeof LETTER_MARK_TONES)[number];

// A Link takes everything a clickable thing takes (target, disabled, onClick, …), but its text is required.
export type LinkProps = InteractiveProps & {
	// The visible text.
	value: string;
	// An icon beside the text: an arrow after a link that leads on to more ("Hele agenda →"), or a calendar before
	// "In je agenda".
	icon?: IconName;
	// Where the icon goes: start (before the text) or end. Defaults to end.
	iconPosition?: 'start' | 'end';
};

// The props of one picture or video. Other components (a card, the hero) take a `MediaProps` for their picture and
// hand it to <Media/> with their own size and ratio.
export type MediaProps = {
	// A picture or a video file. Defaults to 'image'.
	type?: 'image' | 'video';
	// The address of the picture or the video.
	src: string;
	// What it shows, for screen readers; empty for a decorative picture. Defaults to ''.
	alt?: string;
	// framed shows it in a frame of the shape below; plain shows a picture at its own size without a frame, for a logo or
	// an illustration. A video is always framed. Defaults to 'framed'.
	variant?: 'framed' | 'plain';
	// The frame's shape, or for a plain picture the shape of the file: one for every screen width, or one per screen
	// such as { default: '1by1', tablet: '16by9' }. Defaults to '16by10'.
	ratio?: Responsive<MediaRatio>;
	// The largest width the picture takes per screen width. With it the browser loads the smallest width of the image
	// that is sharp enough; a plain picture needs it for its width and height. Defaults to none: the file as it is.
	size?: MediaSize;
	// fill crops the picture to fill the frame, or a plain picture's root; fit shows all of it. Defaults to 'fill'.
	mode?: 'fill' | 'fit';
	// The point that stays in view when the frame crops, as a CSS object-position: one for every screen width, or one
	// per screen. Defaults to the top centre, '50% 0%', where faces usually are.
	crop?: Responsive<string>;
	// For a video: the picture shown until the video plays. Without autoplay it carries a play button, and the video
	// loads only when that is pressed.
	poster?: string;
	// For a video: plays as soon as it can, muted and looping (browsers only allow autoplay without sound); the poster
	// shows until it starts. Defaults to false.
	autoplay?: boolean;
	// One line of text under the frame.
	caption?: string;
	// Loads at once and ahead of other pictures, instead of when scrolled into view; only for the first picture on a
	// page. Defaults to false.
	isEager?: boolean;
	// Loads with the page and draws in the same frame as it, without fading in: for a small picture that is usually in
	// the browser's cache already, such as a face, so it never blinks when you go to another page. Defaults to false.
	isInstant?: boolean;
	// Extra classes on the figure, for the consumer's own placement.
	className?: string;
};

// The shape of a frame, as width by height: '16by9' is 16 wide and 9 high. Each has a class in Media.scss
// ($media-ratios in _tokens.scss).
export type MediaRatio = '1by1' | '4by3' | '3by4' | '2by3' | '4by5' | '16by10' | '16by9' | '16by7' | '9by4' | '3by1';

// The largest width a picture takes on the screen, in CSS pixels: one number, or one per screen width from the phone
// up, such as { default: 360, tablet: 720, desktop: 1080 }.
export type MediaSize = number | {
	default: number;
	tablet?: number;
	desktop?: number;
};

export type ProgressProps = {
	// How far along it is, from 0 to max. Defaults to none: it is not known, such as while signing in.
	value?: number;
	// The value that means "done". Defaults to 100.
	max?: number;
	// What is loading, for screen readers, e.g. 'Upload progress'.
	ariaLabel?: string;
};

export type Colorset = (typeof COLORSETS)[number];

// How a tag is filled: 'tinted' in its tone's colours, or 'control' like the buttons beside it (white, with a hairline,
// dark text, fully round and as high as a tap), its tone only in its dot, for a status among buttons such as in the bar
// of a full-screen tool ("● Publieksscherm verbonden").
type TagLook = 'tinted' | 'control';

export type TagProps = {
	// The visible text: a word or two, never a sentence.
	value: string;
	// How the tag looks (see TagTone). Defaults to default.
	tone?: TagTone;
	// An icon before the text, such as an eye before "Alleen lezen".
	icon?: IconName;
	// How large the tag is (see TagSize). Defaults to default.
	size?: TagSize;
	// Draws the tag as a lower, fully rounded pill: the status and kind pills in the dashboard's rows and the kind
	// above a post. Defaults to false.
	isPill?: boolean;
	// How the tag is filled (see TagLook). Defaults to 'tinted'.
	look?: TagLook;
};

// How large a tag is: default (30 high), or small (as high as its caption text, in capitals) beside a name.
type TagSize = 'default' | 'small';

// How a tag looks:
// default: a fact such as a price, a tier or a date, or a kind ("Meetup") or rank ("Lid"), on the surface's tag colour.
// purple: a kind or rank that stands out, such as "Con" or "Stand-staff".
// butter: a kind that stands out beside a purple one, such as "Stand" beside "Events", or the topic "Partners".
// glass: a tag on top of a photo.
// good, yellow, red, open, expired: a status, with a dot, or with its icon in the dot's place: all in order (or live),
// a yellow warning (or something to check), a red warning or a ban, something to do or to wait for (purple, as in
// Alert), and something that is over or not open (also a draft).
// good-text: the green of good as words only, without a surface or a dot, at the end of a row or a heading: "Staff ziet
// dit" on what the staff reads.
// count: a small number, such as how many things wait behind a tab.
// ink: in the colour of the text, with the surface's colour on it: "Bot" beside a name in a chat.
export type TagTone =
	| 'default'
	| 'purple'
	| 'butter'
	| 'glass'
	| 'good'
	| 'good-text'
	| 'yellow'
	| 'red'
	| 'open'
	| 'expired'
	| 'count'
	| 'ink';

export type AvatarStackProps = {
	// The first few faces, each a member's photo or Amelia without one (see AvatarProps), in the order they signed
	// up. Five is what fits beside the sentence.
	items?: AvatarProps[];
	// How many more there are than the faces show, as "+20" after them.
	moreCount?: number;
	// The sentence beside the faces, written out in full: 'Name Surname, Name Surname en 22 anderen gaan'. Defaults to
	// none: what it sits in says it.
	value?: string;
	// How large a face is, in pixels: 32, 24 beside small text, or 40 in the featured block of a menu. Defaults to 32.
	size?: 24 | 32 | 40;
};

// One row: a short label and what it says.
export type Fact = {
	// The short label in front: 'Leeftijd', '13:00', 'Gebouwd door'. In the 'two-column' list it may be empty: the value
	// then stands across both columns as plain text.
	label: string;
	// What it says: 'Iedereen, onder de 16 met toestemming van je ouders.'.
	value: string;
	// Where the value leads, such as the site of a con.
	url?: string;
	// Marks the row as a total in the 'end-value' list: the label medium and as dark as the value. Defaults to false.
	isTotal?: boolean;
	// Colours the value in the 'end-value' list: green for a gain ('positive'), red for a loss ('negative'). Defaults to
	// none.
	tone?: 'positive' | 'negative';
	// A button at the end of the row in the 'stacked' list, such as one that copies a phone number.
	action?: ButtonProps;
};

// One line of the list.
export type IconFact = {
	// The icon before the line: 'calendar', 'map-pin', 'ticket', 'users'.
	icon: IconName;
	// Words before a link: 'Samen met'.
	lead?: string;
	// The line: 'Zaterdag 17 januari', 'Geplaatst op 12 november 2026', or the link's text.
	value: string;
	// Where the line links, underlined; an address on another site opens in a new tab. Defaults to none: plain words.
	url?: string;
	// The grey line under it: '13:00 tot 18:00', 'Bijgewerkt op 13 november om 10:15'.
	note?: string;
	// A word in a grey box after the line, for what is filled in later: 'publicatiedatum'.
	placeholder?: string;
};

// A row as a loader or a helper makes it: with a key that stays the same for that row.
export type KeyedListItem = ListItemProps & {
	// The key React knows the row by.
	key: string;
};

export type ListItemProps = {
	// What the row is about: 'Gamenight', 'Name Surname'.
	title: string;
	// How many the thing holds, light beside the title: 14 documents. What waits to be done is a tag at the end instead.
	// Defaults to 0: no number.
	count?: number;
	// One line under the title: 'Elke woensdag · 20:30 · Discord'.
	sub?: string;
	// A face at the start (see Avatar), for a row about a person.
	avatar?: AvatarProps;
	// An icon on a coloured square at the start (see IconMark), for a row about a thing.
	mark?: IconMarkProps;
	// An icon on its own at the start, for a row of settings or at the foot of a card.
	icon?: IconName;
	// A time at the start, for a row of a programme.
	time?: ListItemTime;
	// A tag at the end that says where the thing stands ("Te betalen", "Live"), or how many wait in it (tone 'count').
	tag?: TagProps;
	// A short text at the end, such as how many have it or when it came: '24 mensen'.
	value?: string;
	// Buttons at the end ("Tellen", or an icon to mail and one to call).
	actions?: ButtonProps[];
	// The ⋯ menu at the end.
	menuItems?: MenuItem[];
	// An icon at the very end, such as 'chevron-right' for a row that leads on.
	trailingIcon?: IconName;
	// Where the row leads: its title is the link, and the whole row opens it.
	url?: string;
	// What pressing the row does, when it leads to no page or does something besides.
	onClick?: () => void;
	// Shows the row in red, for one that removes something for good ('Account verwijderen'). Defaults to false.
	isDanger?: boolean;
	// Shows the row in grey, for one that only stands there, such as when the doors open. Defaults to false.
	isMuted?: boolean;
	// Whether this is the row just added, such as the visitor counted last: it stands out in green. Defaults to false.
	isNew?: boolean;
};

// When the thing of a row is, at its start.
type ListItemTime = {
	// When it starts: '13:00'.
	from: string;
	// When it ends, under the start.
	until?: string;
};

// One line in the menu.
export type MenuItem = {
	// The visible text ("Aanpassen"). In a choice it is also the value that is picked.
	label: string;
	// An icon before the text; on a tile when the item has a description.
	icon?: IconName;
	// A colour (#rrggbb), shown as a round swatch in place of the icon and the text, for a choice of colours: a menu
	// whose items have one lays them out as a grid of swatches. The text is then only read out by screen readers. Leave
	// it out for anything else.
	color?: string;
	// A line under the text on what the item does ("Bij Informatie van Zomer 2027").
	description?: string;
	// How many things wait behind the item, beside its name ("Concepten 1"). Leave it out when nothing waits.
	count?: number;
	// Makes the item a setting that is on or off, with a switch at its end that shows which; choosing it calls
	// onClick, which flips the setting. The menu stays open, so the switch is seen to move. Defaults to none: an action.
	checked?: boolean;
	// Shows the item in red, for the last item when it removes something ("Verwijderen").
	isDanger?: boolean;
	// Shows the item greyed out and not clickable, such as "Omlaag" on the last row. Defaults to false.
	disabled?: boolean;
	// The key that does the same, shown in grey on the right ("⌘D"). Leave it out when there is none.
	shortcut?: string;
	// Where the item goes: it is then a link, so a middle click opens it in a new tab and hovering shows its address.
	// Defaults to none: an action with onClick.
	url?: string;
	// Called when the item is chosen.
	onClick?: MouseEventHandler<HTMLElement>;
};

export type MenuFeaturedProps = {
	// A small picture at the top, e.g. Amelia. Decorative, so it has no alt text.
	imageUrl?: string;
	// A row of faces, each a member's photo or Amelia without one (see AvatarProps), e.g. the team.
	faces?: AvatarProps[];
	// The small line above the title, e.g. "Elke vrijdag · 20:00".
	caption: string;
	// The title, e.g. "Watchparty in #cinema".
	title: string;
	// One sentence under the title.
	text?: string;
	// The link at the bottom, with an arrow after it, e.g. "Naar de agenda".
	action?: LinkProps;
};

// The pages under a row of the menu, and a highlighted block beside them.
export type MenuPanelGroup = {
	// The pages, in order.
	items: MenuPanelPage[];
	// The highlighted block beside the pages, in the second column on a tablet (the layout 'columns').
	featured?: MenuFeaturedProps;
};

// A row of the menu: a page, or a group of pages under its name.
export type MenuPanelItem = {
	// The page name, e.g. "Agenda".
	value: string;
	// One line under the name, e.g. "Meetups, online avonden en de cons".
	text?: string;
	// Where the page is. A row with a group is a page too: its name goes there.
	url: string;
	// The pages under this one: in place under its row, or in the second column on a tablet (the layout 'columns').
	// Defaults to none: the row is a plain link.
	menu?: MenuPanelGroup;
	// Whether this row is the current one. A plain row is then marked and read out as the current page; a group's row
	// only while you are on the group's own address. Defaults to false.
	isActive?: boolean;
	// Whether something new waits under this row: a red dot at its end, read out as "nieuws". Defaults to false.
	hasNews?: boolean;
};

// A page in a group of the menu.
export type MenuPanelPage = {
	// The page name, e.g. "Regels en veiligheid".
	value: string;
	// One line under the name, e.g. "De huisregels en hoe je iets meldt".
	text?: string;
	// Where the link goes.
	url: string;
	// How many things wait on the page, as a number at the end of its row.
	count?: number;
	// Whether the visitor is on this page or on a page under it: the link is marked and read out as the current page.
	// Defaults to false.
	isActive?: boolean;
};

// Which picture stands in for the photo: a TV on lilac for something online, Amelia (the DAC mascot) waving on lilac for
// something creative, and on the site Amelia in a pose of her own on a soft colour (dusk, clay, butter or sage), so an
// agenda of events without photos is not one picture over and over.
export type PhotoPlaceholderName = 'online' | 'creative' | 'dusk' | 'clay' | 'butter' | 'sage';

// The colour of a category's square. It only tells categories apart; it never means good or bad.
export type CategoryColor = 'purple' | 'blue' | 'yellow' | 'teal' | 'pink' | 'green' | 'grey' | 'light-grey';

// Who is signed in, shown at the foot of the menu.
export type DashboardMember = {
	// Their name ("Name Surname").
	name: string;
	// Their rank and internal roles, under the name ("Yakuza · penningmeester").
	role: string;
	// Their Discord photo. Without it Amelia shows.
	avatarUrl?: string;
};

// The part of a query's result it reads: TanStack Query's useQuery gives it as it is.
export type QueryContentQuery<T> = {
	// 'pending' while it loads the first time, 'error' when that failed, 'success' once it has loaded.
	status: 'pending' | 'error' | 'success';
	// The data, undefined until it has loaded.
	data: T | undefined;
	// Loads it again, for the retry.
	refetch: () => unknown;
};

// One choice in the group.
export type RadioGroupOption = SelectOption & {
	// The text beside the dot (may contain HTML).
	label: string;
	// A line under the label.
	description?: string;
	// The icon of a tile, or above the title of a card, for a choice between kinds (online, meetup, con); beside cards
	// with a picture it stands in the place of one, for a picture still to choose.
	icon?: IconName;
	// A picture before the text of a card, such as the one an event gets, or the picture of a face.
	media?: MediaProps;
	// A small heading above a face where a new group starts ("Discord", "Amelia"); a line parts it from the group before
	// it.
	heading?: string;
	// The logo or the letters of a con before the text of a card.
	letterMark?: LetterMarkProps;
	// What is wrong with the choice, in red in the place of its description, such as a file that is no photo. Defaults to
	// none.
	error?: string;
};

// One choice in the control.
export type SegmentedControlItem<Value extends string> = {
	// What the parent knows the choice by ('all', 'staff', 'Zaterdag').
	value: Value;
	// The visible word ("Alles").
	label: string;
	// How many things the choice shows, after the word ("Alles 6"). Defaults to none: no count.
	count?: number;
	// A short line under the word in the track, such as the amount a supporter tier starts at ("€ 5,00"). Defaults to
	// none.
	sub?: string;
	// An icon before the word.
	icon?: IconName;
};

// One choice in a Select's list. Other form components reuse this shape.
export type SelectOption = {
	// The value that is submitted when this option is chosen.
	value: string;
	// The text shown for the option. Defaults to the value.
	label?: string;
	// An icon before the text, in the list and in the field once it is chosen.
	icon?: IconName;
	// Makes this option impossible to choose. Defaults to false.
	disabled?: boolean;
};

// The logo and name at the top of the footer.
type FooterBrand = {
	// The name beside the logo. It is also used in the copyright line.
	title: string;
	// The address of the logo image.
	src: string;
};

// One group of links under a small heading, e.g. "Meedoen".
type FooterColumn = {
	// The heading above the links.
	title: string;
	// The links in the group, in order.
	links: FooterLink[];
};

// A text link in the footer.
type FooterLink = {
	// The link text.
	value: string;
	// Where the link goes.
	url: string;
};

export type FooterProps = {
	// The logo and name at the top.
	brand: FooterBrand;
	// Buttons beside the name, e.g. "Steun DAC".
	actions?: Action[];
	// One sentence about DAC above the social buttons.
	about?: string;
	// Round buttons to social networks.
	socials?: FooterSocial[];
	// Groups of links, e.g. "Meedoen" and "DAC": four in a row from the tablet width up, two by two on a phone.
	navColumns?: FooterColumn[];
	// Small links in the bottom line beside the copyright, e.g. "Cookies".
	legalLinks?: FooterLink[];
};

// A round icon button to a social network.
type FooterSocial = {
	// The name of the network, e.g. "Instagram". A screen reader reads it out instead of the icon.
	value: string;
	// Where the button goes. It opens in a new tab.
	url: string;
	// The icon on the button.
	icon: IconName;
};

// The logo and name on the left of the bar. Both link to the home page.
export type NavBrand = {
	// The name next to the logo, on two lines.
	title: string;
	// The address of the logo image.
	src: string;
};

export type NavigationProps = {
	// The logo and name on the left.
	brand: NavBrand;
	// The pages in the bar, in order: a page with a menu opens it from the bar on the desktop. On a phone and a tablet
	// they are the rows of the menu.
	items?: MenuPanelItem[];
	// The sign-in link: on the desktop beside the buttons, in the phone and tablet menu at the foot.
	login?: NavLink;
	// The link in the place of the sign-in link for whoever is signed in, e.g. "Dashboard".
	dashboard?: NavLink;
	// The outline button beside the main one, e.g. "Steun DAC"; on a phone it moves to the foot of the menu. Defaults
	// to none.
	support?: NavLink;
	// The main button, e.g. "Word lid".
	action?: NavLink;
};

// A link: its text and where it goes.
export type NavLink = {
	// The link text, e.g. "Naar de agenda".
	value: string;
	// Where the link goes.
	url: string;
};

