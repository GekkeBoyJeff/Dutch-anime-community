import {
	Archive,
	ArrowDown,
	ArrowLeft,
	ArrowLeftRight,
	ArrowRight,
	ArrowUp,
	ArrowUpRight,
	AtSign,
	Ban,
	Bell,
	BellOff,
	Bold,
	Book,
	Bookmark,
	Box,
	Brush,
	Building,
	Calendar,
	CalendarPlus,
	Camera,
	CameraOff,
	Car,
	Check,
	CheckCheck,
	ChevronDown,
	ChevronLeft,
	ChevronRight,
	ChevronUp,
	ChevronsLeft,
	ChevronsRight,
	CircleAlert,
	CircleCheck,
	CircleDot,
	Clapperboard,
	ClipboardList,
	Clock,
	Copy,
	CornerDownLeft,
	DoorOpen,
	Download,
	Ellipsis,
	Eraser,
	Euro,
	ExternalLink,
	Eye,
	EyeOff,
	File,
	FileText,
	Film,
	Flag,
	Folder,
	Funnel,
	GalleryVerticalEnd,
	Gamepad2,
	Gem,
	GitBranch,
	Globe,
	GripVertical,
	Hash,
	Heart,
	Highlighter,
	History,
	Home,
	IdCard,
	Image,
	Inbox,
	Info,
	Italic,
	Layers,
	LayoutGrid,
	Link,
	List,
	ListFilter,
	ListPlus,
	Lock,
	LogOut,
	Mail,
	MapPin,
	Maximize2,
	Menu,
	MessageSquare,
	Minus,
	Monitor,
	Paperclip,
	Pause,
	PawPrint,
	Pencil,
	Phone,
	Play,
	PlugZap,
	Plus,
	Presentation,
	QrCode,
	Redo2,
	RefreshCw,
	Reply,
	ScanLine,
	Search,
	Send,
	Settings,
	Share,
	Shield,
	SlidersHorizontal,
	Smartphone,
	Sparkle,
	SquareCheck,
	SquarePlus,
	Star,
	Sun,
	Tablet,
	TextCursorInput,
	Ticket,
	Timer,
	ToggleRight,
	Trash2,
	TriangleAlert,
	Tv,
	Undo2,
	Upload,
	User,
	UserSearch,
	Users,
	Volume2,
	X,
	Zap,
} from 'lucide-react';
import { createLucideIcon } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

import { classNames } from '@/lib/classNames';

// Discord's logo, which lucide does not carry. Filled like a brand mark, not drawn with a line.
const DiscordLogo = createLucideIcon('Discord', [
	[
		'path',
		{
			key: 'discord',
			fill: 'currentColor',
			stroke: 'none',
			d: 'M20.317 4.37a19.79 19.79 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.865-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.74 19.74 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.058a.082.082 0 0 0 .031.056 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028 14.09 14.09 0 0 0 1.226-1.994.076.076 0 0 0-.041-.106 13.11 13.11 0 0 1-1.872-.892.077.077 0 0 1-.008-.128c.126-.094.252-.192.372-.291a.074.074 0 0 1 .078-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.009c.12.1.246.198.373.292a.077.077 0 0 1-.006.127 12.3 12.3 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.84 19.84 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.03ZM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.095 2.157 2.42 0 1.333-.956 2.418-2.157 2.418Zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.095 2.157 2.42 0 1.333-.946 2.418-2.157 2.418Z',
		},
	],
]);

// Instagram's logo, which lucide does not carry: a rounded square, the lens and the flash. Instagram's own mark
// is drawn as lines, so it keeps the line style of the other icons.
const InstagramLogo = createLucideIcon('Instagram', [
	[
		'rect',
		{
			key: 'instagram-body',
			x: '3',
			y: '3',
			width: '18',
			height: '18',
			rx: '5',
		},
	],
	[
		'circle',
		{
			key: 'instagram-lens',
			cx: '12',
			cy: '12',
			r: '4',
		},
	],
	[
		'path',
		{
			key: 'instagram-flash',
			d: 'M17.5 6.5h.01',
		},
	],
]);

// A heart filled with the text colour, for where an outline would look empty, such as "Gratis" on "Over DAC".
const HeartFilled = createLucideIcon('HeartFilled', [
	[
		'path',
		{
			key: 'heart-filled',
			fill: 'currentColor',
			d: 'M2 9.5a5.5 5.5 0 0 1 9.591-3.676.56.56 0 0 0 .818 0A5.49 5.49 0 0 1 22 9.5c0 2.29-1.5 4-3 5.5l-5.492 5.313a2 2 0 0 1-3 .019L5 15c-1.5-1.5-3-3.2-3-5.5',
		},
	],
]);

