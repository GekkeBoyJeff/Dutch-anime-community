'use client';

// DashboardHeader is the same header on every page of the dashboard, so it always says where you are: on the page
// colour above the page's white panel (where the frame draws gold dots and DAC's logo faint behind it at the right),
// the breadcrumb (with a way back on a detail), then the title large and heavy with its facts, the actions, a search over the page and the
// tabs of a detail. It reads the same modules and path as DashboardMenu (through findPlace), so the two can never say
// different things. Below the desktop width it puts its buttons in the tab bar at the bottom instead (useTabBarSlot). A
// page that opens with a name or a greeting has no breadcrumb and its buttons under its title, and a page whose content
// names itself has only the breadcrumb (DashboardHeaderVariant).

import { createPortal } from 'react-dom';

import { useTabBarSlot } from '@/hooks/useTabBarSlot';
import { classNames } from '@/lib/classNames';
import { findPlace } from '@/lib/dashboardModules';
import type { DashboardModule } from '@/lib/dashboardModules';
import Avatar from '@/materials/basics/Avatar/Avatar';
import type { AvatarProps } from '@/materials/basics/Avatar/Avatar';
import Breadcrumb from '@/materials/basics/Breadcrumb/Breadcrumb';
import type { Crumb } from '@/materials/basics/Breadcrumb/Breadcrumb';
import Button from '@/materials/basics/Button/Button';
import type { ButtonProps } from '@/materials/basics/Button/Button';
import LetterMark from '@/materials/basics/LetterMark/LetterMark';
import type { LetterMarkProps } from '@/materials/basics/LetterMark/LetterMark';
import Media from '@/materials/basics/Media/Media';
import type { MediaProps } from '@/materials/basics/Media/Media';
import Meta from '@/materials/basics/Meta/Meta';
import type { MetaItem } from '@/materials/basics/Meta/Meta';
import Tag from '@/materials/basics/Tag/Tag';
import type { TagProps } from '@/materials/basics/Tag/Tag';
import Title from '@/materials/basics/Title/Title';
import Menu from '@/materials/components/Menu/Menu';
import type { MenuItem } from '@/materials/components/Menu/Menu';
import Tabs from '@/materials/components/Tabs/Tabs';
import SearchField from '@/materials/dashboard/SearchField/SearchField';
import type { SearchFieldProps } from '@/materials/dashboard/SearchField/SearchField';

// One part of a detail, shown as a tab under the title ("Rooster").
export type HeaderTab = {
	// The name of the part.
	label: string;
	// Where the part is. The tab whose url is the current path is marked; without one, the first.
	url: string;
	// How many things wait in the part, or how many it holds, beside its name ("Rooster 1", "Documenten 14"). Defaults
	// to none.
	count?: number;
};

// Where a button of the header goes below the desktop width, where the tab bar is (on a phone and a tablet): in the
// row at the top of the tab bar's card ('bottom'), where only the main one has its words; in that row with its words
// too, beside the main one ('beside'), for a second way on that is used as much, such as "Mailen" beside "Bellen"; in
// the header, under the title on a phone and beside it on a
// tablet ('inline'); on a phone only, beside the title at the right ('title'), for a control the page shows in its own
// place from the tablet up, such as the Filter of a list; or nowhere ('none'), for a button a phone does without, such
// as "Annuleren" beside "Opslaan", whose changes the page's way back leaves behind.
export type HeaderActionPlace = 'bottom' | 'beside' | 'inline' | 'title' | 'none';

// One button of the header: everything a Button takes, plus where it goes below the desktop width. The main one in the
// tab bar, the last that does not stand beside it, is wide unless its isWide is false: then it floats at the right above the tab bar, at its own
// width, without the card behind it.
export type HeaderAction = ButtonProps & {
	// Where the button goes below the desktop width (see HeaderActionPlace); with 'title' it shows on a phone only, with
	// 'none' only from the desktop width up. Defaults to 'bottom'.
	mobilePlace?: HeaderActionPlace;
	// Shows the button only below the desktop width, for one a computer does not need, such as "Instellingen" for a
	// post, which a computer shows beside the editor. Defaults to false.
	isMobileOnly?: boolean;
};

// Where a page is in a row of steps, such as the seven of a new edition.
export type HeaderStep = {
	// Its number, counted from 1.
	number: number;
	// How many steps there are.
	count: number;
	// Its name ("Naam en foto").
	label: string;
	// A word after the name ("niet verplicht"). Defaults to none.
	note?: string;
};

