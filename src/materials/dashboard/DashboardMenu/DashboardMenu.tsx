'use client';

// DashboardMenu is the dashboard's one menu, which always says where you are: a module, and the pages of the one you
// are in, never more levels. Both of its forms are in the HTML, and the stylesheet shows the one that fits the screen:
// a column on a desktop (Sidebar), and below the desktop width a bar at the top like the site's (TopBar) and a card at
// the bottom (TabBar) with a row of icons, whose middle tab opens every module and page in the menu (MenuPanel) under
// the top bar, in place of the page, and above them the open page's buttons. Beside the logo (desktop) and in the top
// bar sits the bell, or for a member, who has no list of notifications, the button to their own card.

import type { Ref } from 'react';
import { useState } from 'react';

import { classNames } from '@/lib/classNames';
import { DASHBOARD_URL, findPlace, getPagePath } from '@/lib/dashboardModules';
import type { DashboardLink, DashboardModule, ModulePage, DashboardPlace } from '@/lib/dashboardModules';
import { NOTIFICATIONS_URL } from '@/lib/notifications/buildNotificationUrls';
import Avatar from '@/materials/basics/Avatar/Avatar';
import type { AvatarProps } from '@/materials/basics/Avatar/Avatar';
import Button from '@/materials/basics/Button/Button';
import Icon from '@/materials/basics/Icon/Icon';
import Interactive from '@/materials/basics/Interactive/Interactive';
import Media from '@/materials/basics/Media/Media';
import Shortcut from '@/materials/basics/Shortcut/Shortcut';
import Tag from '@/materials/basics/Tag/Tag';
import VisuallyHidden from '@/materials/basics/VisuallyHidden/VisuallyHidden';
import MenuPanel from '@/materials/components/MenuPanel/MenuPanel';
import type { MenuPanelItem } from '@/materials/components/MenuPanel/MenuPanel';
import UserChip from '@/materials/components/UserChip/UserChip';

// Who is signed in, shown at the foot of the menu.
export type DashboardMember = {
	// Their name ("Name Surname").
	name: string;
	// Their rank and internal roles, under the name ("Yakuza · penningmeester").
	role: string;
	// Their Discord photo. Without it Amelia shows.
	avatarUrl?: string;
};

export type DashboardMenuProps = {
	// The modules, in menu order. The ones without access are left out; below the desktop width the first three get a
	// tab, and every one is in the menu that the middle tab opens.
	modules: DashboardModule[];
	// "Jij", the member's own module: their card, declarations, notifications and details. It opens from their name.
	ownModule: DashboardModule;
	// Who is signed in.
	member: DashboardMember;
	// The path of the page on screen, with or without its query ("/dashboard/geld/declaraties/").
	currentPath: string;
	// The links under "Help" at the foot of the menu ("Handboek"). With none, there is no "Help".
	help: DashboardLink[];
	// Whether whoever is signed in has the list of their notifications, behind the bell. A member has none
	// (ViewerMap.hasNotificationList), and gets the button to their own card in its place.
	hasNotificationList: boolean;
	// Signs the member out, from "Uitloggen" under the pages of "Jij" (below the desktop width at the foot of the menu).
	onSignOut: () => void;
	// Called by the search field (desktop) or the search button (tablet and phone), to open the search.
	onOpenSearch: () => void;
	// Called by the bell beside the logo on a desktop, to open the notifications panel. Below the desktop width the bell
	// leads to "Meldingen".
	onOpenNotifications: () => void;
	// Called by the card button that a member has in place of the bell, to open their card over the page.
	onOpenCard: () => void;
	// Gets the element at the top of the tab bar's card where the open page's header puts its buttons below the desktop
	// width (DashboardShell keeps it for the header). Leave it out where no page is shown, as in a story of the menu.
	tabBarSlotRef?: Ref<HTMLDivElement>;
};

type PageLinksProps = {
	// The pages of the open module.
	pages: ModulePage[];
	// The page you are on, which is marked.
	currentPage?: ModulePage;
	// Signs the member out; with it the list ends with "Uitloggen" (under the pages of "Jij"). Defaults to none.
	onSignOut?: () => void;
};

