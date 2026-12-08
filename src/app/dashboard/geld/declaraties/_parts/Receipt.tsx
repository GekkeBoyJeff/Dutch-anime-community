'use client';

// 'use client' makes this part also run in the browser: it loads the receipt's link there, with the member's session.

import { useQuery } from '@tanstack/react-query';

import { getFileName } from '@/lib/getFileName';
import { isPicture } from '@/lib/loadMoney';
import Icon from '@/materials/basics/Icon/Icon';
import Interactive from '@/materials/basics/Interactive/Interactive';
import Media from '@/materials/basics/Media/Media';
import InlineError from '@/materials/components/InlineError/InlineError';

import { receiptUrlQuery } from '../_data/loadReceiptUrl';

// The photo of a receipt (or a file icon with a pdf's name), which opens full size in a new tab. Used on the claim
// panel of "Geld › Declaraties" and on a claim's own page.

type ReceiptProps = {
	// The receipt's path in the private bucket receipts.
	path: string;
};

// The bucket is private, so the picture comes through a signed link that works for an hour; until it has loaded only
// the file's name shows.
const Receipt = ({ path }: ReceiptProps) => {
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
			className="money-receipt"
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
					<span className="money-receipt-file">
						<Icon name="file" />
					</span>
				)}
			<span className="body is-caption">{name}</span>
		</Interactive>
	);
};

export default Receipt;
