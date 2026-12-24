'use client';

import { useQuery } from '@tanstack/react-query';

import Card from '@/materials/components/Card/Card';
import ListItem from '@/materials/components/ListItem/ListItem';
import type { KeyedListItem } from '@/materials/components/ListItem/ListItem';
import DashboardPage from '@/materials/dashboard/DashboardPage/DashboardPage';
import { rolesQuery } from '@/modules/access/data/roles';

type RoleGroupProps = {
	// The name of the group ("Rangen uit Discord").
	title: string;
	// The roles in it, in order, each as its row.
	items: KeyedListItem[];
};

// One group of roles under its name and how many there are.
const RoleGroup = ({
	title,
	items,
}: RoleGroupProps) => (
	<div className="roles-group">
		<h2 className="title is-caption roles-group-title">
			{title}
			<span className="roles-group-count">{items.length}</span>
		</h2>
		<ul>
			{items.map(({ key, ...item }) => (
				<ListItem
					key={key}
					{...item}
					trailingIcon="chevron-right"
				/>
			))}
		</ul>
	</div>
);

/**
 * RolesPage is "Beheer › Rollen", at /dashboard/beheer/: every role, the seven ranks from Discord and the three
 * internal roles, each with what it may do in one line and how many people have it. A role opens its own page
 * (RolePage), where its access per module changes.
 */
const RolesPage = () => {
	const roles = useQuery(rolesQuery());

	return (
		<div className="roles">
			<DashboardPage
				query={roles}
				failedText="De rollen zijn niet geladen."
			>
				{(loaded) => (
					<>
						<Card variant="outline">
							<RoleGroup
								title="Rangen uit Discord"
								items={loaded.ranks}
							/>
							<RoleGroup
								title="Interne rollen"
								items={loaded.internalRoles}
							/>
						</Card>
						<p className="body is-small roles-note">
							Rangen komen uit Discord en wisselen vanzelf. Interne rollen geef je onder Interne rollen. Jij en Start heeft iedereen.
						</p>
					</>
				)}
			</DashboardPage>
		</div>
	);
};

export default RolesPage;