type SidebarRowProps = {
	// The module or the link under "Help" that the row leads to.
	item: DashboardLink;
	// Whether you are in it: the row is then a white block, with its pages under it.
	isCurrent: boolean;
	// Whether something new waits in the module: a red dot at the end of the row. Defaults to false.
	hasNews?: boolean;
	// The pages that open under the row while you are in it. Defaults to none: the row itself is then the page marked.
	pages?: ModulePage[];
	// The page you are on, marked among the pages.
	currentPage?: ModulePage;
};

type SidebarProps = {
	// The modules the member may open, in menu order.
	modules: DashboardModule[];
	// "Jij", which opens under the member's name.
	ownModule: DashboardModule;
	// Who is signed in.
	member: DashboardMember;
	// The path of the page on screen, to mark the "Help" link you are on.
	currentPath: string;
	// Where the page on screen is: its module and page.
	place: DashboardPlace;
	// The links under "Help". With none, there is no "Help".
	help: DashboardLink[];
	// Whether the bell stands beside the logo; otherwise the card button.
	hasNotificationList: boolean;
	// Signs the member out, from "Uitloggen" under the pages of "Jij".
	onSignOut: () => void;
	// Called by the search field.
	onOpenSearch: () => void;
	// Called by the bell beside the logo.
	onOpenNotifications: () => void;
	// Called by the card button beside the logo.
	onOpenCard: () => void;
};

type TopBarProps = {
	// Whether the bell stands beside the search; otherwise the card button.
	hasNotificationList: boolean;
	// Called by the search button.
	onOpenSearch: () => void;
	// Called by the card button.
	onOpenCard: () => void;
};

type TabBarProps = {
	// The modules the member may open, in menu order: the first three get a tab, and every one is in the menu.
	modules: DashboardModule[];
	// "Jij", the last tab, with the member's photo, and the last row of the menu.
	ownModule: DashboardModule;
	// Who is signed in.
	member: DashboardMember;
	// Where the page on screen is: its module's tab is marked, or the menu's tab when that module has no tab.
	place: DashboardPlace;
	// Signs the member out, from "Uitloggen" at the foot of the menu.
	onSignOut: () => void;
	// Gets the element for the open page's buttons, at the top of the card. Defaults to none.
	tabBarSlotRef?: Ref<HTMLDivElement>;
};

type TabBarItemProps = {
	// The module the tab leads to.
	module: DashboardModule;
	// Whether you are in the tab's module: the tab is marked.
	isCurrent: boolean;
	// The member's face, shown instead of the module's icon on the tab of "Jij". Leave it out for a module.
	avatar?: AvatarProps;
};

// The name beside the logo, and the word under it on a desktop.
const BRAND_NAME = 'Dutch Anime Community';
const BRAND_PLACE = 'Dashboard';
const LOGO_URL = '/media/dac-logo-cutout.svg';

// The id of the menu the tab bar opens, for the aria-controls of the tab that opens it.
const MENU_PANEL_ID = 'dashboard-menu-panel';

// What a screen reader reads for the red dot on a module where something new waits.
const NEWS_LABEL = 'nieuws';

// The name of the round button that opens a member's own card, in place of the bell.
const CARD_LABEL = 'Je kaart';

// The pages of the open module, as links under its name, and under "Jij" the way to sign out. The page you are on
// is marked.
const PageLinks = ({
	pages,
	currentPage,
	onSignOut,
}: PageLinksProps) => {
	return (
		<ul className="dashboard-menu-pages">
			{pages.map((page) => {
				const isCurrent = page === currentPage;

				return (
					<li key={page.url}>
						<Interactive
							url={page.url}
							ariaCurrent={isCurrent ? 'page' : undefined}
						>
							<span className="dashboard-menu-page-label">{page.label}</span>
							{typeof page.count === 'number' && (
								<Tag
									value={String(page.count)}
									tone="count"
								/>
							)}
						</Interactive>
					</li>
				);
			})}
			{onSignOut && (
				<li>
					<Interactive
						value="Uitloggen"
						onClick={onSignOut}
					/>
				</li>
			)}
		</ul>
	);
};

// The logo of DAC, at the top of the column and the bar.
const MenuLogo = () => (
	<Media
		variant="plain"
		src={LOGO_URL}
		alt=""
		size={40}
		ratio="1by1"
		mode="fit"
	/>
);

