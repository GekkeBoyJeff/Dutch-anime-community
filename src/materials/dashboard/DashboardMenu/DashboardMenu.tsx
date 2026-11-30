// DashboardMenu is the dashboard's one menu, which always says where you are: a module, and the pages of the one you
// are in, never more levels. All four of its forms are in the HTML, and the stylesheet shows the one that fits the
// screen: a column on a desktop (Sidebar), a rail of icons on a tablet (Rail), a bar and a tab bar on a phone.

import { classNames } from '@/lib/classNames';
import { findPlace, getPagePath } from '@/lib/dashboardModules';
import type { DashboardLink, DashboardModule, DashboardPage, DashboardPlace } from '@/lib/dashboardModules';
import Avatar from '@/materials/basics/Avatar/Avatar';
import Button from '@/materials/basics/Button/Button';
import Icon from '@/materials/basics/Icon/Icon';
import Interactive from '@/materials/basics/Interactive/Interactive';
import Media from '@/materials/basics/Media/Media';
import Shortcut from '@/materials/basics/Shortcut/Shortcut';
import Tag from '@/materials/basics/Tag/Tag';
import Menu from '@/materials/components/Menu/Menu';
import type { MenuItem } from '@/materials/components/Menu/Menu';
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
	// The modules, in menu order. The ones without access are left out; on a phone the first four get a tab.
	modules: DashboardModule[];
	// "Jij", the member's own module: their card, declarations, notifications and details. It opens from their name.
	ownModule: DashboardModule;
	// Who is signed in.
	member: DashboardMember;
	// The path of the page on screen, with or without its query ("/dashboard/geld/declaraties/").
	currentPath: string;
	// The links under "Help" at the foot of the menu ("Handboek"). With none, there is no "Help".
	help: DashboardLink[];
	// The member's own menu, opened by pressing their name ("Je kaart", "Gegevens", "Meldingen", "Uitloggen").
	memberMenu: MenuItem[];
	// Called by the search field (desktop) or the search button (tablet and phone), to open the search.
	onOpenSearch: () => void;
	// Called by the bell beside the logo (desktop) and in the rail (tablet), to open the notifications panel.
	onOpenNotifications: () => void;
	// Where the bell in the bar on a phone leads: the notifications as a page of their own, as a phone has no room for
	// a panel beside the menu.
	notificationsUrl: string;
	// Extra classes on the root element.
	className?: string;
};

type PageLinksProps = {
	// The pages of the open module.
	pages: DashboardPage[];
	// The page you are on, which is marked.
	currentPage?: DashboardPage;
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
	// The member's own menu, opened by pressing their name.
	memberMenu: MenuItem[];
	// Called by the search field.
	onOpenSearch: () => void;
	// Called by the bell beside the logo.
	onOpenNotifications: () => void;
};

type RailProps = {
	// The modules the member may open, in menu order.
	modules: DashboardModule[];
	// "Jij", the last item, with the member's photo.
	ownModule: DashboardModule;
	// Who is signed in.
	member: DashboardMember;
	// Where the page on screen is: its module is marked.
	place: DashboardPlace;
	// Called by "Zoeken".
	onOpenSearch: () => void;
	// Called by "Meldingen".
	onOpenNotifications: () => void;
};

type PhoneBarProps = {
	// Where the logo leads: the first module.
	homeUrl: string;
	// Called by the search button.
	onOpenSearch: () => void;
	// Where the bell leads.
	notificationsUrl: string;
};

type PhoneTabsProps = {
	// The modules that get a tab: the first four the member may open.
	modules: DashboardModule[];
	// "Jij", the last tab, with the member's photo.
	ownModule: DashboardModule;
	// Who is signed in.
	member: DashboardMember;
	// Where the page on screen is: its module's tab is marked.
	place: DashboardPlace;
};

// The name beside the logo, and the word under it on a desktop.
const BRAND_NAME = 'Dutch Anime Community';
const BRAND_PLACE = 'Dashboard';
const LOGO_URL = '/media/dac-logo.svg';

// A phone has room for four modules in the tab bar, plus "Jij". The other modules are under "Jij › Meer".
const PHONE_TAB_COUNT = 4;

// The pages of the open module, as links under its name. The page you are on is marked.
const PageLinks = ({
	pages,
	currentPage,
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
							className={classNames('dashboard-menu-page', isCurrent && 'is-current')}
						>
							<span className="dashboard-menu-page-label">{page.label}</span>
							{typeof page.count === 'number' && (
								<Tag
									value={String(page.count)}
									tone="count"
									className="dashboard-menu-count"
								/>
							)}
						</Interactive>
					</li>
				);
			})}
		</ul>
	);
};