// How the header looks. Each stands on the page colour above the white panel (DashboardPage places it there):
// default: the breadcrumb (on a detail with the way back before it), the title with its facts, the actions at its
// right and the tabs at its foot.
// hero: for a page that opens with the member's name or a greeting: the title, its facts as one line joined by a dot
// (without their icons), and the actions under them, in the header at every width. It has no breadcrumb, tag, photo,
// face or tabs.
// breadcrumb: only the way back and the breadcrumb, for a page whose content names it itself (a dark block with the
// page's word in it): the title is only read out, as the page's heading. It has no facts, tag, photo, face, actions or
// tabs.
export type DashboardHeaderVariant = 'default' | 'hero' | 'breadcrumb';

export type DashboardHeaderProps = {
	// The same modules the menu gets, so the header and the menu always agree on where you are.
	modules: DashboardModule[];
	// The same "Jij" module the menu gets.
	ownModule: DashboardModule;
	// The path of the page on screen, with its query ("/dashboard/evenementen/evenement/?id=dcc-winter").
	currentPath: string;
	// The title, for a detail ("Dutch Comic Con winter") or a page with a title of its own ("Start"). Defaults to the
	// page you are on.
	title?: string;
	// The detail's name in the breadcrumb, when the title is not its name, such as the amount of a declaration.
	// Defaults to the title.
	crumb?: string;
	// For a detail inside a detail, such as all answers to one question of a survey: the detail it belongs to, as a
	// step in the breadcrumb that the way back leads to. Leave it out for a plain detail.
	parent?: Crumb;
	// The facts under the title, such as the date and the place of an event; never a paragraph. Defaults to none.
	facts?: MetaItem[];
	// A tag beside the title, such as the kind of event ("Con"). It is always drawn as a pill.
	tag?: TagProps;
	// A photo before the title, such as the event's. Leave it out for a page.
	media?: MediaProps;
	// The face of who the page is about: of a member (a member's dossier, Jij) their photo, or Amelia without one; of
	// someone without an account, such as a contact at a con, the letters of their name, on a phone above the title. Leave
	// it out for any other page.
	avatar?: AvatarProps;
	// For a con: its logo, or its short name ('DCC') in a square of its colour, before the title and on a phone above it;
	// the header sets its size. Leave it out for any other page.
	letterMark?: LetterMarkProps;
	// For a page in steps: which step is on screen, under the title with a bar that fills per step. Only below the desktop
	// width, where the page has no room for its list of steps; on a phone it takes the place of the facts. Defaults to
	// none.
	step?: HeaderStep;
	// The buttons on the right, the main one last, or before one that stands beside it. They only show with edit access
	// to the module (or on a page that is the viewer's own, see isOwn); with read access the header says "Alleen lezen"
	// instead. Below the desktop width each goes where its mobilePlace says, by default in the row at the top of the tab
	// bar. Defaults to none.
	actions?: HeaderAction[];
	// The parts of a detail, as tabs under the title ("Overzicht", "Programma", "Rooster" …). Defaults to none.
	tabs?: HeaderTab[];
	// A search over the page (SearchField), such as the forms of "Berichten › Formulieren": on a desktop at the right of
	// the title, before the actions; below it under the title and the tabs, at full width. Only the default header has
	// one. Defaults to none.
	search?: SearchFieldProps;
	// A page that is the viewer's own inside a module they only read, such as their own blocks at a con or signing up
	// for an event: it shows no "Alleen lezen" and does show the actions, because there they do change things.
	// Defaults to false.
	isOwn?: boolean;
	// How the header looks and where it stands (see DashboardHeaderVariant). Defaults to 'default'.
	variant?: DashboardHeaderVariant;
	// Shows the header only from the desktop width up, for a page that below it is one part on a screen of its own,
	// with its own way back, such as an open conversation in "Berichten"; below it the actions then stay out of the tab
	// bar too. Defaults to false.
	isDesktopOnly?: boolean;
};

// The props of the Button itself: an action without where it goes below the desktop width.
const getButtonProps = ({ mobilePlace, isMobileOnly, ...button }: HeaderAction): ButtonProps => button;

