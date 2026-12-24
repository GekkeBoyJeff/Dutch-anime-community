import { useState } from 'react';

import type { Person } from '@/data/loadPeople';
import { formatList } from '@/lib/formatList';
import { getFirstName } from '@/lib/getFirstName';
import Button from '@/materials/basics/Button/Button';
import Interactive from '@/materials/basics/Interactive/Interactive';
import Chip from '@/materials/components/Chip/Chip';
import SearchChoice from '@/materials/dashboard/SearchChoice/SearchChoice';
import { thanksMemberSearchQuery } from '@/modules/members/data/memberSearches';
import { useMemberSearch } from '@/modules/members/hooks/useMemberSearch';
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

// The value of the choice that adds the typed name of someone who is not in the Discord.
const NAME_CHOICE = 'name';

/**
 * PostThanksNames is "Met dank aan" in the editor of a thank-you post: every name of the staff and every name added by
 * hand as a chip, switched off ones dimmed, and "Iemand toevoegen", which finds a member of the server by name or
 * Discord username, or takes the typed name of someone who is not.
 */
const PostThanksNames = ({
	post,
	staff,
	canEdit,
	onChange,
}: PostThanksNamesProps) => {
	const [isAddingName, setIsAddingName] = useState(false);
	const search = useMemberSearch(thanksMemberSearchQuery, (member) => ({
		value: String(member.memberId),
		label: member.name,
		description: `@${member.handle}`,
	}));
	const typedName = search.field.query.trim();
	const staffNames = staff.map((person) => person.name);
	const thanksChoices = [...new Set([...staffNames, ...post.thanks_names])];
	const offNames = thanksChoices.filter((name) => !post.thanks_names.includes(name));

	const handleStopAdding = () => {
		search.field.onQueryChange('');
		setIsAddingName(false);
	};

	// A member is thanked by their first name, as the staff of the event are; a typed name stays as it was typed.
	const chosenName = search.field.value === NAME_CHOICE ? typedName : search.chosen && getFirstName(search.chosen.name);

	const handleAdd = () => {
		if (chosenName && !post.thanks_names.includes(chosenName)) {
			onChange({ thanks_names: [...post.thanks_names, chosenName] });
		}

		handleStopAdding();
	};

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
				<div className="post-editor-thanks-add-name">
					<SearchChoice
						label="Iemand toevoegen"
						placeholder="Zoek een lid, of typ een naam"
						{...search.field}
						items={typedName
							? [
								...search.field.items,
								{
									value: NAME_CHOICE,
									label: `“${typedName}” toevoegen`,
									description: 'Voor iemand die niet in de Discord zit.',
								},
							]
							: search.field.items}
					/>
					<div className="post-editor-thanks-add-actions">
						<Button
							variant="outline"
							value={chosenName ? `${chosenName} toevoegen` : 'Toevoegen'}
							disabled={!chosenName}
							onClick={handleAdd}
						/>
						<Button
							variant="text"
							value="Annuleren"
							onClick={handleStopAdding}
						/>
					</div>
				</div>
			)}
		</div>
	);
};

export default PostThanksNames;