// One row of the column on a desktop: a module, or a link under "Help". The one you are in is a white block, with its
// pages under it; its name is then only a heading over them, not a link, since its pages are the way in.
const SidebarRow = ({
	item,
	isCurrent,
	hasNews = false,
	pages = [],
	currentPage,
}: SidebarRowProps) => {
	const hasPages = pages.length > 0;

	return (
		<li
			className={classNames('dashboard-menu-row', isCurrent && 'is-current')}
			data-colorset={isCurrent ? 'white' : undefined}
		>
			{isCurrent && hasPages ? (
				<p className="dashboard-menu-row-head">
					<Icon name={item.icon} />
					{item.label}
					{hasNews && (
						<span className="dashboard-menu-news">
							<VisuallyHidden value={NEWS_LABEL} />
						</span>
					)}
				</p>
			) : (
				<Interactive
					url={item.url}
					ariaCurrent={isCurrent ? 'page' : undefined}
				>
					<Icon name={item.icon} />
					{item.label}
					{hasNews && (
						<span className="dashboard-menu-news">
							<VisuallyHidden value={NEWS_LABEL} />
						</span>
					)}
				</Interactive>
			)}
			{isCurrent && hasPages && (
				<PageLinks
					pages={pages}
					currentPage={currentPage}
				/>
			)}
		</li>
	);
};

// The column on a desktop: the logo and the bell (for a member the card button), the search, the modules, "Help", the
// way back to the site and the member's name. The module you are in opens as one white block with its pages; in "Jij"
// its pages open under the name. Only the modules and "Help" scroll, so the member's name stays in view however many
// modules there are.
const Sidebar = ({
	modules,
	ownModule,
	member,
	currentPath,
	place,
	help,
	hasNotificationList,
	onSignOut,
	onOpenSearch,
	onOpenNotifications,
	onOpenCard,
}: SidebarProps) => {
	const isOwnModuleCurrent = place.module === ownModule;

	return (
		<nav
			className="dashboard-menu-sidebar"
			// The sidebar and the tabs are each the dashboard's navigation, and only one shows at a time; the page's own
			// buttons in the tab bar's card stay outside both, so a screen reader does not hear them as part of the menu.
			aria-label="Dashboard"
		>
			<div className="dashboard-menu-brand">
				<MenuLogo />
				<p className="dashboard-menu-name">
					{BRAND_NAME}
					<span className="dashboard-menu-place">{BRAND_PLACE}</span>
				</p>
				{hasNotificationList ? (
					<Button
						variant="secondary"
						icon="bell"
						ariaLabel="Meldingen"
						onClick={onOpenNotifications}
					/>
				) : (
					<Button
						variant="secondary"
						icon="id-card"
						ariaLabel={CARD_LABEL}
						onClick={onOpenCard}
					/>
				)}
			</div>

			<Interactive
				className="dashboard-menu-search"
				onClick={onOpenSearch}
			>
				<Icon name="search" />
				<span className="dashboard-menu-search-label">Zoeken</span>
				<Shortcut value="⌘K" />
			</Interactive>

			<div className="dashboard-menu-scroll">
				<ul className="dashboard-menu-rows">
					{modules.map((module) => (
						<SidebarRow
							key={module.url}
							item={module}
							isCurrent={module === place.module}
							hasNews={module.hasNews}
							pages={module.pages}
							currentPage={place.page}
						/>
					))}
				</ul>

				{help.length > 0 && (
					<>
						<p className="dashboard-menu-group">Help</p>
						<ul className="dashboard-menu-rows">
							{help.map((link) => (
								<SidebarRow
									key={link.url}
									item={link}
									isCurrent={getPagePath(currentPath) === link.url}
								/>
							))}
						</ul>
					</>
				)}
			</div>

			<Interactive
				url="/"
				className="dashboard-menu-site"
			>
				<Icon name="arrow-left" />
				Naar de site
			</Interactive>

			<div
				className={classNames('dashboard-menu-member', isOwnModuleCurrent && 'is-current')}
				data-colorset={isOwnModuleCurrent ? 'white' : undefined}
			>
				<UserChip
					name={member.name}
					detail={member.role}
					avatarUrl={member.avatarUrl}
					url={isOwnModuleCurrent ? undefined : ownModule.url}
					layout="name"
				/>
				{isOwnModuleCurrent && (
					<PageLinks
						pages={ownModule.pages}
						currentPage={place.page}
						onSignOut={onSignOut}
					/>
				)}
			</div>
		</nav>
	);
};

