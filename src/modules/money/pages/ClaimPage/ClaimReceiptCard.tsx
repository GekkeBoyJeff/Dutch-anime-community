import { useQuery } from '@tanstack/react-query';

import Card from '@/materials/components/Card/Card';
import ClaimReceipt from '@/modules/money/components/ClaimReceipt/ClaimReceipt';
import { receiptUrlQuery } from '@/modules/money/data/claims';

export type ClaimReceiptCardProps = {
	// The receipt's path in the private bucket receipts; null once it was removed, two years after its money year.
	path: string | null;
};

/**
 * ClaimReceiptCard is the "Bon" card of a claim's own page in "Geld › Declaraties": the receipt, with "Openen" to see
 * it full size in a new tab once its link has loaded. The receipt loads the same link (one query) and says so itself
 * when it fails.
 */
const ClaimReceiptCard = ({ path }: ClaimReceiptCardProps) => {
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
			<ClaimReceipt path={path} />
		</Card>
	);
};

export default ClaimReceiptCard;
