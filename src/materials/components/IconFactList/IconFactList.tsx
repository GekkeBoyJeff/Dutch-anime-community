// IconFactList is a short list of facts, each a line with an icon before it and a grey line under it: when and where an
// event is, or when a post was placed, the event it is about and the partner it is with. A fact may link, then with
// words before the link ("Samen met …").

import Icon from '@/materials/basics/Icon/Icon';
import type { IconName } from '@/materials/basics/Icon/Icon';
import Interactive from '@/materials/basics/Interactive/Interactive';

// One line of the list.
export type IconFact = {
	// The icon before the line: 'calendar', 'map-pin', 'ticket', 'users'.
	icon: IconName;
	// Words before a link: 'Samen met'. Defaults to none.
	lead?: string;
	// The line: 'Zaterdag 17 januari', 'Geplaatst op 12 november 2026', or the link's text.
	value: string;
	// Where the line links, underlined; an address on another site opens in a new tab. Defaults to none: plain words.
	url?: string;
	// The grey line under it: '13:00 tot 18:00', 'Bijgewerkt op 13 november om 10:15'. Defaults to none.
	note?: string;
	// A word in a grey box after the line, for what is filled in later: 'publicatiedatum'. Defaults to none.
	placeholder?: string;
};

export type IconFactListProps = {
	// The facts, in order.
	items: IconFact[];
};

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
