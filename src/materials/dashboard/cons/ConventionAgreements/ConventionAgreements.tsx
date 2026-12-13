// ConventionAgreements is what was agreed with a con, newest first: each line with the face and first name of who wrote
// it down and the day, under a one-line field that writes down a new line when the page passes the convention.

import { useState } from 'react';

import { useWriteConventionAgreement } from '@/data/cons/agreements';
import type { ConsPerson } from '@/data/cons/consPeople';
import { formatWhen } from '@/lib/formatDates';
import { getFirstName } from '@/lib/members/getFirstName';
import Avatar from '@/materials/basics/Avatar/Avatar';
import FieldWithButton from '@/materials/forms/FieldWithButton/FieldWithButton';
import TextInput from '@/materials/forms/TextInput/TextInput';

// One line of what was agreed with the con, with who wrote it down.
export type ConventionAgreement = {
	id: number;
	text: string;
	createdAt: string;
	// Who wrote it down. Defaults to none: a member who is gone.
	writer?: ConsPerson;
};

export type ConventionAgreementsProps = {
	// The lines to show, newest first.
	items: ConventionAgreement[];
	// The convention a new line is written down for; the field and "Opslaan" show above the lines only with it, so a
	// page passes it only to whoever may change Cons. Defaults to none: only the lines.
	conventionId?: number;
};

type ConventionAgreementFormProps = {
	// The convention the new line is written down for.
	conventionId: number;
};

// The field and "Opslaan": the line is saved under the name of whoever writes it, and the field empties once it shows
// in the list.
const ConventionAgreementForm = ({ conventionId }: ConventionAgreementFormProps) => {
	const writeAgreement = useWriteConventionAgreement();
	const [text, setText] = useState('');

	const handleSave = () => writeAgreement.mutate({
		conventionId,
		text,
	}, {
		onSuccess: () => setText(''),
	});

	return (
		<FieldWithButton
			action={{
				value: 'Opslaan',
				disabled: text.trim() === '',
				isPending: writeAgreement.isPending,
				onClick: handleSave,
			}}
		>
			<TextInput
				size="small"
				maxLength={1000}
				placeholder="Schrijf wat er is afgesproken, met wie…"
				aria-label="Wat er is afgesproken"
				value={text}
				onChange={(change) => setText(change.target.value)}
			/>
		</FieldWithButton>
	);
};

const ConventionAgreements = ({
	items,
	conventionId,
}: ConventionAgreementsProps) => {
	return (
		<div className="convention-agreements">
			{conventionId !== undefined && <ConventionAgreementForm conventionId={conventionId} />}
			{items.length > 0 && (
				<ul className="convention-agreements-list">
					{items.map((agreement) => (
						<li
							key={agreement.id}
							className="convention-agreements-line"
						>
							<Avatar
								src={agreement.writer?.avatarUrl}
								size={24}
							/>
							<span className="convention-agreements-text">
								<span className="body is-caption convention-agreements-meta">
									{agreement.writer && (
										<span className="convention-agreements-writer">{getFirstName(agreement.writer.name)}</span>
									)}
									{agreement.writer && ' · '}
									{formatWhen(agreement.createdAt, 'day')}
								</span>
								<span className="body is-small convention-agreements-value">{agreement.text}</span>
							</span>
						</li>
					))}
				</ul>
			)}
			{items.length === 0 && <p className="body is-small">Nog niets afgesproken.</p>}
		</div>
	);
};

export default ConventionAgreements;