// The bar at the top on a phone and a tablet: the logo with the name, the search and the bell (for a member the card
// button). It has the measures of the site's bar (Navigation) at both widths, so the page starts at the same height: the
// same room above, below and beside it, the name on two lines, and round buttons as tall as a button with words.
const TopBar = ({
	hasNotificationList,
	onOpenSearch,
	onOpenCard,
}: TopBarProps) => {
	return (
		<div className="dashboard-menu-bar">
			<Interactive
				url={DASHBOARD_URL}
				className="dashboard-menu-bar-brand"
			>
				<MenuLogo />
				<span className="dashboard-menu-name">{BRAND_NAME}</span>
			</Interactive>
			<Button
				variant="secondary"
				icon="search"
				ariaLabel="Zoeken"
				onClick={onOpenSearch}
			/>
			{hasNotificationList ? (
				<Button
					variant="secondary"
					icon="bell"
					ariaLabel="Meldingen"
					url={NOTIFICATIONS_URL}
				/>
			) : (
				<Button
					variant="secondary"
					icon="id-card"
					ariaLabel={CARD_LABEL}
					onClick={onOpenCard}
				/>
			)}
		</div>
	);
};

// One tab of the row at the bottom on a phone and a tablet: a tap leads to its module, also on the tab you are on. The
// pages of every module are in the menu. A module where something new waits has a red dot on its icon.
const TabBarItem = ({
	module,
	isCurrent,
	avatar,
}: TabBarItemProps) => (
	<Interactive
		url={module.url}
		ariaLabel={module.hasNews ? `${module.label}, ${NEWS_LABEL}` : module.label}
		// 'location': the tab stands for the module you are in, also on a page under it.
		ariaCurrent={isCurrent ? 'location' : undefined}
	>
		{avatar ? (
			<Avatar
				src={avatar.src}
				size={24}
			/>
		) : (
			<Icon name={module.icon} />
		)}
		{module.hasNews && <span className="dashboard-menu-news" />}
	</Interactive>
);

// A module as a row of the menu the tab bar opens, with its pages unfolding under it. A module without pages is marked
// itself while you are in it; otherwise the page you are on is marked, and the module's own row is not, because the
// module opens at the address of its first page.
const buildMenuItem = (module: DashboardModule, place: DashboardPlace): MenuPanelItem => {
	if (module.pages.length === 0) {
		return {
			value: module.label,
			url: module.url,
			isActive: module === place.module,
			hasNews: module.hasNews,
		};
	}

	return {
		value: module.label,
		url: module.url,
		hasNews: module.hasNews,
		menu: {
			items: module.pages.map((page) => ({
				value: page.label,
				url: page.url,
				count: page.count,
				isActive: page === place.page,
			})),
		},
	};
};

