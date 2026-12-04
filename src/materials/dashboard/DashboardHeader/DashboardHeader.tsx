'use client';

// DashboardHeader is the same header on every page of the dashboard, so it always says where you are: a way back, the
// breadcrumb, the title with its facts, the actions and the tabs of a detail. It reads the same modules and path as
// DashboardMenu (through findPlace), so the two can never say different things. It runs in the browser ('use client')
// because it tells the dashboard's layout when it shows its bar of actions.

import { useContext, useLayoutEffect } from 'react';

import { DashboardContext } from '@/hooks/useDashboard';
import { classNames } from '@/lib/classNames';
import { findPlace } from '@/lib/dashboardModules';
import type { DashboardModule } from '@/lib/dashboardModules';
import Avatar from '@/materials/basics/Avatar/Avatar';
import type { AvatarProps } from '@/materials/basics/Avatar/Avatar';
import Breadcrumb from '@/materials/basics/Breadcrumb/Breadcrumb';
import type { Crumb } from '@/materials/basics/Breadcrumb/Breadcrumb';
import Button from '@/materials/basics/Button/Button';
import type { ButtonProps } from '@/materials/basics/Button/Button';
import Media from '@/materials/basics/Media/Media';
import Meta from '@/materials/basics/Meta/Meta';
import type { MetaItem } from '@/materials/basics/Meta/Meta';
import Tag from '@/materials/basics/Tag/Tag';
import type { TagProps } from '@/materials/basics/Tag/Tag';
import Tabs from '@/materials/components/Tabs/Tabs';

// One part of a detail, shown as a tab under the title ("Rooster").
export type HeaderTab = {
	// The name of the part.
	label: string;
	// Where the part is. The tab whose url is the current path is marked; without one, the first.
	url: string;
	// How many things wait in the part, beside its name ("Rooster 1"). Defaults to none: nothing waits.
	count?: number;
};

// Where a button of the header goes on a phone: in the bar at the bottom of the screen ('bar'), under the title as on
// a computer ('inline'), or nowhere ('hidden'), for a button the phone does without or shows in another way.
export type HeaderActionPlace = 'bar' | 'inline' | 'hidden';

// One button of the header: everything a Button takes, plus where it goes on a phone.
export type HeaderAction = ButtonProps & {
	// Where the button goes on a phone (see HeaderActionPlace). Defaults to 'bar'.
	phonePlace?: HeaderActionPlace;
	// Only a phone shows the button, for one a computer does not need, such as "Instellingen" for a post, which a
	// computer shows beside the editor. Defaults to false.
	isPhoneOnly?: boolean;
};

export type DashboardHeaderProps = {
	// The same modules the menu gets, so the header and the menu always agree on where you are.
	modules: DashboardModule[];
	// The same "Jij" module the menu gets. Leave it out for a page that is never in "Jij", such as a placeholder page.
	ownModule?: DashboardModule;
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
	pictureUrl?: string;
	// The face of the member the page is about (a member's dossier, Jij): their photo, or Amelia without one. Leave it
	// out for any other page.
	avatar?: AvatarProps;
	// The buttons on the right, the main one last. They only show with edit access to the module (or on a page that is
	// the viewer's own, see isOwn); with read access the header says "Alleen lezen" instead. On a phone each goes where
	// its phonePlace says, by default the bar at the bottom. Defaults to none.
	actions?: HeaderAction[];
	// The parts of a detail, as tabs under the title ("Overzicht", "Programma", "Rooster" …). Defaults to none.
	tabs?: HeaderTab[];
	// A page that is the viewer's own inside a module they only read, such as their own blocks at a con or signing up
	// for an event: it shows no "Alleen lezen" and does show the actions, because there they do change things.
	// Defaults to false.
	isOwn?: boolean;
	// Extra classes on the root element.
	className?: string;
};

// The props of the Button itself: an action without where it goes on a phone.
const getButtonProps = ({ phonePlace, isPhoneOnly, ...button }: HeaderAction): ButtonProps => button;

