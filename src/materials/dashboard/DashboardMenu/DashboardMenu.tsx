'use client';

// DashboardMenu is the dashboard's one menu, which always says where you are: a module, and the pages of the one you
// are in, never more levels. All four of its forms are in the HTML, and the stylesheet shows the one that fits the
// screen: a column on a desktop (Sidebar), a rail of icons on a tablet (Rail), and on a phone a bar at the top and a
// floating row of icons at the bottom (PhoneTabs), with in its middle a picker of every page (PagePicker).

import { useId, useState } from 'react';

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
import Modal from '@/materials/components/Modal/Modal';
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
	// The modules, in menu order. The ones without access are left out; on a phone the first, second and fourth get a
	// tab, and every one is in the picker in the middle of the tabs.
	modules: DashboardModule[];
	// "Jij", the member's own module: their card, declarations, notifications and details. It opens from their name.
	ownModule: DashboardModule;
	// Who is signed in.
	member: DashboardMember;
	// The path of the page on screen, with or without its query ("/dashboard/geld/declaraties/").
	currentPath: string;
	// The links under "Help" at the foot of the menu ("Handboek"). With none, there is no "Help".
	help: DashboardLink[];
	// Signs the member out, from "Uitloggen" under the pages of "Jij" (on a phone at the end of the picker).
	onSignOut: () => void;
	// Called by the search field (desktop) or the search button (tablet and phone), to open the search.
	onOpenSearch: () => void;
	// Called by the bell beside the logo (desktop) and in the rail (tablet), to open the notifications panel.
	onOpenNotifications: () => void;
};

type PageLinksProps = {
	// The pages of the open module.
	pages: ModulePage[];
	// The page you are on, which is marked.
	currentPage?: ModulePage;
	// Signs the member out; with it the list ends with "Uitloggen" (under the pages of "Jij"). Defaults to none.
	onSignOut?: () => void;
	// Called when a page is chosen, to close the picker on a phone that lists them. Defaults to none.
	onChoose?: () => void;
};

type SidebarRowProps = {
	// The module or the link under "Help" that the row leads to.
	item: DashboardLink;
	// Whether you are in it: the row is then a white block, with its pages under it.
	isCurrent: boolean;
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
	// Called by the search button.
	onOpenSearch: () => void;
};

type PhoneTabsProps = {
	// The modules the member may open, in menu order: the first, the second and the fourth get a tab, and every one is
	// in the picker.
	modules: DashboardModule[];
	// "Jij", the last tab, with the member's photo.
	ownModule: DashboardModule;
	// Who is signed in.
	member: DashboardMember;
	// Where the page on screen is: its module's tab is marked, or the picker when that module has no tab.
	place: DashboardPlace;
	// Signs the member out, from "Uitloggen" at the end of the picker.
	onSignOut: () => void;
};

type PagePickerProps = {
	// The modules the member may open, in menu order, each with its pages.
	modules: DashboardModule[];
	// "Jij", last in the picker, with "Uitloggen" under its pages.
	ownModule: DashboardModule;
	// Where the page on screen is: that page is marked in the picker.
	place: DashboardPlace;
	// Whether the module you are in has no tab of its own: the picker's place in the row is then marked.
	isCurrent: boolean;
	// Signs the member out, from "Uitloggen" at the end.
	onSignOut: () => void;
};

type PickerModuleProps = {
	// The module, with its pages under it.
	module: DashboardModule;
	// Whether you are in it: a module without pages is then marked itself.
	isCurrent: boolean;
	// The page you are on, marked among the pages.
	currentPage?: ModulePage;
	// Whether its pages are unfolded under it.
	isOpen: boolean;
	// Called by its chevron, to unfold or fold its pages.
	onToggle: () => void;
	// Called when the module or one of its pages is chosen, to close the picker.
	onChoose: () => void;
	// Signs the member out; with it the pages end with "Uitloggen" (under "Jij"). Defaults to none.
	onSignOut?: () => void;
};