// The card at the bottom on a phone and a tablet. Its row of tabs holds the first two modules, in the middle the tab
// that opens the menu of every module and page, the third module and "Jij". On a phone it spans the screen within the
// bar's margin, on a tablet it is centred and at most 30rem wide. The block that marks your tab is one marker that
// slides to the tab marked current, in a browser that can place it on that tab (CSS anchor positioning); elsewhere that
// tab paints its own block. The row is the marker's containing block, so no tab moves; the marker comes first, so the
// tabs are drawn over it.
// On a page with buttons of its own, its header puts them in the element above the row (DashboardHeader), and the card
// grows upward to hold them as a second row, as wide as the tabs; on a page without, it shrinks back to the tabs. That
// row keeps its height while it shrinks, after the buttons are gone. A single button that floats (data-floating, see
// useTabBarSlot) stands at the right above the tabs instead, over the page, and the card stays the tabs; the bar lets
// taps beside it through to the page. The card has a view-transition name, so the page
// transition (usePageTransition) draws it, with the page's buttons, above the page that leaves and holds it still.
// The menu is the site's menu below the desktop width (MenuPanel): it takes the place of the page under the top bar,
// with every module as a row whose pages unfold in place, on a tablet too, "Jij" last and "Uitloggen" at its foot. It
// sits beside the card, in the dashboard's menu, because it starts where that element ends, which below the desktop
// width is the top bar's bottom; the card stays above it, and the page's buttons fold away while it is open, as the
// page itself is out of sight.
const TabBar = ({
	modules,
	ownModule,
	member,
	place,
	onSignOut,
	tabBarSlotRef,
}: TabBarProps) => {
	const [isMenuOpen, setIsMenuOpen] = useState(false);
	// The menu's tab takes the middle of the five places, between the first two modules and the third, before "Jij".
	// The modules after the third have no tab: they are reached through the menu, which holds every module.
	const modulesBeforeMenu = modules.slice(0, 2);
	const modulesAfterMenu = modules.slice(2, 3);
	const tabModules = [...modulesBeforeMenu, ...modulesAfterMenu, ownModule];
	// A module without a tab of its own is in the menu, whose tab is then the place marked.
	const isMenuTabCurrent = place.module !== undefined && !tabModules.includes(place.module);
	const menuItems = [...modules, ownModule].map((module) => buildMenuItem(module, place));

	return (
		<>
			<MenuPanel
				id={MENU_PANEL_ID}
				open={isMenuOpen}
				onClose={() => setIsMenuOpen(false)}
				items={menuItems}
				layout="list"
				actions={[
					{
						value: 'Uitloggen',
						variant: 'secondary',
						onClick: onSignOut,
					},
				]}
			/>
			<div
				className="dashboard-menu-tab-bar"
				data-colorset="white"
			>
				<div
					// The open page's header puts its buttons in here through a portal, so it has no children of its own.
					ref={tabBarSlotRef}
					className="dashboard-menu-actions"
				/>
				<nav
					className="dashboard-menu-tabs"
					aria-label="Dashboard"
				>
					{place.module !== undefined && (
						<span className="dashboard-menu-tabs-marker" />
					)}
					{modulesBeforeMenu.map((module) => (
						<TabBarItem
							key={module.url}
							module={module}
							isCurrent={module === place.module}
						/>
					))}
					<Interactive
						icon={isMenuOpen ? 'close' : 'menu'}
						ariaLabel={isMenuOpen ? 'Sluiten' : 'Menu'}
						ariaExpanded={isMenuOpen}
						aria-controls={MENU_PANEL_ID}
						ariaCurrent={isMenuTabCurrent ? 'location' : undefined}
						onClick={() => setIsMenuOpen(!isMenuOpen)}
					/>
					{modulesAfterMenu.map((module) => (
						<TabBarItem
							key={module.url}
							module={module}
							isCurrent={module === place.module}
						/>
					))}
					<TabBarItem
						module={ownModule}
						isCurrent={place.module === ownModule}
						avatar={{ src: member.avatarUrl }}
					/>
				</nav>
			</div>
		</>
	);
};

const DashboardMenu = ({
	modules,
	ownModule,
	member,
	currentPath,
	help,
	hasNotificationList,
	onSignOut,
	onOpenSearch,
	onOpenNotifications,
	onOpenCard,
	tabBarSlotRef,
}: DashboardMenuProps) => {
	// A module you have no access to is not in the menu: a link to it would only lead to "no access".
	const visibleModules = modules.filter((module) => module.access !== 'none');
	const place = findPlace([...visibleModules, ownModule], currentPath);

	return (
		<div
			className="dashboard-menu"
			data-colorset="secondary"
		>
			<Sidebar
				modules={visibleModules}
				ownModule={ownModule}
				member={member}
				currentPath={currentPath}
				place={place}
				help={help}
				hasNotificationList={hasNotificationList}
				onSignOut={onSignOut}
				onOpenSearch={onOpenSearch}
				onOpenNotifications={onOpenNotifications}
				onOpenCard={onOpenCard}
			/>
			<TopBar
				hasNotificationList={hasNotificationList}
				onOpenSearch={onOpenSearch}
				onOpenCard={onOpenCard}
			/>
			<TabBar
				modules={visibleModules}
				ownModule={ownModule}
				member={member}
				place={place}
				onSignOut={onSignOut}
				tabBarSlotRef={tabBarSlotRef}
			/>
		</div>
	);
};

export default DashboardMenu;
