'use client';

// 'use client' makes this page also run in the browser: it loads the surveys there, with the member's session.

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';

import { useDashboard } from '@/hooks/useDashboard';
import { hasEditAccess } from '@/lib/dashboardModules';
import { getSupabase } from '@/lib/supabase';
import { getSurveyStatusTag } from '@/lib/surveyStatus';
import Tag from '@/materials/basics/Tag/Tag';
import EmptyState from '@/materials/components/EmptyState/EmptyState';
import InlineError from '@/materials/components/InlineError/InlineError';
import { notify } from '@/materials/components/Notification/Notification';
import DashboardHeader from '@/materials/dashboard/DashboardHeader/DashboardHeader';
import type { Database } from '@/types/database.types';

import '../inhoud.scss';

// "Inhoud › Enquêtes", at /dashboard/inhoud/enquetes/: every survey with its status, how many answered and when it
// closes. A row opens the survey (a concept in its editor, a sent one at its results); "Nieuwe enquête" makes a concept
// and opens it.

type Survey = Database['public']['Tables']['surveys']['Row'];

const DAY_FORMAT = new Intl.DateTimeFormat('nl-NL', {
	day: 'numeric',
	month: 'short',
});

const WEEKDAY_FORMAT = new Intl.DateTimeFormat('nl-NL', { weekday: 'long' });

const MILLISECONDS_PER_DAY = 24 * 60 * 60 * 1000;

// The closing day as the list writes it: the weekday when it is within the coming week ("Zondag"), else the date
// ("30 nov").
const formatClosingDay = (closesOn: string): string => {
	// Noon, so the day stays the same day in any time zone.
	const day = new Date(`${closesOn}T12:00:00`);
	const daysAway = (day.getTime() - Date.now()) / MILLISECONDS_PER_DAY;

	if (daysAway >= 0 && daysAway < 6) {
		const weekday = WEEKDAY_FORMAT.format(day);

		return weekday.charAt(0).toUpperCase() + weekday.slice(1);
	}

	return DAY_FORMAT.format(day).replace('.', '');
};

// The surveys after a con are listed here too; they start from the con's "Na afloop" tab.
const SurveysPage = () => {
	const pathname = usePathname();
	const router = useRouter();
	const { modules, ownModule } = useDashboard();
	const [surveys, setSurveys] = useState<Survey[]>();
	const [hasFailed, setHasFailed] = useState(false);
	// Who may only read Inhoud sees the surveys but not "Nieuwe enquête"; the database refuses the insert anyway.
	const canEdit = hasEditAccess(modules, '/dashboard/inhoud/');

	const showSurveys = useCallback(() => {
		getSupabase()
			.from('surveys')
			.select('*')
			.order('created_at', { ascending: false })
			.then(({ data, error }) => {
				if (error) {
					setHasFailed(true);
					return;
				}

				setSurveys(data);
			});
	}, []);

	useEffect(() => {
		showSurveys();
	}, [showSurveys]);

	const handleCreate = async () => {
		const { data, error } = await getSupabase()
			.from('surveys')
			.insert({ title: 'Nieuwe enquête' })
			.select('id')
			.single();

		if (error) {
			notify({
				title: 'Dat lukte niet. Probeer het opnieuw.',
				type: 'error',
			});
			return;
		}

		router.push(`/dashboard/inhoud/enquetes/enquete/?id=${data.id}`);
	};

	return (
		<>
			<DashboardHeader
				modules={modules}
				ownModule={ownModule}
				currentPath={pathname}
				actions={canEdit
					? [
						{
							value: 'Nieuwe enquête',
							icon: 'plus',
							iconPosition: 'end',
							onClick: handleCreate,
						},
					]
					: []}
			/>

			{hasFailed && (
				<InlineError
					text="De enquêtes zijn niet geladen."
					onRetry={() => {
						setHasFailed(false);
						showSurveys();
					}}
				/>
			)}

			{surveys && surveys.length === 0 && (
				<EmptyState
					amelia="peeking"
					text="Nog geen enquêtes."
				/>
			)}

			{surveys && surveys.length > 0 && (
				<table className="content-table">
					<thead>
						<tr>
							<th scope="col">Enquête</th>
							<th scope="col">Status</th>
							<th
								scope="col"
								className="is-wide-only"
							>
								Antwoorden
							</th>
							<th
								scope="col"
								className="is-wide-only"
							>
								Sluit
							</th>
						</tr>
					</thead>
					<tbody>
						{surveys.map((survey) => {
							const status = getSurveyStatusTag(survey);
							const closingDay = formatClosingDay(survey.closes_on);

							return (
								<tr key={survey.id}>
									<td>
										<span className="content-item-text">
											<Link
												href={`/dashboard/inhoud/enquetes/enquete/?id=${survey.id}`}
												className="content-row-link is-strong"
											>
												{survey.title}
											</Link>
											<span className="content-item-sub is-narrow-only">{`${survey.response_count} antwoorden · ${closingDay}`}</span>
										</span>
									</td>
									<td>
										<Tag
											value={status.value}
											tone={status.tone}
											isPill
										/>
									</td>
									<td className="is-wide-only">{survey.response_count}</td>
									<td className="is-wide-only">{closingDay}</td>
								</tr>
							);
						})}
					</tbody>
				</table>
			)}
		</>
	);
};

export default SurveysPage;