type PhoneTabProps = {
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

// The pages of the open module, as links under its name, and under "Jij" the way to sign out. The page you are on
// is marked.
const PageLinks = ({
	pages,
	currentPage,
	onSignOut,
	onChoose,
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
							onClick={onChoose}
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

// The logo of DAC, at the top of the column, the rail and the bar.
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
// pages under it.
const SidebarRow = ({
	item,
	isCurrent,
	pages = [],
	currentPage,
}: SidebarRowProps) => {
	const hasPages = pages.length > 0;

	return (
		<li
			className={classNames('dashboard-menu-row', isCurrent && 'is-current')}
			data-colorset={isCurrent ? 'white' : undefined}
		>
			<Interactive
				url={item.url}
				ariaCurrent={isCurrent && !hasPages ? 'page' : undefined}
			>
				<Icon name={item.icon} />
				{item.label}
			</Interactive>
			{isCurrent && hasPages && (
				<PageLinks
					pages={pages}
					currentPage={currentPage}
				/>
			)}
		</li>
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
				<MenuLogo />
				<p className="dashboard-menu-name">
					{BRAND_NAME}
					<span className="dashboard-menu-place">{BRAND_PLACE}</span>
				</p>
				<Button
					variant="secondary"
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
				<ul className="dashboard-menu-rows">
					{modules.map((module) => (
						<SidebarRow
							key={module.url}
							item={module}
							isCurrent={module === place.module}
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
					url={ownModule.url}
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
			<MenuLogo />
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
						// 'location': the icon stands for the module you are in, here and on the phone's tabs.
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

// The bar at the top on a phone: the logo with the name, the search and the bell. It has the measures of the site's bar
// (Navigation), so the page starts at the same height: the same room above and below, the name on two lines, and round
// buttons as tall as a button with words.
const PhoneBar = ({ onOpenSearch }: PhoneBarProps) => {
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
			<Button
				variant="secondary"
				icon="bell"
				ariaLabel="Meldingen"
				url={NOTIFICATIONS_URL}
			/>
		</div>
	);
};

// One tab of the row at the bottom on a phone: a tap leads to its module, also on the tab you are on. The pages of
// every module are in the picker.
const PhoneTab = ({
	module,
	isCurrent,
	avatar,
}: PhoneTabProps) => (
	<Interactive
		url={module.url}
		icon={avatar ? undefined : module.icon}
		ariaLabel={module.label}
		ariaCurrent={isCurrent ? 'location' : undefined}
	>
		{avatar && (
			<Avatar
				src={avatar.src}
				size={24}
			/>
		)}
	</Interactive>
);

// One module in the picker on a phone: its name, which leads to it, and a chevron that unfolds its pages under it. A
// module without pages is marked itself while you are in it; otherwise the page you are on is. Folded pages stay in
// the sheet so they can slide open, but inert, so the keyboard and a screen reader skip them.
const PickerModule = ({
	module,
	isCurrent,
	currentPage,
	isOpen,
	onToggle,
	onChoose,
	onSignOut,
}: PickerModuleProps) => {
	const pagesId = useId();
	const hasPages = module.pages.length > 0;

	return (
		<div className={classNames('dashboard-menu-picker-module', isOpen && 'is-open')}>
			<div className="dashboard-menu-picker-head">
				<Interactive
					url={module.url}
					ariaCurrent={isCurrent && !hasPages ? 'page' : undefined}
					onClick={onChoose}
				>
					<span className="dashboard-menu-picker-label">{module.label}</span>
				</Interactive>
				{hasPages && (
					<Interactive
						icon="chevron-down"
						value={`Pagina’s onder ${module.label}`}
						ariaExpanded={isOpen}
						aria-controls={pagesId}
						className="dashboard-menu-picker-toggle"
						onClick={onToggle}
					/>
				)}
			</div>
			{hasPages && (
				<div
					id={pagesId}
					className="dashboard-menu-picker-pages"
					inert={!isOpen}
				>
					<PageLinks
						pages={module.pages}
						currentPage={currentPage}
						onSignOut={onSignOut}
						onChoose={onChoose}
					/>
				</div>
			)}
		</div>
	);
};

// The place in the middle of the row of tabs on a phone: a tap opens every module the member may open, and "Jij" with
// "Uitloggen" at the end, in a sheet that rises from the bottom (Modal on a phone), as the site's menu on a phone: one
// row per module, whose chevron unfolds its pages in place, one module at a time; the module you are in opens with
// them unfolded. Choosing one leads there and closes the sheet.
const PagePicker = ({
	modules,
	ownModule,
	place,
	isCurrent,
	onSignOut,
}: PagePickerProps) => {
	const [isOpen, setIsOpen] = useState(false);
	// The module whose pages are unfolded; none when every module is folded.
	const [openModuleUrl, setOpenModuleUrl] = useState<string>();

	const handleOpen = () => {
		setOpenModuleUrl(place.module?.url);
		setIsOpen(true);
	};

	const handleToggle = (url: string) => {
		setOpenModuleUrl(url === openModuleUrl ? undefined : url);
	};

	const handleClose = () => {
		setIsOpen(false);
	};

	const handleSignOut = () => {
		setIsOpen(false);
		onSignOut();
	};

	return (
		<>
			<Interactive
				icon="menu"
				ariaLabel="Menu"
				ariaExpanded={isOpen}
				ariaCurrent={isCurrent ? 'location' : undefined}
				onClick={handleOpen}
			/>
			<Modal
				open={isOpen}
				title="Menu"
				className="dashboard-menu-picker"
				onClose={handleClose}
			>
				{modules.map((module) => (
					<PickerModule
						key={module.url}
						module={module}
						isCurrent={module === place.module}
						currentPage={place.page}
						isOpen={module.url === openModuleUrl}
						onToggle={() => handleToggle(module.url)}
						onChoose={handleClose}
					/>
				))}
				<PickerModule
					module={ownModule}
					isCurrent={ownModule === place.module}
					currentPage={place.page}
					isOpen={ownModule.url === openModuleUrl}
					onToggle={() => handleToggle(ownModule.url)}
					onChoose={handleClose}
					onSignOut={handleSignOut}
				/>
			</Modal>
		</>
	);
};

// The floating row of tabs at the bottom on a phone: the first two modules, the picker of every page in the middle,
// the fourth module and "Jij". It leaves the room of DashboardHeader's round button on both sides, so it is centred
// and as wide on every page, with or without that button. The block that marks your tab is one marker that slides to
// the tab marked current, in a browser that can place it on that tab (CSS anchor positioning); elsewhere that tab
// paints its own block. The row is the marker's containing block, so no tab moves; the marker comes first, so the tabs
// are drawn over it. It has a view-transition name, so the page transition (usePageTransition) draws it above the page
// that leaves and holds it still.
const PhoneTabs = ({
	modules,
	ownModule,
	member,
	place,
	onSignOut,
}: PhoneTabsProps) => {
	// The picker takes the middle of the five places, between the first two modules and the fourth, before "Jij". The
	// third module, whose place it takes, and the ones after the fourth have no tab: they are reached through the
	// picker, which holds every module.
	const modulesBeforePicker = modules.slice(0, 2);
	const modulesAfterPicker = modules.slice(3, 4);
	const tabModules = [...modulesBeforePicker, ...modulesAfterPicker, ownModule];
	// A module without a tab of its own is in the picker, which is then the place marked.
	const isPickerCurrent = place.module !== undefined && !tabModules.includes(place.module);

	return (
		<div
			className="dashboard-menu-tabs"
			data-colorset="white"
		>
			{place.module !== undefined && (
				<span className="dashboard-menu-tabs-marker" />
			)}
			{modulesBeforePicker.map((module) => (
				<PhoneTab
					key={module.url}
					module={module}
					isCurrent={module === place.module}
				/>
			))}
			<PagePicker
				modules={modules}
				ownModule={ownModule}
				place={place}
				isCurrent={isPickerCurrent}
				onSignOut={onSignOut}
			/>
			{modulesAfterPicker.map((module) => (
				<PhoneTab
					key={module.url}
					module={module}
					isCurrent={module === place.module}
				/>
			))}
			<PhoneTab
				module={ownModule}
				isCurrent={place.module === ownModule}
				avatar={{ src: member.avatarUrl }}
			/>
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
			<PhoneBar onOpenSearch={onOpenSearch} />
			<PhoneTabs
				modules={visibleModules}
				ownModule={ownModule}
				member={member}
				place={place}
				onSignOut={onSignOut}
			/>
		</nav>
	);
};

export default DashboardMenu;
