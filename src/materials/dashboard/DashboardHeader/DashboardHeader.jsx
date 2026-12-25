'use client';

import { createPortal } from 'react-dom';

import { PHONE_QUERY } from '@/design-system/breakpoints.mjs';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { useTabBarSlot } from '@/hooks/useTabBarSlot';
import { classNames } from '@/lib/classNames';
import { findPlace } from '@/lib/dashboardModules';
import Avatar from '@/materials/basics/Avatar/Avatar';
import Breadcrumb from '@/materials/basics/Breadcrumb/Breadcrumb';
import Button from '@/materials/basics/Button/Button';
import LetterMark from '@/materials/basics/LetterMark/LetterMark';
import Media from '@/materials/basics/Media/Media';
import Meta from '@/materials/basics/Meta/Meta';
import StepBar from '@/materials/basics/StepBar/StepBar';
import Tag from '@/materials/basics/Tag/Tag';
import Title from '@/materials/basics/Title/Title';
import Menu from '@/materials/components/Menu/Menu';
import Tabs from '@/materials/components/Tabs/Tabs';
import SearchField from '@/materials/dashboard/SearchField/SearchField';

// The props of the Button itself: an action without where it goes below the desktop width.
const getButtonProps = ({ mobilePlace, isMobileOnly, ...button }) => button;

// The props of a button beside the title, or of the main one in the tab bar's card, where one that is only a line would
// be the faintest thing on the page colour or in the bar: it gets the fill of a control instead.
const getFilledButtonProps = (action) => {
	const button = getButtonProps(action);

	return {
		...button,
		variant: button.variant === 'outline' ? 'secondary' : button.variant,
	};
};

// Off a phone an action that is not wide and goes to the tab bar stands beside the title instead, as an inline one
// does: only a phone floats the main one above the tab bar, and a desktop shows every action in its row anyway.
const placeBesideTitle = (action) => (action.isWide === false && (action.mobilePlace ?? 'bottom') === 'bottom'
	? {
		...action,
		mobilePlace: 'inline',
	}
	: action);

// Where each action goes. None shows for whoever may not change the page, and none goes to the tab bar while the header
// stands only from the desktop width up. It gives the actions in each of their places: beside the title on a phone, in
// the header's row of buttons (every other action on a desktop, below it only the inline ones) and in the tab bar below
// the desktop width; and whether that row shows below the desktop width too, for its inline actions (hasInlineActions).
// isPhone: whether the screen is a phone, the only width where a button that is not wide floats.
const placeHeaderActions = (actions, hasActions, isDesktopOnly, isPhone) => {
	if (!hasActions) {
		return {
			titleActions: [],
			rowActions: [],
			bottomActions: [],
			hasInlineActions: false,
		};
	}

	const placedActions = isPhone ? actions : actions.map(placeBesideTitle);
	const otherActions = placedActions.filter((action) => action.mobilePlace !== 'title');
	const rowActions = otherActions.filter((action) => !action.isMobileOnly);
	const bottomActions = otherActions.filter((action) => action.mobilePlace !== 'inline' && action.mobilePlace !== 'none');

	return {
		titleActions: placedActions.filter((action) => action.mobilePlace === 'title'),
		rowActions,
		bottomActions: isDesktopOnly ? [] : bottomActions,
		hasInlineActions: rowActions.some((action) => action.mobilePlace === 'inline'),
	};
};

// An action as an item of the ⋯ menu beside the main button: its name, its icon, red when it removes something. An
// item has no spinner, so an action whose save runs is off there until it is done.
const getMenuItem = (action) => ({
	label: action.value ?? action.ariaLabel ?? '',
	icon: action.icon,
	isDanger: action.variant === 'danger' || action.variant === 'text-danger',
	disabled: action.disabled || action.isPending,
	url: action.url,
	onClick: action.onClick,
});

// The way back, on a detail, and the breadcrumb.
const HeaderTrail = ({
	// The steps of the breadcrumb, the last one the page you are on.
	items,
	// Where the way back leads.
	backUrl,
}) => (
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

// The header of a page that opens with the member's name or a greeting ('hero'): the title, its facts as one line
// joined by a dot, and the buttons under them.
const HeroHeader = ({
	// The title: the member's name, or a greeting.
	title,
	// The facts under the title, as one line.
	facts,
	// The buttons under the facts, from left to right; none for who may not change the page.
	actions,
}) => (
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
const findMainAction = (actions) => actions.findLast((action) => action.mobilePlace !== 'beside');

// "Stap 2 van 7 · Naam en foto" over the bar of the steps.
const StepProgress = ({
	// The step on screen.
	step,
}) => (
	<div className="dashboard-header-step">
		<p className="body is-small">
			{`Stap ${step.number} van ${step.count} · `}
			<strong>{step.label}</strong>
			{step.note && ` · ${step.note}`}
		</p>
		<StepBar
			value={step.number}
			count={step.count}
		/>
	</div>
);

// Below the desktop width the actions are the top row of the tab bar's card, above its tabs, where a thumb reaches
// them. The main one, the last, is a wide button with its words, and one that asks to stand beside it shares the row
// with it, in the order the page gives them; the others are in a ⋯ menu at the end, so the row stays one button high
// however many there are. A main one that says it is not wide is a button of its own width that floats
// at the right above the tabs, over the page, without the card, on a phone only (placeBesideTitle): data-floating tells
// the tab bar (useTabBarSlot).
const BottomActions = ({
	// The actions in the row at the top of the tab bar, the main one last.
	actions,
}) => {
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

/**
 * DashboardHeader is the same header on every page of the dashboard, so it always says where you are: on the page
 * colour above the page's white panel (where the frame draws gold dots and DAC's logo faint behind it at the right),
 * the breadcrumb (with a way back on a detail), then the title large and heavy with its facts, the actions, a search
 * over the page and the tabs of a detail. It reads the same modules and path as DashboardMenu (through findPlace), so
 * the two can never say different things. Below the desktop width it puts its buttons in the tab bar at the bottom
 * instead (useTabBarSlot). A page that opens with a name or a greeting has no breadcrumb and its buttons under its
 * title, and a page whose content names itself has only the breadcrumb.
 */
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
}) => {
	const tabBarSlot = useTabBarSlot();
	const isPhone = useMediaQuery(PHONE_QUERY);
	const { module, page, isDetail } = findPlace([...modules, ownModule], currentPath);
	const pages = module?.pages ?? [];
	// The way back stands only on a detail, and leads one level up: to the detail a detail belongs to, else to the list.
	const backUrl = isDetail ? parent?.url ?? page?.url ?? module?.url : undefined;
	const isReadOnly = module?.access === 'read' && !isOwn;
	// Buttons are only for those who may change the module, or the page. Hiding them protects nothing; the database
	// does that.
	const hasActions = (module?.access === 'edit' || isOwn) && actions.length > 0;
	const { titleActions, rowActions, bottomActions, hasInlineActions } = placeHeaderActions(actions, hasActions, isDesktopOnly, isPhone);
	const hasBottomActions = bottomActions.length > 0;
	// A main button that is not wide floats over the foot of the page on a phone, which then keeps room for it
	// (DashboardPage).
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
	const crumbs = [];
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
				rowActions.length > 0 && 'has-actions',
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
