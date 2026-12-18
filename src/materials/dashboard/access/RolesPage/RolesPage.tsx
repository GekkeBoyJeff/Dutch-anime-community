'use client';

// RolesPage is "Beheer › Rollen", at /dashboard/beheer/: every role, the seven ranks from Discord and the three internal
// roles, each with what it may do in one line and how many people have it. A role opens its own page (RolePage), where
// its access per module changes.

import { useQuery } from '@tanstack/react-query';

import { rolesQuery } from '@/data/access/roles';
import ListItem from '@/materials/basics/ListItem/ListItem';
import type { ListItemProps } from '@/materials/basics/ListItem/ListItem';
import Card from '@/materials/components/Card/Card';
import DashboardPage from '@/materials/dashboard/DashboardPage/DashboardPage';

type RoleGroupProps = {
	// The name of the group ("Rangen uit Discord").
	title: string;
	// The roles in it, in order, each as its row.
	items: ListItemProps[];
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
		<ul className="roles-list">
			{items.map((item) => (
				<li
					key={item.url}
					className="roles-list-row"
				>
					<ListItem
						variant="quiet"
						title={item.title}
						sub={item.sub}
						value={item.value}
						trailingIcon="chevron-right"
						url={item.url}
					/>
				</li>
			))}
		</ul>
	</div>
);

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
