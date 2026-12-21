// PostThanksNames is "Met dank aan" in the editor of a thank-you post: every name of the staff and every name added by
// hand as a chip, switched off ones dimmed, and "Iemand toevoegen" for a name that is not on the staff.

import { useState } from 'react';

import type { Person } from '@/data/loadPeople';
import { formatList } from '@/lib/formatList';
import Button from '@/materials/basics/Button/Button';
import Interactive from '@/materials/basics/Interactive/Interactive';
import Chip from '@/materials/components/Chip/Chip';
import TextInput from '@/materials/forms/TextInput/TextInput';
import type { Tables, TablesUpdate } from '@/types/database.types';

// The line beside "Met dank aan": who of the staff is switched off and so not on the site ("<naam> staat uit", "<naam>
// en <naam> staan uit").
const formatThanksNote = (offNames: string[]): string => {
	if (offNames.length === 0) {
		return 'de staff van het evenement; wie uit staat, komt niet op de site';
	}

	return `de staff van het evenement; ${formatList(offNames)} ${offNames.length === 1 ? 'staat' : 'staan'} uit`;
};

export type PostThanksNamesProps = {
	// The thank-you post as it is in the editor.
	post: Tables<'posts'>;
	// The staff of its event, for their faces.
	staff: Person[];
	// Whether names can be switched on and off and added.
	canEdit: boolean;
	// Called with the changed fields of the post.
	onChange: (change: TablesUpdate<'posts'>) => void;
};

const PostThanksNames = ({
	post,
	staff,
	canEdit,
	onChange,
}: PostThanksNamesProps) => {
	const [newName, setNewName] = useState('');
	const [isAddingName, setIsAddingName] = useState(false);
	const staffNames = staff.map((person) => person.name);
	const thanksChoices = [...new Set([...staffNames, ...post.thanks_names])];
	const offNames = thanksChoices.filter((name) => !post.thanks_names.includes(name));

	return (
		<div className="post-editor-thanks-part">
			<p className="body is-small post-editor-thanks-label">
				<strong className="post-editor-thanks-emphasis">Met dank aan</strong>
				{` ${formatThanksNote(offNames)}`}
			</p>
			<ul className="post-editor-thanks-names">
				{thanksChoices.map((name) => {
					const isOn = post.thanks_names.includes(name);
					const person = staff.find((member) => member.name === name);

					return (
						<li
							key={name}
							className="post-editor-thanks-name"
						>
							{isOn && (
								<Chip
									value={name}
									avatar={{ src: person?.avatarUrl }}
									onRemove={canEdit
										? () => onChange({ thanks_names: post.thanks_names.filter((thanked) => thanked !== name) })
										: undefined}
								/>
							)}
							{!isOn && (
								<Interactive
									ariaLabel={`${name} weer aanzetten`}
									disabled={!canEdit}
									onClick={() => onChange({ thanks_names: [...post.thanks_names, name] })}
								>
									<Chip
										avatar={{ src: person?.avatarUrl }}
										value={name}
										isOff
									/>
								</Interactive>
							)}
						</li>
					);
				})}
				{canEdit && !isAddingName && (
					<li>
						<Button
							variant="dashed"
							icon="plus"
							value="Iemand toevoegen"
							onClick={() => setIsAddingName(true)}
						/>
					</li>
				)}
			</ul>
			{canEdit && isAddingName && (
				<form
					className="post-editor-thanks-add-name"
					onSubmit={(event) => {
						event.preventDefault();

						const name = newName.trim();

						if (name && !post.thanks_names.includes(name)) {
							onChange({ thanks_names: [...post.thanks_names, name] });
						}

						setNewName('');
						setIsAddingName(false);
					}}
				>
					<TextInput
						placeholder="Naam"
						aria-label="Naam van wie je toevoegt"
						maxLength={60}
						autoFocus
						value={newName}
						onChange={(change) => setNewName(change.target.value)}
					/>
					<Button
						type="submit"
						variant="outline"
						value="Toevoegen"
					/>
				</form>
			)}
		</div>
	);
};

export default PostThanksNames;
