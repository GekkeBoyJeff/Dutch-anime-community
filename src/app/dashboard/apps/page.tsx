'use client';

// 'use client' makes this page also run in the browser: the dashboard's menu and header come from the session there.

import { usePathname } from 'next/navigation';

import { useDashboard } from '@/hooks/useDashboard';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import DashboardHeader from '@/materials/dashboard/DashboardHeader/DashboardHeader';

import AppCard from './AppCard';
import type { AppCardProps } from './AppCard';
import './apps.scss';

// "Apps", at /dashboard/apps/: the tools DAC uses at the stand and on the podium, a card per app, for stand-staff and
// higher (module_access). A new app is a card more: an entry below, and its picture in AppCard.tsx. The Photo Booth says
// "Binnenkort" until it is redesigned.

const APPS: AppCardProps[] = [
	{
		picture: 'pictionary',
		title: 'Anime Pictionary',
		text: 'Kies een anime en een van de drie hints, en teken die. Het publiek raadt welke anime het is.',
		icon: 'edit',
		tone: 'yellow',
		facts: [
			{
				icon: 'presentation',
				value: 'Op de stand en het podium',
			},
			{
				icon: 'monitor',
				value: 'Met een publieksscherm',
			},
		],
		action: {
			value: 'Openen',
			icon: 'arrow-right',
			url: '/dashboard/apps/pictionary/',
		},
		note: 'Opent schermvullend',
	},
	{
		picture: 'photo-booth',
		title: 'DAC Photo Booth',
		text: 'Foto’s met de rand en mascottes van DAC. Ze staan meteen in Discord, zodat bezoekers er lid voor worden.',
		icon: 'camera',
		tone: 'purple',
		facts: [
			{
				icon: 'presentation',
				value: 'Op de stand',
			},
			{
				icon: 'tablet',
				value: 'Een tablet met camera',
			},
		],
		action: {
			value: 'Openen',
			icon: 'arrow-up-right',
			disabled: true,
		},
		note: 'Binnenkort',
	},
];

const AppsPage = () => {
	const pathname = usePathname();
	const { modules, ownModule } = useDashboard();

	return (
		<div className="apps">
			<DashboardHeader
				modules={modules}
				ownModule={ownModule}
				currentPath={pathname}
				facts={[
					{
						icon: 'layout-grid',
						text: `${APPS.length} apps voor op de stand en het podium`,
					},
				]}
			/>
			<Columns>
				{APPS.map((app) => (
					<Column
						key={app.title}
						span={{
							default: 12,
							tablet: 6,
						}}
					>
						<AppCard {...app} />
					</Column>
				))}
			</Columns>
		</div>
	);
};

export default AppsPage;
