// DashboardMenu is the dashboard's one menu, which always says where you are: a module, and the pages of the one you
// are in, never more levels. All four of its forms are in the HTML, and the stylesheet shows the one that fits the
// screen: a column on a desktop (Sidebar), a rail of icons on a tablet (Rail), a bar and a tab bar on a phone. The
// layout hides the tab bar with --dashboard-menu-tabs-display (not set: shown) while a page shows a bar of its own.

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
	// Signs the member out, from "Uitloggen" under the pages of "Jij".
	onSignOut: () => void;
	// Called by the search field (desktop) or the search button (tablet and phone), to open the search.
	onOpenSearch: () => void;
	// Called by the bell beside the logo (desktop) and in the rail (tablet), to open the notifications panel.
	onOpenNotifications: () => void;
	// Where the bell in the bar on a phone leads: the notifications as a page of their own, as a phone has no room for
	// a panel beside the menu.
	notificationsUrl: string;
};

type PageLinksProps = {
	// The pages of the open module.
	pages: DashboardPage[];
	// The page you are on, which is marked.
	currentPage?: DashboardPage;
	// Signs the member out; with it the list ends with "Uitloggen" (under the pages of "Jij"). Defaults to none.
	onSignOut?: () => void;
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
	// Signs the member out, from "Uitloggen" under the pages of "Jij".
	onSignOut: () => void;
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
const LOGO_URL = '/media/dac-logo-cutout.svg';

// A phone has room for four modules in the tab bar, plus "Jij". The other modules are under "Jij › Meer".
const PHONE_TAB_COUNT = 4;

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

// The column on a desktop: the logo and the bell, the search, the modules, "Help", the way back to the site and the
// member's name. The module you are in opens as one white block with its pages; in "Jij" its pages open under the name.
// Only the modules and "Help" scroll, so the member's name stays in view however many modules there are.
const Sidebar = ({
	modules,
	ownModule,
	member,
	currentPath,
	place,
	help,
	onSignOut,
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
					mode="fit"
				/>
				<p className="dashboard-menu-name">
					{BRAND_NAME}
					<span className="dashboard-menu-place">{BRAND_PLACE}</span>
				</p>
				<Button
					variant="secondary"
					size="small"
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

			<div className="dashboard-menu-scroll">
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
					url={ownModule.url}
					layout="name"
				/>
				{isOwnModuleCurrent && (
					<PageLinks
						pages={ownModule.pages ?? []}
						currentPage={place.page}
						onSignOut={onSignOut}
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
				mode="fit"
			/>
			<Interactive onClick={onOpenSearch}>
				<Icon name="search" />
				Zoeken
			</Interactive>
			<Interactive onClick={onOpenNotifications}>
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
					>
						<Icon name={module.icon} />
						{module.label}
					</Interactive>
				);
			})}
			<Interactive
				url={ownModule.url}
				ariaCurrent={isOwnModuleCurrent ? 'location' : undefined}
				className="is-member"
			>
				<Avatar
					src={member.avatarUrl}
					size={24}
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
					mode="fit"
				/>
				<span className="dashboard-menu-name">{BRAND_NAME}</span>
			</Interactive>
			<Button
				variant="secondary"
				size="small"
				icon="search"
				ariaLabel="Zoeken"
				onClick={onOpenSearch}
			/>
			<Button
				variant="secondary"
				size="small"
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
					>
						<Icon name={module.icon} />
						<span className="dashboard-menu-tab-label">{module.label}</span>
					</Interactive>
				);
			})}
			<Interactive
				url={ownModule.url}
				ariaCurrent={isOwnTabCurrent ? 'location' : undefined}
			>
				<Avatar
					src={member.avatarUrl}
					size={24}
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
	onSignOut,
	onOpenSearch,
	onOpenNotifications,
	notificationsUrl,
}: DashboardMenuProps) => {
	// A module you have no access to is not in the menu: a link to it would only lead to "no access".
	const visibleModules = modules.filter((module) => module.access !== 'none');
	const place = findPlace([...visibleModules, ownModule], currentPath);

	return (
		<nav
			className="dashboard-menu"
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
				onSignOut={onSignOut}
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
