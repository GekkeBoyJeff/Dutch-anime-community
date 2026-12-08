'use client';

// 'use client' makes this card also run in the browser: it reads the receipt's link there, with the member's session.

import { useQuery } from '@tanstack/react-query';

import Card from '@/materials/components/Card/Card';

import { receiptUrlQuery } from '../../_data/loadReceiptUrl';
import Receipt from '../../_parts/Receipt';

// The "Bon" card of a claim's own page in "Geld › Declaraties": the receipt, with "Openen" to see it full size in a new
// tab once its link has loaded. The receipt loads the same link (one query) and says so itself when it fails.

type ReceiptCardProps = {
	// The receipt's path in the private bucket receipts.
	path: string;
};

const ReceiptCard = ({ path }: ReceiptCardProps) => {
	const receipt = useQuery(receiptUrlQuery(path));

	return (
		<Card
			variant="outline"
			title="Bon"
			action={receipt.data
				? {
					value: 'Openen',
					url: receipt.data,
					target: '_blank',
				}
				: undefined}
		>
			<Receipt path={path} />
		</Card>
	);
};

export default ReceiptCard;
