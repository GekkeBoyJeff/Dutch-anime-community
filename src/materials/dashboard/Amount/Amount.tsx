// Amount is an amount of money, large at the top of a panel (a declaration, a cost, a donation), with a line under it
// that separates it from the details below.

import { classNames } from '@/lib/classNames';

export type AmountProps = {
	// The amount without the euro sign, written the Dutch way ("46,80", "1.320,00").
	value: string;
	// Extra classes on the root element.
	className?: string;
};

const Amount = ({
	value,
	className,
}: AmountProps) => {
	return (
		<p className={classNames('amount', className)}>
			<span className="amount-currency">€</span>
			<span className="amount-value">{value}</span>
		</p>
	);
};

export default Amount;