// The props of a button beside the title, or of the main one in the tab bar's card, where one that is only a line would
// be the faintest thing on the page colour or in the bar: it gets the fill of a control instead.
const getFilledButtonProps = (action: HeaderAction): ButtonProps => {
	const button = getButtonProps(action);

	return {
		...button,
		variant: button.variant === 'outline' ? 'secondary' : button.variant,
	};
};

// The actions in each of their places: beside the title on a phone, in the header's row of buttons (every other action
// on a desktop, below it only the inline ones) and in the tab bar below the desktop width.
type PlacedHeaderActions = {
	titleActions: HeaderAction[];
	rowActions: HeaderAction[];
	bottomActions: HeaderAction[];
	// Whether the header's row of buttons shows below the desktop width too, for its inline actions.
	hasInlineActions: boolean;
};

// Where each action goes (HeaderActionPlace). None shows for whoever may not change the page, and none goes to the tab
// bar while the header stands only from the desktop width up.
const placeHeaderActions = (actions: HeaderAction[], hasActions: boolean, isDesktopOnly: boolean): PlacedHeaderActions => {
	if (!hasActions) {
		return {
			titleActions: [],
			rowActions: [],
			bottomActions: [],
			hasInlineActions: false,
		};
	}

	const otherActions = actions.filter((action) => action.mobilePlace !== 'title');
	const rowActions = otherActions.filter((action) => !action.isMobileOnly);
	const bottomActions = otherActions.filter((action) => action.mobilePlace !== 'inline' && action.mobilePlace !== 'none');

	return {
		titleActions: actions.filter((action) => action.mobilePlace === 'title'),
		rowActions,
		bottomActions: isDesktopOnly ? [] : bottomActions,
		hasInlineActions: rowActions.some((action) => action.mobilePlace === 'inline'),
	};
};

// An action as an item of the ⋯ menu beside the main button: its name, its icon, red when it removes something. An
// item has no spinner, so an action whose save runs is off there until it is done.
const getMenuItem = (action: HeaderAction): MenuItem => ({
	label: action.value ?? action.ariaLabel ?? '',
	icon: action.icon,
	isDanger: action.variant === 'danger' || action.variant === 'text-danger',
	disabled: action.disabled || action.isPending,
	url: action.url,
	onClick: action.onClick,
});

type HeaderTrailProps = {
	// The steps of the breadcrumb, the last one the page you are on.
	items: Crumb[];
	// Where the way back leads. Defaults to none.
	backUrl?: string;
};

// The way back, on a detail, and the breadcrumb.
const HeaderTrail = ({
	items,
	backUrl,
}: HeaderTrailProps) => (
	<div className="dashboard-header-trail">
		{backUrl && (
			<Button
				variant="secondary"
				icon="arrow-left"
				ariaLabel="Terug"
				url={backUrl}
			/>
		)}
		<Breadcrumb
			items={items}
			icon="chevron-right"
		/>
	</div>
);

type HeroHeaderProps = {
	// The title: the member's name, or a greeting.
	title?: string;
	// The facts under the title, as one line.
	facts: MetaItem[];
	// The buttons under the facts, from left to right; none for who may not change the page.
	actions: HeaderAction[];
};

// The header of a page that opens with the member's name or a greeting ('hero'): the title, its facts as one line
// joined by a dot, and the buttons under them.
const HeroHeader = ({
	title,
	facts,
	actions,
}: HeroHeaderProps) => (
	<header className="dashboard-header is-hero">
		<Title
			text={title}
			size="headline"
			element="h1"
		/>
		{facts.length > 0 && (
			<p className="body dashboard-header-facts">{facts.map((fact) => fact.text).join(' · ')}</p>
		)}
		{actions.length > 0 && (
			<div className="dashboard-header-actions">
				{actions.map((action) => (
					<Button
						key={action.value}
						{...getButtonProps(action)}
					/>
				))}
			</div>
		)}
	</header>
);

// The main action in the tab bar's card: the last one that does not stand beside it.
const findMainAction = (actions: HeaderAction[]): HeaderAction | undefined => actions.findLast((action) => action.mobilePlace !== 'beside');

type StepProgressProps = {
	// The step on screen.
	step: HeaderStep;
};

