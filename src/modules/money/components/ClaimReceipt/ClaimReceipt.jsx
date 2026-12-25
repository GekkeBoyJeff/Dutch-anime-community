import { useQuery } from '@tanstack/react-query';

import { getFileName } from '@/lib/getFileName';
import Icon from '@/materials/basics/Icon/Icon';
import Interactive from '@/materials/basics/Interactive/Interactive';
import Media from '@/materials/basics/Media/Media';
import InlineError from '@/materials/components/InlineError/InlineError';
import { receiptUrlQuery } from '@/modules/money/data/claims';
import { isPicture } from '@/modules/money/lib/describeClaim';

export type ClaimReceiptProps = {
	// The receipt's path in the private bucket receipts; null once it was removed, two years after its money year.
	path: string | null;
};

/**
 * ClaimReceipt is the photo of a claim's receipt (or a file icon with a pdf's name), which opens full size in a new
 * tab, or the line that it was removed. Used on the claim panel of "Geld › Declaraties" and on a claim's own page.
 *
 * The bucket is private, so the picture comes through a signed link that works for an hour; until it has loaded only
 * the file's name shows.
 */
const ClaimReceipt = ({ path }: ClaimReceiptProps) => {
	const receipt = useQuery(receiptUrlQuery(path));

	if (path === null) {
		return <p className="body is-small">De bon is weggehaald: bonnen bewaren we tot twee jaar na hun jaar.</p>;
	}

	const url = receipt.data;
	const name = getFileName(path);

	if (!url && receipt.isError) {
		return (
			<InlineError
				text="Het bonnetje is niet geladen."
				onRetry={() => receipt.refetch()}
			/>
		);
	}

	return (
		<Interactive
			url={url}
			target="_blank"
			disabled={!url}
			className="claim-receipt"
		>
			{url && isPicture(path)
				? (
					<Media
						variant="plain"
						src={url}
						alt={`Bon: ${name}`}
					/>
				)
				: (
					<span className="claim-receipt-file">
						<Icon name="file" />
					</span>
				)}
			<span className="body is-caption">{name}</span>
		</Interactive>
	);
};

export default ClaimReceipt;