// The column on a desktop: the logo and the bell, the search, the modules, "Help", the way back to the site and the
// member's name. The module you are in opens as one white block with its pages; in "Jij" its pages open under the name.
const Sidebar = ({
	modules,
	ownModule,
	member,
	currentPath,
	place,
	help,
	memberMenu,
	onOpenSearch,
	onOpenNotifications,
}: SidebarProps) => {
	const isOwnModuleCurrent = place.module === ownModule;

	return (
		<div className="dashboard-menu-sidebar">
			<div className="dashboard-menu-brand">
				<Media
					variant="plain"
					src={LOGO_URL}
					alt=""
					size={40}
					ratio="1by1"
					className="dashboard-menu-logo"
				/>
				<p className="dashboard-menu-name">
					{BRAND_NAME}
					<span className="dashboard-menu-place">{BRAND_PLACE}</span>
				</p>
				<Button
					variant="secondary"
					size="nav"
					icon="bell"
					ariaLabel="Meldingen"
					onClick={onOpenNotifications}
				/>
			</div>

			<Interactive
				className="dashboard-menu-search"
				onClick={onOpenSearch}
			>
				<Icon name="search" />
				<span className="dashboard-menu-search-label">Zoeken</span>
				<Shortcut value="⌘K" />
			</Interactive>

			<ul className="dashboard-menu-modules">
				{modules.map((module) => {
					const isCurrent = module === place.module;
					const pages = module.pages ?? [];

					return (
						<li
							key={module.url}
							className={classNames('dashboard-menu-module', isCurrent && 'is-current')}
							data-colorset={isCurrent ? 'white' : undefined}
						>
							<Interactive
								url={module.url}
								ariaCurrent={isCurrent && pages.length === 0 ? 'page' : undefined}
								className="dashboard-menu-link"
							>
								<Icon name={module.icon} />
								{module.label}
							</Interactive>
							{isCurrent && pages.length > 0 && (
								<PageLinks
									pages={pages}
									currentPage={place.page}
								/>
							)}
						</li>
					);
				})}
			</ul>

			{help.length > 0 && (
				<>
					<p className="dashboard-menu-group">Help</p>
					<ul className="dashboard-menu-modules">
						{help.map((link) => {
							const isCurrent = getPagePath(currentPath) === link.url;

							return (
								<li
									key={link.url}
									className={classNames('dashboard-menu-module', isCurrent && 'is-current')}
									data-colorset={isCurrent ? 'white' : undefined}
								>
									<Interactive
										url={link.url}
										ariaCurrent={isCurrent ? 'page' : undefined}
										className="dashboard-menu-link"
									>
										<Icon name={link.icon} />
										{link.label}
									</Interactive>
								</li>
							);
						})}
					</ul>
				</>
			)}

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
				{/* The whole chip is one button that opens your own menu ("Je kaart", "Gegevens", "Meldingen",
				    "Uitloggen"); "Je kaart" leads to "Jij". */}
				<Menu
					items={memberMenu}
					trigger={(
						<UserChip
							name={member.name}
							detail={member.role}
							avatarUrl={member.avatarUrl}
							layout="full"
							className="dashboard-menu-member-link"
						/>
					)}
				/>
				{isOwnModuleCurrent && (
					<PageLinks
						pages={ownModule.pages ?? []}
						currentPage={place.page}
					/>
				)}
			</div>
		</div>
	);
};

// The rail on a tablet: the logo, "Zoeken" and "Meldingen", then every module as an icon with its name, and "Jij" with
// the member's photo. The pages of a module are tabs under the page title there (in DashboardHeader).
const Rail = ({
	modules,
	ownModule,
	member,
	place,
	onOpenSearch,
	onOpenNotifications,
}: RailProps) => {
	const isOwnModuleCurrent = place.module === ownModule;

	return (
		<div className="dashboard-menu-rail">
			<Media
				variant="plain"
				src={LOGO_URL}
				alt=""
				size={40}
				ratio="1by1"
				className="dashboard-menu-logo"
			/>
			<Interactive
				className="dashboard-menu-rail-item"
				onClick={onOpenSearch}
			>
				<Icon name="search" />
				Zoeken
			</Interactive>
			<Interactive
				className="dashboard-menu-rail-item"
				onClick={onOpenNotifications}
			>
				<Icon name="bell" />
				Meldingen
			</Interactive>
			{modules.map((module) => {
				const isCurrent = module === place.module;

				return (
					<Interactive
						key={module.url}
						url={module.url}
						// 'location', not 'page': the icon stands for the module you are in, not for the exact page.
						ariaCurrent={isCurrent ? 'location' : undefined}
						className={classNames('dashboard-menu-rail-item', isCurrent && 'is-current')}
					>
						<Icon name={module.icon} />
						{module.label}
					</Interactive>
				);
			})}
			<Interactive
				url={ownModule.url}
				ariaCurrent={isOwnModuleCurrent ? 'location' : undefined}
				className={classNames('dashboard-menu-rail-item', 'is-member', isOwnModuleCurrent && 'is-current')}
			>
				<Avatar
					src={member.avatarUrl}
					size={24}
					className="dashboard-menu-avatar"
				/>
				{ownModule.label}
			</Interactive>
		</div>
	);
};