// "Stap 2 van 7 · Naam en foto" with a bar in as many parts as there are steps. The line says it, so the bar is only
// seen.
const StepProgress = ({ step }: StepProgressProps) => (
	<div className="dashboard-header-step">
		<p className="body is-small">
			{`Stap ${step.number} van ${step.count} · `}
			<strong>{step.label}</strong>
			{step.note && ` · ${step.note}`}
		</p>
		<div
			className="dashboard-header-step-bar"
			aria-hidden="true"
		>
			{Array.from({ length: step.count }, (_, index) => (
				<span
					key={index}
					className={classNames('dashboard-header-step-part', index < step.number && 'is-done')}
				/>
			))}
		</div>
	</div>
);

type BottomActionsProps = {
	// The actions in the row at the top of the tab bar, the main one last.
	actions: HeaderAction[];
};

// Below the desktop width the actions are the top row of the tab bar's card, above its tabs, where a thumb reaches
// them. The main one, the last, is a wide button with its words, and one that asks to stand beside it shares the row
// with it, in the order the page gives them; the others are in a ⋯ menu at the end, so the row stays one button high
// however many there are. A main one that says it is not wide is a button of its own width that floats
// at the right above the tabs, over the page, without the card: data-floating tells the tab bar (useTabBarSlot).
const BottomActions = ({ actions }: BottomActionsProps) => {
	const mainAction = findMainAction(actions);
	const rowActions = actions.filter((action) => action === mainAction || action.mobilePlace === 'beside');
	const otherActions = actions.filter((action) => !rowActions.includes(action));

	if (!mainAction) {
		return null;
	}

	const isWide = mainAction.isWide ?? true;

	return (
		<div
			className="dashboard-header-bottom"
			data-floating={isWide ? undefined : true}
		>
			{rowActions.map((action) => (
				<Button
					key={action.value}
					{...(action === mainAction ? getFilledButtonProps(action) : getButtonProps(action))}
					isWide={isWide}
				/>
			))}
			{otherActions.length > 0 && (
				<Menu items={otherActions.map(getMenuItem)} />
			)}
		</div>
	);
};

