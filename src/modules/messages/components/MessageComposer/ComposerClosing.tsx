import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';

import type { OwnMember } from '@/data/viewer';
import { CLOSING_URL } from '@/lib/urls/buildMessageUrls';
import Button from '@/materials/basics/Button/Button';
import Icon from '@/materials/basics/Icon/Icon';
import type { IconName } from '@/materials/basics/Icon/Icon';
import Interactive from '@/materials/basics/Interactive/Interactive';
import Menu from '@/materials/components/Menu/Menu';
import type { MenuItem } from '@/materials/components/Menu/Menu';
import RichTextField from '@/materials/forms/RichTextField/RichTextField';
import MailBanner from '@/modules/messages/components/MailBanner/MailBanner';
import { closingsQuery } from '@/modules/messages/data/closings';
import { fillClosing, summarizeClosing } from '@/modules/messages/lib/fillClosing';

// The closings the member picks from the choice of a closing: DAC's, their own, or none.
type PickableClosing = 'everyone' | 'own' | 'none';

// Which closing goes under this mail: one picked, or one changed in this mail only.
type ComposerClosingChoice = PickableClosing | 'changed';

// What the choice of a closing calls each closing.
const CLOSING_LABELS: Record<PickableClosing, string> = {
	everyone: 'Die van DAC',
	own: 'Mijn eigen',
	none: 'Geen afsluiting',
};

// The icon of each closing in its choice: DAC's for everyone, the member's own, or none.
const CLOSING_ICONS: Record<PickableClosing, IconName> = {
	everyone: 'users',
	own: 'user',
	none: 'close',
};

// The heading of the choice of a closing, and the name of its button for a screen reader.
const CLOSING_HEADING = 'Afsluiting van deze mail';

// The line under "Geen afsluiting": without a closing the mail ends with its text, without the picture either.
const NO_CLOSING_TEXT = 'Alleen je eigen tekst';

// A filled closing on one line ("Groetjes, Yuki Tan · Dutch Anime Community").
const toClosingLine = (closing: string): string => summarizeClosing(closing).replace('\n', ' ');

type ChangedClosingProps = {
	// The closing as changed in this mail, a little HTML.
	value: string;
	// Called with the closing as it is typed.
	onValueChange: (html: string) => void;
	// Puts the usual closing back.
	onReset: () => void;
};

// A closing changed in this mail only, in a soft box under the text: its heading with "Terugzetten" at the end, the
// closing to type in place, and under it the picture with DAC's leaves and name.
const ChangedClosing = ({
	value,
	onValueChange,
	onReset,
}: ChangedClosingProps) => (
	<div className="message-composer-changed">
		<p className="body is-caption message-composer-changed-head">
			<Icon name="edit" />
			Afsluiting, alleen in deze mail
			<Button
				variant="text-underline"
				value="Terugzetten"
				onClick={onReset}
			/>
		</p>
		<RichTextField
			value={value}
			onValueChange={onValueChange}
			ariaLabel={CLOSING_HEADING}
			variant="plain"
		/>
		<MailBanner />
	</div>
);

// The closing of a mail while it is written.
type ComposerClosingState = {
	// The closings the member may pick, in order.
	choices: PickableClosing[];
	// What each closing says, a little HTML with the member's name; null for none and while the closings load.
	texts: Record<PickableClosing, string | null>;
	// The closing picked, or the one changed in this mail only.
	choice: ComposerClosingChoice;
	// The closing that goes out, a little HTML; null for none.
	closing: string | null;
	// The closing as changed in this mail only.
	changedText: string;
	// Whether the closings still load.
	isLoading: boolean;
	pick: (choice: PickableClosing) => void;
	setChangedText: (html: string) => void;
	// Makes the closing that goes out a text of this mail only, to change in place.
	startChange: () => void;
	// Back to the closing chosen on "Berichten › Afsluiting".
	reset: () => void;
};

// The closing under a mail: until the member picks another for this mail, the one they chose on "Berichten ›
// Afsluiting". When the closings did not load, the mail goes without one.
export const useComposerClosing = (own: OwnMember): ComposerClosingState => {
	const closings = useQuery(closingsQuery(own));
	const [chosen, setChosen] = useState<ComposerClosingChoice>();
	const [changedText, setChangedText] = useState('');
	const texts: Record<PickableClosing, string | null> = {
		everyone: closings.data ? fillClosing(closings.data.everyone, own.name) : null,
		own: closings.data?.own ? fillClosing(closings.data.own.body, own.name) : null,
		none: null,
	};
	const choice = chosen ?? (closings.data?.own?.is_used ? 'own' : 'everyone');
	const closing = choice === 'changed' ? changedText || null : texts[choice];

	return {
		// "Mijn eigen" only for a member who wrote one.
		choices: texts.own ? ['everyone', 'own', 'none'] : ['everyone', 'none'],
		texts,
		choice,
		closing,
		changedText,
		isLoading: closings.isPending,
		pick: setChosen,
		setChangedText,
		startChange: () => {
			setChangedText(closing ?? texts.everyone ?? '');
			setChosen('changed');
		},
		reset: () => {
			setChosen(undefined);
			setChangedText('');
		},
	};
};

type ComposerClosingProps = {
	// Whether the screen is a phone: the choice of a closing is then a sheet from the bottom instead of a menu.
	isPhone: boolean;
	// The closing of the mail.
	closing: ComposerClosingState;
};

/**
 * ComposerClosing is the closing under the text of a mail while it is written (MessageComposer), or a text of this mail
 * only. The closing that goes out is one grey line ("Groetjes, Yuki Tan · Dutch Anime Community", or "Geen afsluiting")
 * that opens the choice of a closing: from the tablet up a menu at the line under the heading "Afsluiting van deze
 * mail", each closing with what it says, then "Aanpassen in deze mail" and "Naar Afsluiting"; on a phone the same
 * choice as a sheet from the bottom.
 */
const ComposerClosing = ({
	isPhone,
	closing,
}: ComposerClosingProps) => {
	if (closing.choice === 'changed') {
		return (
			<ChangedClosing
				value={closing.changedText}
				onValueChange={closing.setChangedText}
				onReset={closing.reset}
			/>
		);
	}

	const choice = closing.choice;
	const line = closing.closing ? toClosingLine(closing.closing) : CLOSING_LABELS[choice];
	const actions: MenuItem[] = [
		{
			label: 'Aanpassen in deze mail',
			icon: 'edit',
			onClick: closing.startChange,
		},
		{
			label: 'Naar Afsluiting',
			icon: 'arrow-right',
			url: CLOSING_URL,
		},
	];
	const choiceItems: MenuItem[] = closing.choices.map((other) => {
		const text = closing.texts[other];

		return {
			label: CLOSING_LABELS[other],
			icon: CLOSING_ICONS[other],
			description: text ? toClosingLine(text) : NO_CLOSING_TEXT,
		};
	});

	return (
		<Menu
			heading={CLOSING_HEADING}
			value={CLOSING_LABELS[choice]}
			items={choiceItems}
			actions={actions}
			triggerLabel={CLOSING_HEADING}
			isSheet={isPhone}
			onValueChange={(label) => {
				const picked = closing.choices.find((other) => CLOSING_LABELS[other] === label);

				if (picked) {
					closing.pick(picked);
				}
			}}
		>
			<Interactive
				className="message-composer-closing"
				ariaLabel={`${CLOSING_HEADING}: ${CLOSING_LABELS[choice]}`}
			>
				<Icon name="edit" />
				<span className="message-composer-closing-text">{line}</span>
			</Interactive>
		</Menu>
	);
};

export default ComposerClosing;
