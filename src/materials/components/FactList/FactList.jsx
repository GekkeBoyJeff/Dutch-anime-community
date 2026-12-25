import { classNames } from '@/lib/classNames';
import Button from '@/materials/basics/Button/Button';
import Link from '@/materials/basics/Link/Link';

/**
 * FactList is a list of short facts, each a label with what it says: the programme of an event (a time and what
 * happens), what is good to know before you go, who Amelia is, the sums of a year on "Geld", or a member's own details
 * on "Jij", what to know about a con, or the questions of a form with their answers. The labels line up in one column,
 * as wide as the longest label or of one fixed width, or stand above their values in two columns or in one.
 */
const FactList = ({
	items = [],
	variant = 'standard',
}) => {
	return (
		<dl className={classNames('fact-list', variant !== 'standard' && `is-${variant}`)}>
			{items.map((fact, index) => (
				<div
					// Two facts can share a label, or have none, and the list never changes order while it shows.
					key={`${fact.label}-${index}`}
					className={classNames('fact-list-row', fact.isTotal && 'is-total', fact.action && 'has-action', !fact.label && 'is-unlabelled')}
				>
					{fact.label && <dt className="fact-list-label">{fact.label}</dt>}
					<dd className={classNames('fact-list-value', fact.tone && `is-${fact.tone}`)}>
						{fact.url && (
							<Link
								value={fact.value}
								url={fact.url}
							/>
						)}
						{!fact.url && fact.value}
					</dd>
					{fact.action && (
						<dd className="fact-list-action">
							<Button
								size="small"
								{...fact.action}
							/>
						</dd>
					)}
				</div>
			))}
		</dl>
	);
};

export default FactList;