const DashboardHeader = ({
	modules,
	ownModule,
	currentPath,
	title,
	crumb,
	parent,
	facts = [],
	tag,
	media,
	avatar,
	letterMark,
	step,
	actions = [],
	tabs = [],
	search,
	isOwn = false,
	variant = 'default',
	isDesktopOnly = false,
}: DashboardHeaderProps) => {
	const tabBarSlot = useTabBarSlot();
	const { module, page, isDetail } = findPlace([...modules, ownModule], currentPath);
	const pages = module?.pages ?? [];
	// The way back stands only on a detail, and leads one level up: to the detail a detail belongs to, else to the list.
	const backUrl = isDetail ? parent?.url ?? page?.url ?? module?.url : undefined;
	const isReadOnly = module?.access === 'read' && !isOwn;
	// Buttons are only for those who may change the module, or the page. Hiding them protects nothing; the database
	// does that.
	const hasActions = (module?.access === 'edit' || isOwn) && actions.length > 0;
	const { titleActions, rowActions, bottomActions, hasInlineActions } = placeHeaderActions(actions, hasActions, isDesktopOnly);
	const hasBottomActions = bottomActions.length > 0;
	// A main button that is not wide floats over the foot of the page, which then keeps room for it (DashboardPage).
	const hasFloatingAction = findMainAction(bottomActions)?.isWide === false;
	// A module's pages are tabs under the title below the desktop width (the menu lists them on a desktop), except a
	// page that is in the menu only: it has no tab to mark, so there it shows its own title, and the module in its
	// breadcrumb leads back.
	const tabPages = pages.filter((item) => !item.isMenuOnly);
	const isMenuOnlyPage = !isDetail && page?.isMenuOnly === true;
	const hasModuleTabs = tabs.length === 0 && !isDetail && !isMenuOnlyPage && tabPages.length > 1;
	// Where the pages are tabs, the title is the module and the tab marks the page; on a desktop it is the page. The facts
	// are about the page, so they show only where its title does.
	const hasModuleTitle = hasModuleTabs && !title;
	// The breadcrumb names the module and the page of a module with pages ("Geld › Declaraties"), and on a detail the
	// detail after them; a module without pages (Cons, Apps) has none on its own page. The first page of a module is
	// where the module itself opens, so on a detail under it the module's name already leads there and the page is not
	// named twice ("Leden › Name Surname", not "Leden › Iedereen › Name Surname").
	const crumbs: Crumb[] = [];
	const detailName = crumb ?? title;

	if (module && (isDetail || page)) {
		crumbs.push({
			value: module.label,
			url: module.url,
		});
	}

	if (page && (!isDetail || page !== pages[0])) {
		crumbs.push({
			value: page.label,
			url: page.url,
		});
	}

	if (isDetail && parent) {
		crumbs.push(parent);
	}

	if (isDetail && detailName) {
		crumbs.push({ value: detailName });
	}

	// The last step is the page you are on, so it is not a link.
	const trail = crumbs.map((crumb, index) => (index === crumbs.length - 1 ? { value: crumb.value } : crumb));
	// The tab whose url is the current path is marked; without one, the first.
	const currentTab = Math.max(tabs.findIndex((tab) => tab.url === currentPath), 0);
	const pageTitle = title ?? page?.label ?? module?.label;

	if (variant === 'hero') {
		return (
			<HeroHeader
				title={pageTitle}
				facts={facts}
				actions={hasActions ? actions : []}
			/>
		);
	}

	if (variant === 'breadcrumb') {
		return (
			<header className="dashboard-header">
				{trail.length > 0 && (
					<HeaderTrail
						items={trail}
						backUrl={backUrl}
					/>
				)}
				<Title
					text={pageTitle}
					element="h1"
					className="sr-only"
				/>
			</header>
		);
	}

	return (
		<header
			className={classNames(
				'dashboard-header',
				hasFloatingAction && 'has-floating-action',
				isDesktopOnly && 'is-hidden',
				search && 'has-search',
				hasModuleTitle && 'has-module-title',
				titleActions.length > 0 && 'has-title-actions',
				step && 'has-step',
			)}
		>
			{trail.length > 0 && (
				<HeaderTrail
					items={trail}
					backUrl={backUrl}
				/>
			)}

			<div className="dashboard-header-main">
				<div className={classNames('dashboard-header-identity', (letterMark || avatar?.name) && 'is-stacked')}>
					{media && (
						<Media
							{...media}
							variant="plain"
							size={64}
							ratio="1by1"
						/>
					)}
					{avatar && (
						<Avatar
							src={avatar.src}
							name={avatar.name}
							size={64}
						/>
					)}
					{letterMark && (
						<LetterMark
							{...letterMark}
							size={56}
						/>
					)}
					<div className="dashboard-header-text">
						<div className="dashboard-header-title">
							<h1 className="title is-headline">
								{hasModuleTitle && (
									<>
										<span className="dashboard-header-page-title">{page?.label}</span>
										<span className="dashboard-header-module-title">{module?.label}</span>
									</>
								)}
								{!hasModuleTitle && pageTitle}
							</h1>
							{tag && (
								<Tag
									{...tag}
									isPill
								/>
							)}
							{isReadOnly && (
								<Tag
									value="Alleen lezen"
									icon="eye"
									isPill
								/>
							)}
						</div>
						{facts.length > 0 && (
							<Meta items={facts} />
						)}
					</div>
				</div>

				{titleActions.length > 0 && (
					<div className="dashboard-header-title-actions">
						{titleActions.map((action) => (
							<Button
								key={action.ariaLabel ?? action.value}
								{...getFilledButtonProps(action)}
							/>
						))}
					</div>
				)}

				{rowActions.length > 0 && (
					<div className={classNames('dashboard-header-actions', !hasInlineActions && 'is-hidden')}>
						{rowActions.map((action) => (
							<Button
								key={action.value}
								{...getFilledButtonProps(action)}
								className={classNames(action.className, action.mobilePlace !== 'inline' && 'is-hidden')}
							/>
						))}
					</div>
				)}
			</div>

			{step && <StepProgress step={step} />}

			{hasBottomActions && tabBarSlot && createPortal(
				<BottomActions actions={bottomActions} />,
				tabBarSlot,
			)}

			{tabs.length > 0 && (
				<Tabs
					items={tabs}
					value={currentTab}
					ariaLabel={`Onderdelen van ${title}`}
				/>
			)}

			{hasModuleTabs && (
				<Tabs
					items={tabPages}
					value={tabPages.findIndex((item) => item === page)}
					ariaLabel={module?.label}
					className="is-hidden"
				/>
			)}

			{search && <SearchField {...search} />}
		</header>
	);
};

export default DashboardHeader;
