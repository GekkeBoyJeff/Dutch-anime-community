// Written by scripts/writeShapeTypes.mjs from the schemas beside the shapes; npm run shapes:types writes it again. Not by hand:
// what a prop takes and what it means stand in the schema of its shape.

import type { HTMLAttributes, InputHTMLAttributes, ReactNode, TextareaHTMLAttributes } from 'react';

export type AccordionProps = {
	items: Array<{
		id: string;
		title: string;
		text: string;
	}>;
	open: Array<string>;
	onOpenChange: (...args: never[]) => unknown;
	className?: string;
};
export type ActionsProps = {
	actions?: Array<{
		value: string;
		url?: string;
		variant?: NonNullable<ButtonProps['variant']>;
		target?: string;
		icon?: IconProps['name'];
	}>;
	defaultVariant?: 'primary' | 'secondary' | 'outline';
};
export type AlertProps = {
	tone?: 'neutral' | 'info' | 'open' | 'good' | 'warning' | 'error';
	title?: string;
	text: string;
	icon?: IconProps['name'];
	action?: ButtonProps;
};
export type AnnouncementBarProps = {
	lead?: string;
	text: string;
	action?: {
		value: string;
		url: string;
	};
	className?: string;
};
export type AutocompleteProps = {
	value: string;
	onValueChange: (...args: never[]) => unknown;
	items: Array<{
		value: string;
		description?: string;
	}>;
	placeholder?: string;
	maxLength?: number;
	onFocus?: (...args: never[]) => unknown;
};
export type AvatarProps = {
	src?: string;
	name?: string;
	alt?: string;
	size?: 24 | 32 | 40 | 48 | 64;
};
export type AvatarStackProps = {
	items?: Array<AvatarProps>;
	moreCount?: number;
	value?: string;
	size?: 24 | 32 | 40;
};
export type BreadcrumbProps = {
	items: Array<{
		value: string;
		url?: string;
	}>;
	icon: IconProps['name'];
};
export type ButtonProps = {
	url?: string;
	target?: string;
	download?: boolean;
	isSponsored?: boolean;
	isScrollKept?: boolean;
	type?: NonNullable<InteractiveProps['type']>;
	disabled?: boolean;
	isPending?: boolean;
	icon?: IconProps['name'];
	value?: string;
	ariaLabel?: string;
	ariaExpanded?: boolean;
	ariaCurrent?: NonNullable<InteractiveProps['ariaCurrent']>;
	ariaPressed?: boolean;
	onClick?: (...args: never[]) => unknown;
	className?: string;
	variant?: 'primary' | 'secondary' | 'tertiary' | 'outline' | 'outline-danger' | 'outline-on-photo' | 'discord' | 'danger' | 'dashed' | 'text' | 'text-danger' | 'text-strong' | 'text-underline';
	size?: 'default' | 'small' | 'compact';
	iconPosition?: 'start' | 'end';
	isWide?: boolean;
} & Omit<HTMLAttributes<HTMLElement>, 'url' | 'target' | 'download' | 'isSponsored' | 'isScrollKept' | 'type' | 'disabled' | 'isPending' | 'icon' | 'value' | 'ariaLabel' | 'ariaExpanded' | 'ariaCurrent' | 'ariaPressed' | 'onClick' | 'className' | 'variant' | 'size' | 'iconPosition' | 'isWide'>;
export type CameraScreenProps = {
	title: string;
	onClose: (...args: never[]) => unknown;
	action?: ButtonProps;
	tag?: TagProps;
	children: ReactNode;
	className?: string;
};
export type CardProps = {
	variant?: 'outline' | 'filled' | 'inset' | 'plain';
	title?: string;
	note?: string;
	link?: {
		value: string;
		url: string;
	};
	action?: ButtonProps;
	ariaLabel?: string;
	children?: ReactNode;
	className?: string;
};
export type CategoryProps = {
	value: string;
	color: 'purple' | 'blue' | 'yellow' | 'teal' | 'pink' | 'green' | 'grey' | 'light-grey';
	className?: string;
};
export type ChatMessageProps = {
	name: string;
	avatar?: AvatarProps;
	time?: string;
	text: string;
	isBot?: boolean;
	className?: string;
};
export type ChatProps = {
	channel?: string;
	items?: Array<ChatMessageProps>;
	media?: MediaProps;
	className?: string;
};
export type CheckboxGroupProps = {
	items?: Array<{
		value: string;
		label?: string;
		icon?: IconProps['name'];
		disabled?: boolean;
		description?: string;
		detail?: string;
		avatar?: AvatarProps;
	}>;
	value: Array<string>;
	onValueChange: (...args: never[]) => unknown;
	disabled?: boolean;
	variant?: NonNullable<CheckboxProps['variant']>;
	size?: NonNullable<CheckboxProps['size']>;
	controlPosition?: NonNullable<CheckboxProps['controlPosition']>;
	columns?: 2;
	isDivided?: boolean;
	ariaLabel?: string;
	'aria-labelledby'?: string;
};
export type CheckboxProps = {
	name?: string;
	checked?: boolean;
	onCheckedChange?: (...args: never[]) => unknown;
	indeterminate?: boolean;
	isLocked?: boolean;
	value?: string;
	disabled?: boolean;
	variant?: 'default' | 'row' | 'card';
	size?: 'default' | 'small';
	controlPosition?: 'start' | 'end';
	label?: string;
	avatar?: AvatarProps;
	description?: string;
	detail?: string;
	ariaLabel?: string;
};
export type ChipProps = {
	ref?: unknown;
	value: string;
	sub?: string;
	avatar?: AvatarProps;
	icon?: IconProps['name'];
	mark?: IconMarkProps;
	tone?: 'default' | 'dark';
	isOff?: boolean;
	onRemove?: (...args: never[]) => unknown;
} & Omit<HTMLAttributes<HTMLElement>, 'ref' | 'value' | 'sub' | 'avatar' | 'icon' | 'mark' | 'tone' | 'isOff' | 'onRemove'>;
export type ColumnProps = {
	span?: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | {
		default?: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12;
		tablet?: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12;
		desktop?: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12;
	};
	offset?: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | {
		default?: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12;
		tablet?: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12;
		desktop?: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12;
	};
	children?: ReactNode;
	className?: string;
};
export type ColumnsProps = {
	children?: ReactNode;
	scroll?: {
		default: number;
		tablet?: number;
	};
	label?: string;
	className?: string;
};
export type ComboboxProps = {
	items: Array<{
		value: string;
		label?: string;
		icon?: IconProps['name'];
		disabled?: boolean;
	}>;
	value: string | null;
	onValueChange: (...args: never[]) => unknown;
	placeholder?: string;
	ariaLabel?: string;
	'aria-labelledby'?: string;
};
export type ContainerProps = {
	children?: ReactNode;
};
export type ContentProps = {
	value?: string;
	element?: unknown;
	size?: 'small' | 'standard' | 'large';
	className?: string;
};
export type CookieConsentProps = {
	items?: Array<{
		id: string;
		label: string;
		text?: string;
		isOnByDefault?: boolean;
	}>;
};
export type CopyLinkProps = {
	url: string;
	className?: string;
};
export type CountBarProps = {
	label: string;
	value: number;
	max: number;
	ariaLabel: string;
};
export type CountUpProps = {
	value: number;
	format?: (...args: never[]) => unknown;
};
export type DashboardHeaderProps = {
	modules: Array<{
		key: 'apps' | 'cons' | 'content' | 'events' | 'manage' | 'me' | 'members' | 'messages' | 'money' | 'start';
		label: string;
		icon: IconProps['name'];
		url: string;
		access: 'edit' | 'read' | 'none';
		pages: Array<{
			label: string;
			icon: IconProps['name'];
			url: string;
			count?: number;
			isMenuOnly?: boolean;
			otherUrls?: Array<string>;
		}>;
		hasNews?: boolean;
		buttonIconPosition?: 'end' | 'start';
	}>;
	ownModule: {
		key: 'apps' | 'cons' | 'content' | 'events' | 'manage' | 'me' | 'members' | 'messages' | 'money' | 'start';
		label: string;
		icon: IconProps['name'];
		url: string;
		access: 'edit' | 'read' | 'none';
		pages: Array<{
			label: string;
			icon: IconProps['name'];
			url: string;
			count?: number;
			isMenuOnly?: boolean;
			otherUrls?: Array<string>;
		}>;
		hasNews?: boolean;
		buttonIconPosition?: 'end' | 'start';
	};
	currentPath: string;
	title?: string;
	crumb?: string;
	parent?: {
		value: string;
		url?: string;
	};
	facts?: Array<{
		icon?: IconProps['name'];
		text: string;
		url?: string;
		tone?: NonNullable<TagProps['tone']>;
	}>;
	tag?: TagProps;
	media?: MediaProps;
	avatar?: AvatarProps;
	letterMark?: LetterMarkProps;
	step?: {
		number: number;
		count: number;
		label: string;
		note?: string;
	};
	actions?: Array<{
		url?: string;
		target?: string;
		download?: boolean;
		isSponsored?: boolean;
		isScrollKept?: boolean;
		type?: NonNullable<InteractiveProps['type']>;
		disabled?: boolean;
		isPending?: boolean;
		icon?: IconProps['name'];
		value?: string;
		ariaLabel?: string;
		ariaExpanded?: boolean;
		ariaCurrent?: NonNullable<InteractiveProps['ariaCurrent']>;
		ariaPressed?: boolean;
		onClick?: (...args: never[]) => unknown;
		className?: string;
		variant?: NonNullable<ButtonProps['variant']>;
		size?: NonNullable<ButtonProps['size']>;
		iconPosition?: NonNullable<ButtonProps['iconPosition']>;
		isWide?: boolean;
		mobilePlace?: 'bottom' | 'beside' | 'inline' | 'title' | 'none';
		isMobileOnly?: boolean;
	}>;
	tabs?: Array<{
		label: string;
		url: string;
		count?: number;
	}>;
	search?: SearchFieldProps;
	isOwn?: boolean;
	variant?: 'default' | 'hero' | 'breadcrumb';
	isDesktopOnly?: boolean;
};
export type DashboardMenuProps = {
	modules: Array<{
		key: 'apps' | 'cons' | 'content' | 'events' | 'manage' | 'me' | 'members' | 'messages' | 'money' | 'start';
		label: string;
		icon: IconProps['name'];
		url: string;
		access: 'edit' | 'read' | 'none';
		pages: Array<{
			label: string;
			icon: IconProps['name'];
			url: string;
			count?: number;
			isMenuOnly?: boolean;
			otherUrls?: Array<string>;
		}>;
		hasNews?: boolean;
		buttonIconPosition?: 'end' | 'start';
	}>;
	ownModule: {
		key: 'apps' | 'cons' | 'content' | 'events' | 'manage' | 'me' | 'members' | 'messages' | 'money' | 'start';
		label: string;
		icon: IconProps['name'];
		url: string;
		access: 'edit' | 'read' | 'none';
		pages: Array<{
			label: string;
			icon: IconProps['name'];
			url: string;
			count?: number;
			isMenuOnly?: boolean;
			otherUrls?: Array<string>;
		}>;
		hasNews?: boolean;
		buttonIconPosition?: 'end' | 'start';
	};
	member: {
		name: string;
		role: string;
		avatarUrl?: string;
	};
	currentPath: string;
	help: Array<{
		label: string;
		url: string;
		icon: IconProps['name'];
	}>;
	hasNotificationList: boolean;
	onSignOut: (...args: never[]) => unknown;
	onOpenSearch: (...args: never[]) => unknown;
	onOpenNotifications: (...args: never[]) => unknown;
	onOpenCard: (...args: never[]) => unknown;
	tabBarSlotRef?: unknown;
};
export type DashboardPageProps = {
	currentPath?: string;
	title?: string;
	crumb?: string;
	parent?: {
		value: string;
		url?: string;
	};
	facts?: Array<{
		icon?: IconProps['name'];
		text: string;
		url?: string;
		tone?: NonNullable<TagProps['tone']>;
	}>;
	tag?: TagProps;
	media?: MediaProps;
	avatar?: AvatarProps;
	letterMark?: LetterMarkProps;
	step?: {
		number: number;
		count: number;
		label: string;
		note?: string;
	};
	actions?: Array<{
		url?: string;
		target?: string;
		download?: boolean;
		isSponsored?: boolean;
		isScrollKept?: boolean;
		type?: NonNullable<InteractiveProps['type']>;
		disabled?: boolean;
		isPending?: boolean;
		icon?: IconProps['name'];
		value?: string;
		ariaLabel?: string;
		ariaExpanded?: boolean;
		ariaCurrent?: NonNullable<InteractiveProps['ariaCurrent']>;
		ariaPressed?: boolean;
		onClick?: (...args: never[]) => unknown;
		className?: string;
		variant?: NonNullable<ButtonProps['variant']>;
		size?: NonNullable<ButtonProps['size']>;
		iconPosition?: NonNullable<ButtonProps['iconPosition']>;
		isWide?: boolean;
		mobilePlace?: 'bottom' | 'beside' | 'inline' | 'title' | 'none';
		isMobileOnly?: boolean;
	}>;
	tabs?: Array<{
		label: string;
		url: string;
		count?: number;
	}>;
	search?: SearchFieldProps;
	isOwn?: boolean;
	variant?: NonNullable<DashboardHeaderProps['variant']>;
	isDesktopOnly?: boolean;
	className?: string;
	children: ReactNode;
} | {
	currentPath?: string;
	title?: string;
	crumb?: string;
	parent?: {
		value: string;
		url?: string;
	};
	facts?: Array<{
		icon?: IconProps['name'];
		text: string;
		url?: string;
		tone?: NonNullable<TagProps['tone']>;
	}>;
	tag?: TagProps;
	media?: MediaProps;
	avatar?: AvatarProps;
	letterMark?: LetterMarkProps;
	step?: {
		number: number;
		count: number;
		label: string;
		note?: string;
	};
	actions?: Array<{
		url?: string;
		target?: string;
		download?: boolean;
		isSponsored?: boolean;
		isScrollKept?: boolean;
		type?: NonNullable<InteractiveProps['type']>;
		disabled?: boolean;
		isPending?: boolean;
		icon?: IconProps['name'];
		value?: string;
		ariaLabel?: string;
		ariaExpanded?: boolean;
		ariaCurrent?: NonNullable<InteractiveProps['ariaCurrent']>;
		ariaPressed?: boolean;
		onClick?: (...args: never[]) => unknown;
		className?: string;
		variant?: NonNullable<ButtonProps['variant']>;
		size?: NonNullable<ButtonProps['size']>;
		iconPosition?: NonNullable<ButtonProps['iconPosition']>;
		isWide?: boolean;
		mobilePlace?: 'bottom' | 'beside' | 'inline' | 'title' | 'none';
		isMobileOnly?: boolean;
	}>;
	tabs?: Array<{
		label: string;
		url: string;
		count?: number;
	}>;
	search?: SearchFieldProps;
	isOwn?: boolean;
	variant?: NonNullable<DashboardHeaderProps['variant']>;
	isDesktopOnly?: boolean;
	className?: string;
	query: {
		status: 'pending' | 'error' | 'success';
		data: unknown;
		refetch: (...args: never[]) => unknown;
	};
	failedText: string;
	missing?: EmptyStateProps;
	loadingShape?: 'cards' | 'inbox';
	children: (...args: never[]) => unknown;
	heroContent?: (...args: never[]) => unknown;
};
export type DashboardPanelProps = {
	children: ReactNode;
};
export type DashboardShellProps = {
	status: 'pending';
} | {
	status: 'error';
	onRetry: (...args: never[]) => unknown;
} | {
	status: 'success';
	menu: DashboardMenuProps;
	isOnline: boolean;
	isClosed: boolean;
	children: ReactNode;
};
export type DataTableProps = {
	columns: Array<{
		heading: string;
		isDetail?: boolean;
		isNowrap?: boolean;
	}>;
	items: Array<{
		id: string | number;
		cells: Array<{
			kind: 'title';
			value: string;
			url?: string;
			sub?: string;
			summary?: string;
			summaryHighlight?: string;
			icon?: IconProps['name'];
			avatar?: AvatarProps;
			letterMark?: LetterMarkProps;
		} | {
			kind: 'text';
			value: string;
			url?: string;
			tone?: 'quiet';
			sub?: string;
		} | {
			kind: 'tag';
			value: string;
			tone?: NonNullable<TagProps['tone']>;
		} | {
			kind: 'tags';
			items: Array<TagProps>;
		} | {
			kind: 'person';
			name: string;
			avatar: AvatarProps;
		}>;
		actions?: Array<{
			label: string;
			icon?: IconProps['name'];
			color?: string;
			description?: string;
			count?: number;
			checked?: boolean;
			isDanger?: boolean;
			disabled?: boolean;
			shortcut?: string;
			url?: string;
			onClick?: (...args: never[]) => unknown;
		}>;
	}>;
	summaryRow?: {
		id: string | number;
		cells: Array<{
			kind: 'title';
			value: string;
			url?: string;
			sub?: string;
			summary?: string;
			summaryHighlight?: string;
			icon?: IconProps['name'];
			avatar?: AvatarProps;
			letterMark?: LetterMarkProps;
		} | {
			kind: 'text';
			value: string;
			url?: string;
			tone?: 'quiet';
			sub?: string;
		} | {
			kind: 'tag';
			value: string;
			tone?: NonNullable<TagProps['tone']>;
		} | {
			kind: 'tags';
			items: Array<TagProps>;
		} | {
			kind: 'person';
			name: string;
			avatar: AvatarProps;
		}>;
		actions?: Array<{
			label: string;
			icon?: IconProps['name'];
			color?: string;
			description?: string;
			count?: number;
			checked?: boolean;
			isDanger?: boolean;
			disabled?: boolean;
			shortcut?: string;
			url?: string;
			onClick?: (...args: never[]) => unknown;
		}>;
	};
	sort?: {
		column: number;
		direction: 'ascending' | 'descending';
	};
	onSortChange?: (...args: never[]) => unknown;
	pages?: {
		page: number;
		pageSize: number;
		itemName: string;
		onPageChange: (...args: never[]) => unknown;
	};
	trailingIcon?: IconProps['name'];
	phoneLook?: 'lines' | 'cards';
};
export type DateLineProps = {
	date: string;
	day?: string;
};
export type DateTileProps = {
	day: string;
	month: string;
};
export type DayPickerProps = {
	value: Array<string>;
	mode: 'day' | 'stretch';
	marked?: Array<string>;
	min?: string;
	max?: string;
	ariaLabel: string;
	onValueChange: (...args: never[]) => unknown;
};
export type DividerProps = Record<string, never>;
export type EditorBarProps = {
	backUrl: string;
	backLabel: string;
	title: string;
	status: string;
	tag?: TagProps;
	tools?: Array<{
		url?: string;
		target?: string;
		download?: boolean;
		isSponsored?: boolean;
		isScrollKept?: boolean;
		type?: NonNullable<InteractiveProps['type']>;
		disabled?: boolean;
		isPending?: boolean;
		icon?: IconProps['name'];
		value?: string;
		ariaLabel?: string;
		ariaExpanded?: boolean;
		ariaCurrent?: NonNullable<InteractiveProps['ariaCurrent']>;
		ariaPressed?: boolean;
		onClick?: (...args: never[]) => unknown;
		className?: string;
		variant?: NonNullable<ButtonProps['variant']>;
		size?: NonNullable<ButtonProps['size']>;
		iconPosition?: NonNullable<ButtonProps['iconPosition']>;
		isWide?: boolean;
		isDesktopOnly?: boolean;
	}>;
	menuItems?: Array<{
		label: string;
		icon?: IconProps['name'];
		color?: string;
		description?: string;
		count?: number;
		checked?: boolean;
		isDanger?: boolean;
		disabled?: boolean;
		shortcut?: string;
		url?: string;
		onClick?: (...args: never[]) => unknown;
	}>;
	actions: Array<ButtonProps>;
	children?: ReactNode;
};
export type EmptyStateProps = {
	text: string;
	title?: string;
	amelia?: 'peeking' | 'waving';
	icon?: IconProps['name'];
	action?: ButtonProps;
	size?: 'default' | 'page';
};
export type FactListProps = {
	items?: Array<{
		label: string;
		value: string;
		url?: string;
		isTotal?: boolean;
		tone?: 'positive' | 'negative';
		action?: ButtonProps;
	}>;
	variant?: 'standard' | 'strong-value' | 'end-value' | 'grid' | 'label-column' | 'stacked' | 'two-column';
};
export type FieldProps = {
	label?: string;
	labelEmphasis?: string;
	description?: string;
	count?: {
		value: number;
		max: number;
	};
	error?: string;
	name?: string;
	isInvalid?: boolean;
	layout?: 'stacked' | 'row';
	className?: string;
	children?: ReactNode;
};
export type FieldRowProps = {
	children: ReactNode;
};
export type FieldSetProps = {
	legend: string;
	size?: 'default' | 'compact';
	isLegendHidden?: boolean;
	children?: ReactNode;
};
export type FieldWithButtonProps = {
	children: ReactNode;
	action: ButtonProps;
};
export type FileListProps = {
	items: Array<{
		key: string;
		name: string;
		sub?: string;
		tag?: TagProps;
		onOpen: (...args: never[]) => unknown;
		onDownload?: (...args: never[]) => unknown;
		actions?: Array<{
			label: string;
			icon?: IconProps['name'];
			color?: string;
			description?: string;
			count?: number;
			checked?: boolean;
			isDanger?: boolean;
			disabled?: boolean;
			shortcut?: string;
			url?: string;
			onClick?: (...args: never[]) => unknown;
		}>;
	}>;
};
export type FileTilesProps = {
	items: Array<{
		key: string;
		name: string;
		sub?: string;
		isPending?: boolean;
		onOpen: (...args: never[]) => unknown;
		onRemove?: (...args: never[]) => unknown;
	}>;
};
export type FileUploadProps = {
	label: string;
	onFiles: (...args: never[]) => unknown;
	accept?: string;
	multiple?: boolean;
	maxSize?: number;
	isPending?: boolean;
	description?: string;
	buttonLabel?: string;
	variant?: 'area' | 'bar';
};
export type FilterBarProps = {
	choice?: SelectProps;
	filters?: SegmentedControlProps;
	secondFilters?: SegmentedControlProps;
	search?: {
		value: string;
		placeholder: string;
		ariaLabel: string;
		onValueChange: (...args: never[]) => unknown;
	};
	hint?: string;
	action?: ButtonProps;
};
export type FilterMenuProps = {
	open: boolean;
	onOpenChange: (...args: never[]) => unknown;
	sections: Array<{
		heading: string;
		items: Array<{
			value: string;
			label?: string;
			icon?: IconProps['name'];
			disabled?: boolean;
			description?: string;
			detail?: string;
			avatar?: AvatarProps;
			chip?: string;
		}>;
	}>;
	value: Array<string>;
	onValueChange: (...args: never[]) => unknown;
	searchPlaceholder: string;
	resultCount: number;
};
export type FooterProps = {
	brand: {
		title: string;
		src: string;
	};
	actions?: Array<{
		value: string;
		url?: string;
		variant?: NonNullable<ButtonProps['variant']>;
		target?: string;
		icon?: IconProps['name'];
	}>;
	about?: string;
	socials?: Array<{
		value: string;
		url: string;
		icon: IconProps['name'];
	}>;
	navColumns?: Array<{
		title: string;
		links: Array<{
			value: string;
			url: string;
		}>;
	}>;
	legalLinks?: Array<{
		value: string;
		url: string;
	}>;
};
export type FormProps = {
	onSubmit: (...args: never[]) => unknown;
	className?: string;
	children?: ReactNode;
	ref?: unknown;
};
export type GoldLinesProps = {
	variant?: 'card' | 'stage' | 'splash' | 'print';
};
export type HintProps = {
	text: string;
	icon?: IconProps['name'];
};
export type IconFactListProps = {
	items: Array<{
		icon: IconProps['name'];
		lead?: string;
		value: string;
		url?: string;
		note?: string;
		placeholder?: string;
	}>;
};
export type IconMarkProps = {
	icon?: IconProps['name'];
	value?: number;
	size?: 24 | 32 | 40 | 48 | 64;
	tone?: 'default' | 'muted' | 'yellow' | 'green' | 'orange' | 'red' | 'purple' | 'dark';
	shape?: 'circle' | 'square';
};
export type IconProps = {
	name: 'archive' | 'arrow-down' | 'arrow-left' | 'arrow-left-right' | 'arrow-right' | 'arrow-up' | 'arrow-up-right' | 'at-sign' | 'ban' | 'bell' | 'bell-off' | 'bold' | 'book' | 'bookmark' | 'box' | 'branch' | 'brush' | 'building' | 'calendar' | 'calendar-plus' | 'camera' | 'camera-off' | 'car' | 'chat' | 'check' | 'check-check' | 'chevron-down' | 'chevron-left' | 'chevron-right' | 'chevron-up' | 'chevrons-left' | 'chevrons-right' | 'circle-dot' | 'clapperboard' | 'clipboard' | 'clock' | 'close' | 'copy' | 'discord' | 'door' | 'dots' | 'download' | 'edit' | 'enter' | 'eraser' | 'error' | 'expand' | 'euro' | 'external-link' | 'eye' | 'eye-off' | 'file' | 'file-text' | 'film' | 'filter' | 'flag' | 'folder' | 'gamepad' | 'gem' | 'globe' | 'grip' | 'hash' | 'heart' | 'heart-filled' | 'highlighter' | 'history' | 'home' | 'id-card' | 'image' | 'inbox' | 'info' | 'instagram' | 'italic' | 'layers' | 'layout-grid' | 'link' | 'list' | 'list-filter' | 'list-plus' | 'lock' | 'logout' | 'mail' | 'mail-unread' | 'map-pin' | 'menu' | 'minus' | 'monitor' | 'paperclip' | 'pause' | 'paw-print' | 'play' | 'phone' | 'plug' | 'plus' | 'rotate' | 'presentation' | 'qr-code' | 'redo' | 'reply' | 'scan-line' | 'search' | 'send' | 'settings' | 'share' | 'shield' | 'smartphone' | 'sliders' | 'sparkle' | 'square-check' | 'square-plus' | 'stack' | 'star' | 'success' | 'sun' | 'tablet' | 'text-cursor' | 'ticket' | 'tiktok' | 'timer' | 'toggle' | 'trash' | 'tv' | 'undo' | 'upload' | 'user' | 'user-search' | 'users' | 'volume' | 'warning' | 'zap';
	className?: string;
};
export type InlineErrorProps = {
	text: string;
	onRetry?: (...args: never[]) => unknown;
};
export type InteractiveProps = {
	url?: string;
	target?: string;
	download?: boolean;
	isSponsored?: boolean;
	isScrollKept?: boolean;
	type?: 'button' | 'submit' | 'reset';
	disabled?: boolean;
	isPending?: boolean;
	icon?: IconProps['name'];
	value?: string;
	ariaLabel?: string;
	ariaExpanded?: boolean;
	ariaCurrent?: 'page' | 'step' | 'location' | 'date' | 'time' | 'true';
	ariaPressed?: boolean;
	onClick?: (...args: never[]) => unknown;
	className?: string;
	children?: ReactNode;
	ref?: unknown;
} & Omit<HTMLAttributes<HTMLElement>, 'url' | 'target' | 'download' | 'isSponsored' | 'isScrollKept' | 'type' | 'disabled' | 'isPending' | 'icon' | 'value' | 'ariaLabel' | 'ariaExpanded' | 'ariaCurrent' | 'ariaPressed' | 'onClick' | 'className' | 'children' | 'ref'>;
export type JsonLdProps = {
	data: Record<string, unknown>;
};
export type LetterMarkProps = {
	value: string;
	tone: 'plum' | 'purple' | 'blue' | 'teal' | 'green' | 'yellow' | 'orange' | 'red';
	src?: string;
	size?: 32 | 40 | 48 | 52 | 56;
};
export type LinkProps = {
	url?: string;
	target?: string;
	download?: boolean;
	isSponsored?: boolean;
	isScrollKept?: boolean;
	type?: NonNullable<InteractiveProps['type']>;
	disabled?: boolean;
	isPending?: boolean;
	icon?: IconProps['name'];
	value: string;
	ariaLabel?: string;
	ariaExpanded?: boolean;
	ariaCurrent?: NonNullable<InteractiveProps['ariaCurrent']>;
	ariaPressed?: boolean;
	onClick?: (...args: never[]) => unknown;
	className?: string;
	iconPosition?: 'start' | 'end';
};
export type ListItemProps = {
	title: string;
	count?: number;
	sub?: string;
	avatar?: AvatarProps;
	mark?: IconMarkProps;
	icon?: IconProps['name'];
	time?: {
		from: string;
		until?: string;
	};
	tag?: TagProps;
	value?: string;
	actions?: Array<ButtonProps>;
	menuItems?: Array<{
		label: string;
		icon?: IconProps['name'];
		color?: string;
		description?: string;
		count?: number;
		checked?: boolean;
		isDanger?: boolean;
		disabled?: boolean;
		shortcut?: string;
		url?: string;
		onClick?: (...args: never[]) => unknown;
	}>;
	trailingIcon?: IconProps['name'];
	url?: string;
	onClick?: (...args: never[]) => unknown;
	isDanger?: boolean;
	isMuted?: boolean;
	isNew?: boolean;
};
export type LogoProps = {
	media: MediaProps;
};
export type MarkedTextProps = {
	text: string;
	query: string;
};
export type MediaProps = {
	type?: 'image' | 'video';
	src: string;
	alt?: string;
	variant?: 'framed' | 'plain';
	ratio?: '1by1' | '2by3' | '3by1' | '3by4' | '4by3' | '4by5' | '9by4' | '16by7' | '16by9' | '16by10' | {
		default?: '1by1' | '4by3' | '3by4' | '2by3' | '4by5' | '16by10' | '16by9' | '16by7' | '9by4' | '3by1';
		tablet?: '1by1' | '4by3' | '3by4' | '2by3' | '4by5' | '16by10' | '16by9' | '16by7' | '9by4' | '3by1';
		desktop?: '1by1' | '4by3' | '3by4' | '2by3' | '4by5' | '16by10' | '16by9' | '16by7' | '9by4' | '3by1';
	};
	size?: number | {
		default: number;
		tablet?: number;
		desktop?: number;
	};
	mode?: 'fill' | 'fit';
	crop?: string | {
		default?: string;
		tablet?: string;
		desktop?: string;
	};
	poster?: string;
	autoplay?: boolean;
	caption?: string;
	isEager?: boolean;
	isInstant?: boolean;
	className?: string;
};
export type MenuFeaturedProps = {
	imageUrl?: string;
	faces?: Array<AvatarProps>;
	caption: string;
	title: string;
	text?: string;
	action?: LinkProps;
};
export type MenuPanelProps = {
	id: string;
	open: boolean;
	onClose: (...args: never[]) => unknown;
	items: Array<{
		value: string;
		text?: string;
		url: string;
		menu?: {
			items: Array<{
				value: string;
				text?: string;
				url: string;
				count?: number;
				isActive?: boolean;
			}>;
			featured?: MenuFeaturedProps;
		};
		isActive?: boolean;
		hasNews?: boolean;
	}>;
	actions?: Array<ButtonProps>;
	layout?: 'columns' | 'list';
};
export type MenuProps = {
	items: Array<{
		label: string;
		icon?: IconProps['name'];
		color?: string;
		description?: string;
		count?: number;
		checked?: boolean;
		isDanger?: boolean;
		disabled?: boolean;
		shortcut?: string;
		url?: string;
		onClick?: (...args: never[]) => unknown;
	}>;
	value?: string;
	heading?: string;
	actions?: Array<{
		label: string;
		icon?: IconProps['name'];
		color?: string;
		description?: string;
		count?: number;
		checked?: boolean;
		isDanger?: boolean;
		disabled?: boolean;
		shortcut?: string;
		url?: string;
		onClick?: (...args: never[]) => unknown;
	}>;
	caption?: string;
	children?: ReactNode;
	triggerLabel?: string;
	open?: boolean;
	onValueChange?: (...args: never[]) => unknown;
	onOpenChange?: (...args: never[]) => unknown;
	isAtPointer?: boolean;
	isSheet?: boolean;
};
export type MetaProps = {
	items: Array<{
		icon?: IconProps['name'];
		text: string;
		url?: string;
		tone?: NonNullable<TagProps['tone']>;
	}>;
};
export type ModalProps = {
	open: boolean;
	title: string;
	text?: string;
	avatar?: AvatarProps;
	children?: ReactNode;
	variant?: 'default' | 'danger';
	size?: 'default' | 'wide';
	isDrawer?: boolean;
	confirmLabel?: string;
	confirmIcon?: IconProps['name'];
	isConfirmDisabled?: boolean;
	isConfirmPending?: boolean;
	isSaving?: boolean;
	cancelLabel?: string;
	action?: ButtonProps;
	onConfirm?: (...args: never[]) => unknown;
	onClose: (...args: never[]) => unknown;
	className?: string;
};
export type NavigationProps = {
	brand: {
		title: string;
		src: string;
	};
	items?: Array<{
		value: string;
		text?: string;
		url: string;
		menu?: {
			items: Array<{
				value: string;
				text?: string;
				url: string;
				count?: number;
				isActive?: boolean;
			}>;
			featured?: MenuFeaturedProps;
		};
		isActive?: boolean;
		hasNews?: boolean;
	}>;
	login?: {
		value: string;
		url: string;
	};
	dashboard?: {
		value: string;
		url: string;
	};
	support?: {
		value: string;
		url: string;
	};
	action?: {
		value: string;
		url: string;
	};
};
export type NextConCardProps = {
	day: string;
	month: string;
	title: string;
	sub: string;
	tags?: Array<string>;
	action?: {
		value: string;
		url?: string;
		variant?: NonNullable<ButtonProps['variant']>;
		target?: string;
		icon?: IconProps['name'];
	};
};
export type NoteProps = {
	title: string;
	text?: string;
	action?: {
		value: string;
		url?: string;
		variant?: NonNullable<ButtonProps['variant']>;
		target?: string;
		icon?: IconProps['name'];
	};
	actionStyle?: 'button' | 'link';
	className?: string;
};
export type NotificationProps = Record<string, never>;
export type NumberFieldProps = {
	value: number | null;
	onValueChange: (...args: never[]) => unknown;
	min?: number;
	max?: number;
	step?: number;
	isMoney?: boolean;
	disabled?: boolean;
	readOnly?: boolean;
	size?: 'compact' | 'default' | 'large' | 'small';
};
export type NumberTileProps = {
	label?: string;
	value: string | number;
	format?: (...args: never[]) => unknown;
	change?: {
		value: string;
		tone?: 'good' | 'bad' | 'neutral';
	};
	context?: string;
	progress?: ProgressProps;
};
export type PhotoCardProps = {
	title: string;
	line?: string;
	media?: MediaProps;
	placeholder?: NonNullable<PhotoPlaceholderProps['name']>;
	url?: string;
	isTextOnTop?: boolean;
	className?: string;
};
export type PhotoFieldProps = {
	media?: MediaProps;
	name: string;
	text?: string;
	disabled?: boolean;
	onReplace: (...args: never[]) => unknown;
	onRemove: (...args: never[]) => unknown;
};
export type PhotoPlaceholderProps = {
	media?: MediaProps;
	name?: 'online' | 'creative' | 'dusk' | 'clay' | 'butter' | 'sage';
	size?: number | {
		default: number;
		tablet?: number;
		desktop?: number;
	};
	ratio?: '1by1' | '2by3' | '3by1' | '3by4' | '4by3' | '4by5' | '9by4' | '16by7' | '16by9' | '16by10' | {
		default?: '1by1' | '4by3' | '3by4' | '2by3' | '4by5' | '16by10' | '16by9' | '16by7' | '9by4' | '3by1';
		tablet?: '1by1' | '4by3' | '3by4' | '2by3' | '4by5' | '16by10' | '16by9' | '16by7' | '9by4' | '3by1';
		desktop?: '1by1' | '4by3' | '3by4' | '2by3' | '4by5' | '16by10' | '16by9' | '16by7' | '9by4' | '3by1';
	};
};
export type PhotoViewerProps = {
	open: boolean;
	onOpenChange: (...args: never[]) => unknown;
	title: string;
	items: Array<MediaProps>;
	value?: number;
	onValueChange: (...args: never[]) => unknown;
};
export type PillProps = {
	url?: string;
	target?: string;
	download?: boolean;
	isSponsored?: boolean;
	isScrollKept?: boolean;
	type?: NonNullable<InteractiveProps['type']>;
	disabled?: boolean;
	isPending?: boolean;
	icon?: IconProps['name'];
	value: string;
	ariaLabel?: string;
	ariaExpanded?: boolean;
	ariaCurrent?: NonNullable<InteractiveProps['ariaCurrent']>;
	ariaPressed?: boolean;
	onClick?: (...args: never[]) => unknown;
	className?: string;
	count?: number;
	isCountApart?: boolean;
	isActive?: boolean;
};
export type PlaceholderPageProps = Record<string, never>;
export type PopoverProps = {
	open: boolean;
	onOpenChange: (...args: never[]) => unknown;
	trigger: ReactNode;
	title: string;
	text?: string;
	avatar?: AvatarProps;
	children: ReactNode;
	confirmLabel?: string;
	isConfirmDisabled?: boolean;
	isConfirmPending?: boolean;
	onConfirm?: (...args: never[]) => unknown;
	cancelLabel?: string;
	action?: ButtonProps;
	note?: string;
	variant?: 'panel' | 'list';
	className?: string;
};
export type PreviewBarProps = {
	text: string;
	actions: Array<ButtonProps>;
};
export type PrintHeadProps = {
	text: string;
};
export type PrintSheetProps = {
	children: ReactNode;
	onDone: (...args: never[]) => unknown;
	className?: string;
};
export type ProgressProps = {
	value?: number;
	max?: number;
	ariaLabel?: string;
};
export type QueryContentProps = {
	query: {
		status: 'pending' | 'error' | 'success';
		data: unknown;
		refetch: (...args: never[]) => unknown;
	};
	failedText: string;
	children: (...args: never[]) => unknown;
};
export type QuoteCardProps = {
	quote: string;
	member: {
		name: string;
		detail?: string;
	};
	className?: string;
};
export type QuoteProps = {
	text: string;
};
export type RadioGroupProps = {
	items: Array<{
		value: string;
		label: string;
		icon?: IconProps['name'];
		disabled?: boolean;
		description?: string;
		media?: MediaProps;
		heading?: string;
		letterMark?: LetterMarkProps;
		error?: string;
	}>;
	value: string;
	onValueChange: (...args: never[]) => unknown;
	variant?: 'default' | 'card' | 'box' | 'list' | 'face' | 'tile';
	columns?: 2 | 3;
	controlPosition?: 'start' | 'end';
	ariaLabel?: string;
	'aria-labelledby'?: string;
};
export type RatingProps = {
	value: number;
	max?: number;
	ariaLabel?: string;
};
export type RichTextFieldProps = {
	value: string;
	onValueChange: (...args: never[]) => unknown;
	ariaLabel: string;
	tokens?: Array<{
		value: string;
		text: string;
	}>;
	placeholder?: string;
	variant?: 'field' | 'plain';
	barTarget?: HTMLElement | null;
	isReadOnly?: boolean;
	media?: MediaProps;
};
export type SearchChoiceProps = {
	label: string;
	placeholder: string;
	query: string;
	items: Array<{
		value: string;
		label: string;
		icon?: IconProps['name'];
		disabled?: boolean;
		description?: string;
		media?: MediaProps;
		heading?: string;
		letterMark?: LetterMarkProps;
		error?: string;
	}>;
	value?: string;
	controlPosition?: 'start' | 'end';
	action?: ListItemProps;
	status?: 'none' | 'failed';
	noneText: string;
	failedText?: string;
	onQueryChange: (...args: never[]) => unknown;
	onValueChange: (...args: never[]) => unknown;
	onRetry?: (...args: never[]) => unknown;
};
export type SearchFieldProps = {
	value: string;
	placeholder: string;
	ariaLabel: string;
	onValueChange: (...args: never[]) => unknown;
	results?: {
		sections: Array<{
			heading: string;
			items: Array<{
				key: string;
				icon: IconProps['name'];
				title: string;
				text?: string;
				kind?: string;
				detail?: string;
				onClick: (...args: never[]) => unknown;
			}>;
		}>;
		emptyText: string;
		action?: {
			value: string;
			onClick: (...args: never[]) => unknown;
		};
	};
	chip?: {
		value: string;
		icon: IconProps['name'];
		onRemove: (...args: never[]) => unknown;
	};
};
export type SectionHeadProps = {
	label?: string;
	title: string;
	intro?: string;
	link?: {
		value: string;
		url: string;
	};
	action?: {
		value: string;
		url?: string;
		variant?: NonNullable<ButtonProps['variant']>;
		target?: string;
		icon?: IconProps['name'];
	};
	level?: 1 | 2;
	size?: NonNullable<TitleProps['size']>;
	className?: string;
};
export type SectionProps = {
	element?: unknown;
	colorset?: 'white' | 'light' | 'secondary' | 'primary' | 'yellow' | 'dark';
	size?: 's' | 'm' | 'l';
	id?: string;
	children?: ReactNode;
	className?: string;
};
export type SegmentedControlProps = {
	items: Array<{
		value: string;
		label: string;
		count?: number;
		sub?: string;
		icon?: IconProps['name'];
	}>;
	value: string;
	ariaLabel: string;
	onValueChange: (...args: never[]) => unknown;
	size?: 'default' | 'compact' | 'large';
	variant?: 'track' | 'pills' | 'tabs';
	disabled?: boolean;
};
export type SelectProps = {
	items?: Array<{
		value: string;
		label?: string;
		icon?: IconProps['name'];
		disabled?: boolean;
	} | {
		label: string;
		items: Array<{
			value: string;
			label?: string;
			icon?: IconProps['name'];
			disabled?: boolean;
		}>;
	}>;
	size?: NonNullable<TextInputProps['size']>;
	variant?: 'field' | 'chip';
	placeholder?: string;
	value: string | null;
	onValueChange: (...args: never[]) => unknown;
	name?: string;
	disabled?: boolean;
	required?: boolean;
	ariaLabel?: string;
};
export type ShortcutProps = {
	value: string;
};
export type SidePanelProps = {
	title: string;
	text: string;
	tag?: TagProps;
	children: ReactNode;
	confirmLabel?: string;
	isConfirmDisabled?: boolean;
	isConfirmPending?: boolean;
	isSaving?: boolean;
	onConfirm?: (...args: never[]) => unknown;
	action?: ButtonProps;
	isSheet?: boolean;
	onClose?: (...args: never[]) => unknown;
	className?: string;
};
export type SiteFrameProps = {
	navigation?: NavigationProps;
	footer?: FooterProps;
	children: ReactNode;
};
export type SkeletonProps = {
	width?: string;
	height?: string;
};
export type SlidingRowProps = {
	items: Array<{
		value: string;
		media?: MediaProps;
	}>;
	direction?: 'left' | 'right';
	isPaused?: boolean;
	className?: string;
};
export type SpinnerProps = {
	ariaLabel: string;
};
export type SplashStageProps = {
	greeting?: string;
	isLeaving?: boolean;
};
export type StackProps = {
	children?: ReactNode;
	className?: string;
};
export type StampProps = {
	value?: string;
	text?: string;
	label?: string;
	title?: string;
	sub?: string;
	tone?: LetterMarkProps['tone'];
	isUpcoming?: boolean;
	size?: 's' | 'm' | 'l';
};
export type StatusBarFillProps = Record<string, never>;
export type StepBarProps = {
	value: number;
	count: number;
};
export type StepPictureProps = {
	step: 'invite';
	server: string;
	online: string;
	members: string;
	button: string;
} | {
	step: 'rules';
	channel: string;
	rules: Array<string>;
	agreement: string;
	question: string;
	roles: Array<{
		name: string;
		isPicked?: boolean;
	}>;
} | {
	step: 'general';
	channel: string;
	messages: Array<{
		name: string;
		text: string;
	}>;
} | {
	step: 'login';
	address: string;
	title: string;
	text: string;
	button: string;
};
export type StepsProps = {
	items: Array<{
		value: string;
		isSkipped?: boolean;
	}>;
	current?: number;
	ariaLabel: string;
};
export type SwiperProps = {
	children: ReactNode;
	title?: string;
	link?: {
		value: string;
		url: string;
	};
	ariaLabel?: string;
	className?: string;
};
export type SwitchProps = {
	label: string;
	description?: string;
	checked: boolean;
	onCheckedChange: (...args: never[]) => unknown;
	disabled?: boolean;
	size?: 'default' | 'compact';
};
export type TabsProps = {
	items: Array<{
		label: string;
		url: string;
		count?: number;
	}>;
	value?: number;
	ariaLabel?: string;
	className?: string;
};
export type TagProps = {
	value: string;
	tone?: 'default' | 'purple' | 'butter' | 'glass' | 'good' | 'good-text' | 'yellow' | 'red' | 'open' | 'expired' | 'count' | 'ink';
	icon?: IconProps['name'];
	size?: 'default' | 'small';
	isPill?: boolean;
	look?: 'tinted' | 'control';
};
export type TextAreaProps = {
	ref?: unknown;
	rows?: number;
	className?: string;
	size?: NonNullable<TextInputProps['size']>;
	onValueChange?: (...args: never[]) => unknown;
} & Omit<TextareaHTMLAttributes<HTMLElement>, 'ref' | 'rows' | 'className' | 'size' | 'onValueChange' | 'onChange'>;
export type TextInputProps = {
	ref?: unknown;
	className?: string;
	type?: string;
	onClick?: (...args: never[]) => unknown;
	size?: 'default' | 'small' | 'compact';
	variant?: 'field' | 'plain';
	icon?: IconProps['name'];
	prefix?: string;
	onValueChange?: (...args: never[]) => unknown;
} & Omit<InputHTMLAttributes<HTMLElement>, 'ref' | 'className' | 'type' | 'onClick' | 'size' | 'variant' | 'icon' | 'prefix' | 'onValueChange' | 'onChange'>;
export type TextToolbarProps = {
	items?: Array<{
		value: string;
		icon?: IconProps['name'];
		isPressed?: boolean;
		position?: 'start' | 'end';
		onClick: (...args: never[]) => unknown;
	}>;
	isLinkOpen: boolean;
	onLinkOpenChange: (...args: never[]) => unknown;
	onChange: (...args: never[]) => unknown;
	linkPattern?: RegExp;
	linkPlaceholder?: string;
	variant?: 'dark' | 'plain';
};
export type TimelineItemProps = {
	title: string;
	sub?: string;
	link?: LinkProps;
	text?: string;
	quote?: string;
	icon: IconProps['name'];
	tone?: NonNullable<IconMarkProps['tone']>;
	isQuiet?: boolean;
	actions?: Array<ButtonProps>;
	menuItems?: Array<{
		label: string;
		icon?: IconProps['name'];
		color?: string;
		description?: string;
		count?: number;
		checked?: boolean;
		isDanger?: boolean;
		disabled?: boolean;
		shortcut?: string;
		url?: string;
		onClick?: (...args: never[]) => unknown;
	}>;
	children?: ReactNode;
};
export type TitleProps = {
	value?: string;
	text?: string;
	size?: 'jumbo' | 'display' | 'headline' | 1 | 2 | 3 | 4 | 'part' | 'card' | 'section' | 'caption' | 'caption-caps';
	element?: unknown;
	id?: string;
	className?: string;
};
export type ToolBarProps = {
	action: ButtonProps;
	title?: string;
	clock?: {
		value: string;
		left?: number;
		tone?: 'waiting' | 'running' | 'ending';
		action?: ButtonProps;
	};
	tag?: TagProps;
	tagAction?: {
		ariaLabel: string;
		onClick: (...args: never[]) => unknown;
	};
	actions?: Array<ButtonProps>;
	menuItems?: Array<{
		label: string;
		icon?: IconProps['name'];
		color?: string;
		description?: string;
		count?: number;
		checked?: boolean;
		isDanger?: boolean;
		disabled?: boolean;
		shortcut?: string;
		url?: string;
		onClick?: (...args: never[]) => unknown;
	}>;
	logoUrl?: string;
};
export type UserChipProps = {
	name: string;
	detail?: string;
	avatarUrl?: string;
	url?: string;
};
export type VideoLightboxProps = {
	open: boolean;
	onOpenChange: (...args: never[]) => unknown;
	src?: string;
	poster?: string;
	title?: string;
};
export type ViewfinderProps = {
	videoRef: unknown;
	hint: string;
	icon?: IconProps['name'];
	tone?: 'yellow' | 'good' | 'red';
	children?: ReactNode;
};
export type VisuallyHiddenProps = {
	value: string;
	id?: string;
	className?: string;
};
