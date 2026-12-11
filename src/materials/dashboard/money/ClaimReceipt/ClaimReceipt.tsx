// ClaimReceipt is the photo of a claim's receipt (or a file icon with a pdf's name), which opens full size in a new
// tab. Used on the claim panel of "Geld › Declaraties" and on a claim's own page.

import { useQuery } from '@tanstack/react-query';

import { receiptUrlQuery } from '@/data/money/claims';
import { getFileName } from '@/lib/getFileName';
import { isPicture } from '@/lib/isPicture';
import Icon from '@/materials/basics/Icon/Icon';
import Interactive from '@/materials/basics/Interactive/Interactive';
import Media from '@/materials/basics/Media/Media';
import InlineError from '@/materials/components/InlineError/InlineError';

export type ClaimReceiptProps = {
	// The receipt's path in the private bucket receipts.
	path: string;
};

// The bucket is private, so the picture comes through a signed link that works for an hour; until it has loaded only
// the file's name shows.
const ClaimReceipt = ({ path }: ClaimReceiptProps) => {
	const receipt = useQuery(receiptUrlQuery(path));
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
