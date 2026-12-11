'use client';

// AppsPage is "Apps", at /dashboard/apps/: the tools DAC uses at the stand and on the podium, a card per app, for
// stand-staff and higher (module_access). A new app is a card more: an entry below, and its scene in AppCard.tsx.

import { usePathname } from 'next/navigation';

import { useDashboard } from '@/hooks/useDashboard';
import { PICTIONARY_URL } from '@/lib/pictionary/buildPictionaryUrls';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import AppCard from '@/materials/dashboard/apps/AppCard/AppCard';
import type { AppCardProps } from '@/materials/dashboard/apps/AppCard/AppCard';
import DashboardHeader from '@/materials/dashboard/DashboardHeader/DashboardHeader';

const APPS: AppCardProps[] = [
	{
		scene: 'pictionary',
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
			url: PICTIONARY_URL,
		},
		note: 'Opent schermvullend',
	},
	{
		scene: 'photo-booth',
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
		<>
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
		</>
	);
};

export default AppsPage;
