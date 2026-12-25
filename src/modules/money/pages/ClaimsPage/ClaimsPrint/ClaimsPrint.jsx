import { formatDate } from '@/lib/formatDates';
import { formatEuros } from '@/lib/formatEuros';
import { getFileName } from '@/lib/getFileName';
import Media from '@/materials/basics/Media/Media';
import Title from '@/materials/basics/Title/Title';
import PrintHead from '@/materials/dashboard/PrintHead/PrintHead';
import type { ClaimRow, MoneyClaim } from '@/modules/money/data/claims';
import { isPicture } from '@/modules/money/lib/describeClaim';

export type ClaimsPrintProps = {
	// The ticked claims, to pay.
	items: MoneyClaim[];
	// A signed link per receipt path, for the pictures on the pages after the list.
	receiptUrls: Map<string, string>;
	// Who made the pdf ("Name Surname").
	makerName: string;
};

// The account to pay into, in full with the name on it, or cash when the member gave none.
const formatAccount = (claim: ClaimRow): string => {
	if (!claim.iban) {
		return 'Contant';
	}

	return claim.account_holder ? `${claim.iban} · ${claim.account_holder}` : claim.iban;
};

/**
 * ClaimsPrint is the pdf of the claims to pay: one A4 with who gets what on which account (in full, to type into the
 * bank app), the total, and after it a page per receipt. The site never moves money itself; the treasurer pays from
 * this list.
 */
const ClaimsPrint = ({
	items,
	receiptUrls,
	makerName,
}: ClaimsPrintProps) => {
	let totalCents = 0;

	for (const claim of items) {
		totalCents += claim.amount_cents;
	}

	return (
		<div className="claims-print">
			<section className="claims-print-page">
				<PrintHead text={`Declaraties te betalen · ${formatDate(new Date(), 'dayWithYear')}`} />
				<Title
					text={`${items.length} ${items.length === 1 ? 'declaratie' : 'declaraties'}`}
					size="caption-caps"
				/>
				<table className="claims-print-table body is-small">
					<tbody>
						{items.map((claim) => (
							<tr key={claim.id}>
								<td className="claims-print-cell">{claim.claimantName}</td>
								<td className="claims-print-cell">{claim.description}</td>
								<td className="claims-print-cell">{formatAccount(claim)}</td>
								<td className="claims-print-cell">{formatEuros(claim.amount_cents)}</td>
							</tr>
						))}
					</tbody>
					<tfoot className="claims-print-total">
						<tr>
							<td
								colSpan={3}
								className="claims-print-cell"
							>
								Samen
							</td>
							<td className="claims-print-cell">{formatEuros(totalCents)}</td>
						</tr>
					</tfoot>
				</table>
				<p className="body is-caption">{`Gemaakt door ${makerName}. Met de bonnen als bijlage.`}</p>
			</section>
			{items.map((claim) => {
				// Only a picture with a signed link can go on the page; for a pdf or another file the page says where it is.
				const path = claim.receipt_path;
				const pictureUrl = path !== null && isPicture(path) ? receiptUrls.get(path) : undefined;
				const fileName = path === null ? undefined : getFileName(path);

				return (
					<section
						key={claim.id}
						className="claims-print-page"
					>
						<p className="body is-small">
							{`${claim.claimantName} · ${claim.description} · ${formatEuros(claim.amount_cents)}`}
						</p>
						{pictureUrl && (
							// Loaded at once, not when scrolled into view: the print dialog does not scroll.
							<Media
								variant="plain"
								src={pictureUrl}
								alt={`Bon: ${fileName}`}
								isEager
							/>
						)}
						{!pictureUrl && fileName && (
							<p className="body is-small">{`De bon ${fileName} staat bij de declaratie in het dashboard.`}</p>
						)}
					</section>
				);
			})}
		</div>
	);
};

export default ClaimsPrint;