// From top to bottom: a way back one level (only on a detail), the breadcrumb module › page › detail, the title with
// its facts, the actions on the right, and the tabs. Access is per module: with read access the page looks the same,
// with an "Alleen lezen" tag and no actions. On a tablet and a phone a module's pages are tabs under the title, and the
// title is then the module ("Leden"). On a phone the actions move to a bar at the bottom of the screen, where a thumb
// reaches them (the main one last, so on the right). That bar takes the place of the tab bar: the header tells the
// dashboard layout (setHasActionBar), which hides the tab bar while the bar shows.
const DashboardHeader = ({
	modules,
	ownModule,
	currentPath,
	title,
	crumb,
	parent,
	facts = [],
	tag,
	pictureUrl,
	avatar,
	actions = [],
	tabs = [],
	isOwn = false,
	className,
}: DashboardHeaderProps) => {
	const { module, page, isDetail } = findPlace(ownModule ? [...modules, ownModule] : modules, currentPath);
	const pages = module?.pages ?? [];
	// The way back leads one level up: to the detail a detail belongs to, else to the list.
	const backUrl = parent?.url ?? page?.url ?? module?.url;
	const isReadOnly = module?.access === 'read' && !isOwn;
	// Buttons are only for those who may change the module, or the page. Hiding them protects nothing; the database
	// does that.
	const hasActions = (module?.access === 'edit' || isOwn) && actions.length > 0;
	const wideActions = actions.filter((action) => !action.isPhoneOnly);
	const barActions = actions.filter((action) => (action.phonePlace ?? 'bar') === 'bar');
	const hasInlineOnPhone = wideActions.some((action) => action.phonePlace === 'inline');
	const hasActionBar = hasActions && barActions.length > 0;
	// Outside the dashboard's layout, as in a story, there is no layout to tell.
	const setHasActionBar = useContext(DashboardContext)?.setHasActionBar;
	// The first page of a module is where the module itself opens. On a detail under it the module's name already
	// leads there, so the page is not named twice ("Leden › Name Surname", not "Leden › Iedereen › Name Surname"); on
	// the page itself the breadcrumb does name it ("Inhoud › Pagina’s").
	const hasPageCrumb = page !== undefined && (!isDetail || page !== pages[0]);
	// A module's pages are tabs under the title below the desktop width (the menu lists them on a desktop), except a
	// page that is in the menu only.
	const tabPages = pages.filter((item) => !item.isMenuOnly);
	const hasModuleTabs = tabs.length === 0 && !isDetail && tabPages.length > 1;
	// Where the pages are tabs, the title is the module and the tab marks the page; on a desktop it is the page.
	const hasModuleTitle = hasModuleTabs && !title;
	const crumbs: Crumb[] = [];

	if (module && (pages.length > 0 || isDetail)) {
		crumbs.push({
			value: module.label,
			url: module.url,
		});
	}

	if (page && hasPageCrumb) {
		crumbs.push({
			value: page.label,
			url: page.url,
		});
	}

	if (isDetail && parent) {
		crumbs.push(parent);
	}

	const detailName = crumb ?? title;

	if (isDetail && detailName) {
		crumbs.push({ value: detailName });
	}

	// The last step is the page you are on, so it is not a link.
	const trail = crumbs.map((crumb, index) => (index === crumbs.length - 1 ? { value: crumb.value } : crumb));
	// The tab whose url is the current path is marked; without one, the first.
	const currentTab = Math.max(tabs.findIndex((tab) => tab.url === currentPath), 0);

	// The cleanup tells the layout the bar is gone again, when the page changes or the actions go. A layout effect runs
	// before the browser paints, so the tab bar and this bar never show together for a moment.
	useLayoutEffect(() => {
		if (!hasActionBar || !setHasActionBar) {
			return undefined;
		}

		setHasActionBar(true);

		return () => setHasActionBar(false);
	}, [hasActionBar, setHasActionBar]);

	return (
		<header className={classNames('dashboard-header', className)}>
			{trail.length > 0 && (
				<div className="dashboard-header-trail">
					{isDetail && backUrl && (
						<Button
							variant="outline"
							size="nav"
							icon="arrow-left"
							ariaLabel="Terug"
							url={backUrl}
						/>
					)}
					<Breadcrumb items={trail} />
				</div>
			)}

			<div className="dashboard-header-main">
				<div className="dashboard-header-identity">
					{pictureUrl && (
						<Media
							variant="plain"
							src={pictureUrl}
							alt=""
							size={64}
							ratio="1by1"
						/>
					)}
					{avatar && (
						<Avatar
							src={avatar.src}
							size={64}
						/>
					)}
					<div className="dashboard-header-text">
						<div className="dashboard-header-title">
							<h1 className="title is-h2">
								{hasModuleTitle && (
									<>
										<span className="dashboard-header-page-title">{page?.label}</span>
										<span className="dashboard-header-module-title">{module?.label}</span>
									</>
								)}
								{!hasModuleTitle && (title ?? page?.label ?? module?.label)}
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

				{hasActions && wideActions.length > 0 && (
					<div className={classNames('dashboard-header-actions', !hasInlineOnPhone && 'is-hidden-on-phone')}>
						{wideActions.map((action) => (
							<Button
								key={action.value}
								size="small"
								{...getButtonProps(action)}
								className={classNames(action.className, action.phonePlace !== 'inline' && 'is-hidden-on-phone')}
							/>
						))}
					</div>
				)}
			</div>

			{hasActionBar && (
				<div className="dashboard-header-bar">
					{barActions.map((action) => (
						<Button
							key={action.value}
							{...getButtonProps(action)}
						/>
					))}
				</div>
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
					className="is-module-pages"
				/>
			)}
		</header>
	);
};

export default DashboardHeader;
