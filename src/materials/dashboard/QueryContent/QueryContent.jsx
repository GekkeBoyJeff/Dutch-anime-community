import InlineError from '@/materials/components/InlineError/InlineError';

/**
 * QueryContent is what a part's own query has: nothing while it first loads, an error with a retry when that failed,
 * and once there is data what the part draws from it, also while it loads again. It is DashboardPage's lower half, for
 * a part under the page's frame such as "Badges" on "Jij".
 */
const QueryContent = ({
	query,
	failedText,
	children,
}) => {
	if (query.data !== undefined) {
		return children(query.data);
	}

	if (query.status === 'error') {
		return (
			<InlineError
				text={failedText}
				onRetry={() => query.refetch()}
			/>
		);
	}

	return null;
};

export default QueryContent;
