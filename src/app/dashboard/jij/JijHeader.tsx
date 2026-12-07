'use client';

// The header of every page of "Jij": the signed-in member's name, photo, Discord name and rank, with Jij's pages as
// tabs; a page passes only its own buttons. The member comes from the dashboard's layout, so the header shows at once
// while the page loads its own data.

// 'use client' makes this component also run in the browser: it reads the dashboard and the address there.

import { usePathname } from 'next/navigation';

import { useDashboard } from '@/hooks/useDashboard';
import DashboardHeader from '@/materials/dashboard/DashboardHeader/DashboardHeader';
import type { HeaderAction } from '@/materials/dashboard/DashboardHeader/DashboardHeader';

export type JijHeaderProps = {
	// The buttons of the page, such as "Opslaan" on Gegevens. Defaults to none.
	actions?: HeaderAction[];
};

const JijHeader = ({
	actions,
}: JijHeaderProps) => {
	const pathname = usePathname();
	const { modules, ownModule, own } = useDashboard();

	return (
		<DashboardHeader
			modules={modules}
			ownModule={ownModule}
			currentPath={pathname}
			title={own.name}
			avatar={{ src: own.avatarUrl }}
			facts={[
				{ text: own.handle },
				{ text: own.rankLabel },
			]}
			actions={actions}
		/>
	);
};

export default JijHeader;
