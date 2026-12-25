import Icon from '@/materials/basics/Icon/Icon';
import Interactive from '@/materials/basics/Interactive/Interactive';
import type { IconFact } from '@/types/shapes';

export type IconFactListProps = {
	// The facts, in order.
	items: IconFact[];
};

/**
 * IconFactList is a short list of facts, each a line with an icon before it and a grey line under it: when and where an
 * event is, or when a post was placed, the event it is about and the partner it is with. A fact may link, then with
 * words before the link ("Samen met …").
 */
const IconFactList = ({ items }: IconFactListProps) => (
	<ul className="icon-fact-list">
		{items.map((fact) => (
			<li
				key={`${fact.icon} ${fact.value}`}
				className="icon-fact-list-item"
			>
				<Icon name={fact.icon} />
				<div>
					<p className="icon-fact-list-value">
						{fact.lead && `${fact.lead} `}
						{fact.url ? (
							<Interactive
								url={fact.url}
								value={fact.value}
								target={/^https?:\/\//.test(fact.url) ? '_blank' : undefined}
							/>
						) : fact.value}
						{fact.placeholder && (
							<>
								{' '}
								<span className="body is-small icon-fact-list-placeholder">{fact.placeholder}</span>
							</>
						)}
					</p>
					{fact.note && (
						<p className="body is-small icon-fact-list-note">{fact.note}</p>
					)}
				</div>
			</li>
		))}
	</ul>
);

export default IconFactList;
