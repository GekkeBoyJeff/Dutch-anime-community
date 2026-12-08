'use client';

// 'use client' makes this component also run in the browser: the page mounts it there to print, with today's date.

import { getFileName } from '@/lib/getFileName';
import { EUROS, isPicture } from '@/lib/loadMoney';
import type { ClaimRow, MoneyPerson } from '@/lib/loadMoney';
import Media from '@/materials/basics/Media/Media';
import Title from '@/materials/basics/Title/Title';

// The pdf of the claims to pay: one A4 with who gets what on which account (in full, to type into the bank app), the
// total, and after it a page per receipt. The site never moves money itself; the treasurer pays from this list.

type ClaimsPrintProps = {
	// The ticked claims, to pay.
	items: ClaimRow[];
	// Who claimed them.
	people: Map<number, MoneyPerson>;
	// A signed link per receipt path, for the pictures on the pages after the list.
	receiptUrls: Map<string, string>;
	// Who made the pdf ("Name Surname").
	makerName: string;
};

const DAY = new Intl.DateTimeFormat('nl-NL', {
	day: 'numeric',
	month: 'long',
	year: 'numeric',
	timeZone: 'Europe/Amsterdam',
});

// The account to pay into, in full with the name on it, or cash when the member gave none.
const formatAccount = (claim: ClaimRow): string => {
	if (!claim.iban) {
		return 'Contant';
	}

	return claim.account_holder ? `${claim.iban} · ${claim.account_holder}` : claim.iban;
};

const ClaimsPrint = ({
	items,
	people,
	receiptUrls,
	makerName,
}: ClaimsPrintProps) => {
	let totalCents = 0;

	for (const claim of items) {
		totalCents += claim.amount_cents;
	}

	return (
		<>
			<section className="money-print-page">
				<header className="money-print-head">
					<Title
						value="Dutch Anime Community"
						size={4}
						element="p"
					/>
					<p className="body is-small">{`Declaraties te betalen · ${DAY.format(new Date())}`}</p>
				</header>
				<p className="money-print-label body is-caption">{`${items.length} ${items.length === 1 ? 'declaratie' : 'declaraties'}`}</p>
				<table className="money-print-table body is-small">
					<tbody>
						{items.map((claim) => (
							<tr key={claim.id}>
								<td className="money-print-cell">{people.get(claim.member_id)?.name ?? 'Verwijderd lid'}</td>
								<td className="money-print-cell">{claim.description}</td>
								<td className="money-print-cell">{formatAccount(claim)}</td>
								<td className="money-print-cell">{EUROS.format(claim.amount_cents / 100)}</td>
							</tr>
						))}
					</tbody>
					<tfoot className="money-print-total">
						<tr>
							<td
								colSpan={3}
								className="money-print-cell"
							>
								Samen
							</td>
							<td className="money-print-cell">{EUROS.format(totalCents / 100)}</td>
						</tr>
					</tfoot>
				</table>
				<p className="body is-caption">{`Gemaakt door ${makerName}. Met de bonnen als bijlage.`}</p>
			</section>
			{items.map((claim) => {
				// Only a picture with a signed link can go on the page; for a pdf or another file the page says where it is.
				const pictureUrl = isPicture(claim.receipt_path) ? receiptUrls.get(claim.receipt_path) : undefined;

				return (
					<section
						key={claim.id}
						className="money-print-page"
					>
						<p className="body is-small">
							{`${people.get(claim.member_id)?.name ?? 'Verwijderd lid'} · ${claim.description} · ${EUROS.format(claim.amount_cents / 100)}`}
						</p>
						{pictureUrl && (
							// Loaded at once, not when scrolled into view: the print dialog does not scroll.
							<Media
								variant="plain"
								src={pictureUrl}
								alt={`Bon: ${getFileName(claim.receipt_path)}`}
								isEager
							/>
						)}
						{!pictureUrl && (
							<p className="body is-small">{`De bon ${getFileName(claim.receipt_path)} staat bij de declaratie in het dashboard.`}</p>
						)}
					</section>
				);
			})}
		</>
	);
};

export default ClaimsPrint;