// The bar at the top on a phone: the logo with the name, the search and the bell.
const PhoneBar = ({
	homeUrl,
	onOpenSearch,
	notificationsUrl,
}: PhoneBarProps) => {
	return (
		<div className="dashboard-menu-bar">
			<Interactive
				url={homeUrl}
				className="dashboard-menu-bar-brand"
			>
				<Media
					variant="plain"
					src={LOGO_URL}
					alt=""
					size={40}
					ratio="1by1"
					className="dashboard-menu-logo"
				/>
				<span className="dashboard-menu-name">{BRAND_NAME}</span>
			</Interactive>
			<Button
				variant="secondary"
				size="nav"
				icon="search"
				ariaLabel="Zoeken"
				onClick={onOpenSearch}
			/>
			<Button
				variant="secondary"
				size="nav"
				icon="bell"
				ariaLabel="Meldingen"
				url={notificationsUrl}
			/>
		</div>
	);
};

// The floating tab bar at the bottom on a phone: the first four modules and "Jij". On a screen 360 px wide or narrower
// only the tab you are on keeps its label, so five tabs still fit.
const PhoneTabs = ({
	modules,
	ownModule,
	member,
	place,
}: PhoneTabsProps) => {
	// A module beyond the first four sits under "Jij › Meer", so then the "Jij" tab is the one marked.
	const isBeyondTabs = place.module !== undefined && !modules.includes(place.module);
	const isOwnTabCurrent = place.module === ownModule || isBeyondTabs;

	return (
		<div
			className="dashboard-menu-tabs"
			data-colorset="white"
		>
			{modules.map((module) => {
				const isCurrent = module === place.module;

				return (
					<Interactive
						key={module.url}
						url={module.url}
						ariaCurrent={isCurrent ? 'location' : undefined}
						className={classNames('dashboard-menu-tab', isCurrent && 'is-current')}
					>
						<Icon name={module.icon} />
						<span className="dashboard-menu-tab-label">{module.label}</span>
					</Interactive>
				);
			})}
			<Interactive
				url={ownModule.url}
				ariaCurrent={isOwnTabCurrent ? 'location' : undefined}
				className={classNames('dashboard-menu-tab', 'is-member', isOwnTabCurrent && 'is-current')}
			>
				<Avatar
					src={member.avatarUrl}
					size={24}
					className="dashboard-menu-avatar"
				/>
				<span className="dashboard-menu-tab-label">{ownModule.label}</span>
			</Interactive>
		</div>
	);
};

const DashboardMenu = ({
	modules,
	ownModule,
	member,
	currentPath,
	help,
	memberMenu,
	onOpenSearch,
	onOpenNotifications,
	notificationsUrl,
	className,
}: DashboardMenuProps) => {
	// A module you have no access to is not in the menu: a link to it would only lead to "no access".
	const visibleModules = modules.filter((module) => module.access !== 'none');
	const place = findPlace([...visibleModules, ownModule], currentPath);

	return (
		<nav
			className={classNames('dashboard-menu', className)}
			aria-label="Dashboard"
			data-colorset="secondary"
		>
			<Sidebar
				modules={visibleModules}
				ownModule={ownModule}
				member={member}
				currentPath={currentPath}
				place={place}
				help={help}
				memberMenu={memberMenu}
				onOpenSearch={onOpenSearch}
				onOpenNotifications={onOpenNotifications}
			/>
			<Rail
				modules={visibleModules}
				ownModule={ownModule}
				member={member}
				place={place}
				onOpenSearch={onOpenSearch}
				onOpenNotifications={onOpenNotifications}
			/>
			<PhoneBar
				homeUrl={visibleModules[0]?.url ?? ownModule.url}
				onOpenSearch={onOpenSearch}
				notificationsUrl={notificationsUrl}
			/>
			<PhoneTabs
				modules={visibleModules.slice(0, PHONE_TAB_COUNT)}
				ownModule={ownModule}
				member={member}
				place={place}
			/>
		</nav>
	);
};

export default DashboardMenu;
