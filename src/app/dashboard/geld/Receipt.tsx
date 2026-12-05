'use client';

// 'use client' makes this component also run in the browser: it asks Supabase for the receipt's link there.

import { useEffect, useState } from 'react';

import { getFileName } from '@/lib/getFileName';
import { isPicture, loadReceiptUrl } from '@/lib/loadMoney';
import Icon from '@/materials/basics/Icon/Icon';
import Interactive from '@/materials/basics/Interactive/Interactive';
import Media from '@/materials/basics/Media/Media';

// The photo of a receipt (or a file icon with a pdf's name), which opens full size in a new tab. Used on the claim
// panel of "Geld › Declaraties" and on a claim's own page.

type ReceiptProps = {
	// The receipt's path in the private bucket receipts.
	path: string;
};

// The bucket is private, so the picture comes through a signed link that works for an hour. When there is no link
// (the file is missing), only the file's name shows.
const Receipt = ({ path }: ReceiptProps) => {
	const [url, setUrl] = useState<string>();

	useEffect(() => {
		loadReceiptUrl(path).then(setUrl);
	}, [path]);

	const name = getFileName(path);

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
