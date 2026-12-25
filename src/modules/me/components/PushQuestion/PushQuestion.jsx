import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';

import { useDashboard } from '@/hooks/useDashboard';
import DashboardShell from '@/materials/dashboard/DashboardShell/DashboardShell';
import NotificationsStep from '@/modules/me/components/NotificationsStep/NotificationsStep';
import { pushQuestionQuery } from '@/modules/me/data/push';

/**
 * PushQuestion is the question about notifications (NotificationsStep) that the dashboard opens with on the full
 * screen, when pushQuestionQuery says to ask, in place of the page that was opened; that page follows once it is
 * answered, at the same address, so a link to an event ends on the event.
 */
const PushQuestion = ({
	// The dashboard with the page that was opened.
	children,
}) => {
	const { own } = useDashboard();
	const question = useQuery(pushQuestionQuery(own));
	// Whether it was answered in this opening.
	const [isAnswered, setIsAnswered] = useState(false);

	// Still deciding: the frame waits as it did for who is signed in.
	if (question.data === undefined) {
		return <DashboardShell status="pending" />;
	}

	if (question.data === null || isAnswered) {
		return children;
	}

	return (
		<NotificationsStep
			frame={{ card: question.data.card }}
			device={question.data.device}
			isInTeam={own.teamGroup !== undefined}
			onAnswer={() => setIsAnswered(true)}
		/>
	);
};

export default PushQuestion;