// A closed envelope with a dot at its corner, which lucide does not carry: a mail that is not read yet, such as
// "Markeren als ongelezen".
const MailUnread = createLucideIcon('MailUnread', [
	[
		'rect',
		{
			key: 'mail-unread-envelope',
			x: '3',
			y: '5',
			width: '18',
			height: '14',
			rx: '2',
		},
	],
	[
		'path',
		{
			key: 'mail-unread-flap',
			d: 'm3.5 7 8.5 6 8.5-6',
		},
	],
	[
		'circle',
		{
			key: 'mail-unread-dot',
			cx: '19',
			cy: '5',
			r: '3',
			fill: 'currentColor',
			stroke: 'none',
		},
	],
]);

// TikTok's logo, which lucide does not carry. Filled like a brand mark, as Discord's.
const TikTokLogo = createLucideIcon('TikTok', [
	[
		'path',
		{
			key: 'tiktok',
			fill: 'currentColor',
			stroke: 'none',
			d: 'M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07Z',
		},
	],
]);

// Every icon the site can show, by name. Importing each glyph by name (instead of looking them up
// dynamically) lets the bundler leave out the thousands of lucide icons we never use.
const ICONS = {
	// Puts something away out of a list, such as a mail out of the inbox.
	archive: Archive,
	'arrow-down': ArrowDown,
	'arrow-left': ArrowLeft,
	// Puts one thing back and takes another in its place, such as another anime in Anime Pictionary.
	'arrow-left-right': ArrowLeftRight,
	'arrow-right': ArrowRight,
	'arrow-up': ArrowUp,
	'arrow-up-right': ArrowUpRight,
	// A mailbox, such as the one a mail came in at.
	'at-sign': AtSign,
	ban: Ban,
	bell: Bell,
	'bell-off': BellOff,
	// Makes the selected words bold.
	bold: Bold,
	book: Book,
	// A line in a phone's menu, in the example of putting DAC on the home screen.
	bookmark: Bookmark,
	// A thing to hold or use: an object as a hint in Anime Pictionary.
	box: Box,
	// A question under an answer to the question above it: a follow-up question in a survey.
	branch: GitBranch,
	brush: Brush,
	// An organisation, such as a con's with its mail addresses.
	building: Building,
	calendar: Calendar,
	'calendar-plus': CalendarPlus,
	camera: Camera,
	'camera-off': CameraOff,
	// Parking and travel to a con.
	car: Car,
	chat: MessageSquare,
	check: Check,
	// A message that went out, such as an answer the mail server took.
	'check-check': CheckCheck,
	'chevron-down': ChevronDown,
	'chevron-left': ChevronLeft,
	'chevron-right': ChevronRight,
	'chevron-up': ChevronUp,
	'chevrons-left': ChevronsLeft,
	'chevrons-right': ChevronsRight,
	// A choice of one answer from a few: a round button with its dot.
	'circle-dot': CircleDot,
	// A scene from a story: a moment as a hint in Anime Pictionary.
	clapperboard: Clapperboard,
	// A form with its questions, such as one a visitor filled in on the site.
	clipboard: ClipboardList,
	clock: Clock,
	close: X,
	copy: Copy,
	discord: DiscordLogo,
	// The way in to a con.
	door: DoorOpen,
	dots: Ellipsis,
	download: Download,
	edit: Pencil,
	// The Enter key: what Enter does, such as putting every match of a search in the list.
	enter: CornerDownLeft,
	eraser: Eraser,
	error: CircleAlert,
	// Opens something on the full screen, such as the member card.
	expand: Maximize2,
	euro: Euro,
	// Opens a page outside the dashboard, such as a page of the site.
	'external-link': ExternalLink,
	eye: Eye,
	// A block that is hidden: it stays in the editor but is not on the site.
	'eye-off': EyeOff,
	file: File,
	// A document with lines of text, such as a file that came with a mail.
	'file-text': FileText,
	film: Film,
	// Shows only part of a list or of numbers, such as the results of who gave one answer.
	filter: Funnel,
	flag: Flag,
	// The documents of a con, kept per edition.
	folder: Folder,
	gamepad: Gamepad2,
	// Something agreed with a con.
	gem: Gem,
	// On the public site, for publishing something there.
	globe: Globe,
	// The handle you drag a row by.
	grip: GripVertical,
	// The sign before a channel on Discord.
	hash: Hash,
	heart: Heart,
	'heart-filled': HeartFilled,
	// A marker that draws a thick line, beside the pen in Anime Pictionary.
	highlighter: Highlighter,
	// The versions of a page: what changed when.
	history: History,
	home: Home,
	'id-card': IdCard,
	image: Image,
	// The mail that is not put away yet, such as the forms in the inbox.
	inbox: Inbox,
	info: Info,
	instagram: InstagramLogo,
	// Makes the selected words italic.
	italic: Italic,
	layers: Layers,
	// The apps of the dashboard: tools in a grid.
	'layout-grid': LayoutGrid,
	link: Link,
	list: List,
	// Shows only part of a list: the button of its Filter.
	'list-filter': ListFilter,
	'list-plus': ListPlus,
	lock: Lock,
	logout: LogOut,
	mail: Mail,
	'mail-unread': MailUnread,
	'map-pin': MapPin,
	menu: Menu,
	minus: Minus,
	// A computer, a tablet and a phone: the screen a preview is shown on.
	monitor: Monitor,
	// Adds a file to a message.
	paperclip: Paperclip,
	// Stops something that moves by itself; play sets it going again.
	pause: Pause,
	// An animal or a monster: a creature as a hint in Anime Pictionary.
	'paw-print': PawPrint,
	play: Play,
	// Calls someone: a handset, where smartphone is the device itself.
	phone: Phone,
	// A stand and its power.
	plug: PlugZap,
	plus: Plus,
	// Turns the member card around.
	rotate: RefreshCw,
	// A screen on a stand, for showing something to a room: the stand and the podium.
	presentation: Presentation,
	// Shows the member card with its QR code, to be scanned at the stand.
	'qr-code': QrCode,
	// Does again the change that undo took back.
	redo: Redo2,
	// Answers a message.
	reply: Reply,
	'scan-line': ScanLine,
	search: Search,
	send: Send,
	settings: Settings,
	// The way out of Safari, to put a site on the home screen of an iPhone.
	share: Share,
	shield: Shield,
	smartphone: Smartphone,
	sliders: SlidersHorizontal,
	sparkle: Sparkle,
	// A choice of more answers: a box with a tick.
	'square-check': SquareCheck,
	// Puts something on the home screen of a phone.
	'square-plus': SquarePlus,
	// A pile of cards seen from the side: the rounds played today in Anime Pictionary.
	stack: GalleryVerticalEnd,
	star: Star,
	success: CircleCheck,
	sun: Sun,
	tablet: Tablet,
	// An answer in your own words: a text box with its cursor.
	'text-cursor': TextCursorInput,
	ticket: Ticket,
	tiktok: TikTokLogo,
	// A stopwatch: the time a round of Anime Pictionary had, when it ran out.
	timer: Timer,
	// A choice between two: yes or no.
	toggle: ToggleRight,
	trash: Trash2,
	tv: Tv,
	undo: Undo2,
	upload: Upload,
	user: User,
	'user-search': UserSearch,
	users: Users,
	// A voice channel on Discord.
	volume: Volume2,
	warning: TriangleAlert,
	// A technique or a power, such as a spell or an attack: a hint in Anime Pictionary.
	zap: Zap,
} satisfies Record<string, LucideIcon>;

// The name of one icon in ICONS, such as 'search' or 'chevron-down'. A typo is a type error.
export type IconName = keyof typeof ICONS;

// Every name in ICONS, for a story or a picker that shows them all.
export const ICON_NAMES = Object.keys(ICONS) as IconName[];

export type IconProps = {
	// Which icon to draw.
	name: IconName;
	// Extra class names on the root element, for the consumer's own styling.
	className?: string;
};

/**
 * Icon is one icon as an inline SVG, in one line style: 1.8 wide with round ends. It is decorative (hidden from screen
 * readers), takes the text colour and scales with the font size, so the button or link around it carries the
 * accessible name.
 * An icon that another component draws (the icon of a Button) can be moved by setting --icon-translate (a distance,
 * such as 0.125rem 0), to and back in a short transition, or animated by setting --icon-animation (an animation) on
 * that component; none set, the icon does not move.
 */
const Icon = ({
	name,
	className,
}: IconProps) => {
	const Glyph = ICONS[name];

	return (
		<Glyph
			className={classNames('icon', className)}
			strokeWidth={1.8}
			aria-hidden="true"
		/>
	);
};

export default Icon;
