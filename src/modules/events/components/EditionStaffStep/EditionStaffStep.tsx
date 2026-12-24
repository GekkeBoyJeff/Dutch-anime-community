import { formatList } from '@/lib/formatList';
import { getFirstName } from '@/lib/getFirstName';
import { RANK_LABELS } from '@/lib/ranksAndRoles';
import Button from '@/materials/basics/Button/Button';
import InlineError from '@/materials/components/InlineError/InlineError';
import Checkbox from '@/materials/forms/Checkbox/Checkbox';
import TextInput from '@/materials/forms/TextInput/TextInput';
import type { PickedStaff } from '@/modules/events/components/AddStaffDialog/AddStaffDialog';
import { isSamePerson } from '@/modules/events/lib/isSamePerson';
import { hostSearchQuery } from '@/modules/members/data/memberSearches';
import { useMemberSearch } from '@/modules/members/hooks/useMemberSearch';

// The newest edition, whose staff can be ticked.
type LatestStaff = {
	// Its name ("Zomer 2027").
	name: string;
	staff: PickedStaff[];
};

export type EditionStaffStepProps = {
	// Who is chosen.
	value: PickedStaff[];
	// The newest edition. Defaults to none: there is nobody to tick, only the search.
	latest?: LatestStaff;
	// The id of the member who plans, whose own row says so.
	ownMemberId: number;
	// Called with who is chosen after every tick.
	onValueChange: (value: PickedStaff[]) => void;
};

const WITHOUT_ACCOUNT_TEXT = 'Voor iemand zonder account, zoals een vriend van de stand. Krijgt geen melding: jij zet diegene in het rooster.';

// The line under a name: the rank, with "jij" for who plans, or that they have no account.
const formatPersonLine = (person: PickedStaff, ownMemberId: number): string | undefined => {
	if (person.memberId === undefined) {
		return 'Geen account · jij zet diegene in het rooster';
	}

	return [person.rank && RANK_LABELS[person.rank], person.memberId === ownMemberId && 'jij'].filter(Boolean).join(' · ') || undefined;
};

/**
 * EditionStaffStep is the step "Staff" of a new edition of a con: who helped last time, to tick (all at once too), and
 * a search for anyone else: a member, or a name that is added as someone without an account, whom the event team plans
 * in. Only members hear that they are on the staff, once the edition is published.
 */
const EditionStaffStep = ({
	value,
	latest,
	ownMemberId,
	onValueChange,
}: EditionStaffStepProps) => {
	const search = useMemberSearch(hostSearchQuery, (member) => ({
		value: String(member.memberId),
		label: member.name,
	}));
	const typedName = search.field.query.trim();
	const latestStaff = latest?.staff ?? [];
	const others = value.filter((person) => !latestStaff.some((item) => isSamePerson(item, person)));
	const nameOnly = { name: typedName };

	const isChosen = (person: PickedStaff): boolean => value.some((item) => isSamePerson(item, person));
	const handleTick = (person: PickedStaff, checked: boolean) => onValueChange(checked
		? [...value, person]
		: value.filter((item) => !isSamePerson(item, person)));

	return (
		<div className="edition-staff-step">
			<TextInput
				type="search"
				icon="search"
				placeholder="Zoek een lid, of typ een naam"
				aria-label="Zoek een lid, of typ een naam"
				maxLength={100}
				value={search.field.query}
				onChange={(change) => search.field.onQueryChange(change.target.value)}
			/>

			{typedName === '' && latest && latestStaff.length > 0 && (
				<div className="edition-staff-step-head">
					<p className="body is-small edition-staff-step-title">{`Bij ${latest.name}`}</p>
					<Button
						variant="text"
						value={`Alle ${latestStaff.length} kiezen`}
						onClick={() => onValueChange([...latestStaff, ...others])}
					/>
				</div>
			)}

			{typedName === '' && (
				<div className="edition-staff-step-list">
					{[...latestStaff, ...others].map((person) => (
						<Checkbox
							key={person.memberId ?? person.name}
							variant="row"
							label={person.name}
							description={formatPersonLine(person, ownMemberId)}
							avatar={{
								src: person.avatarUrl,
								name: person.memberId === undefined ? person.name : undefined,
							}}
							checked={isChosen(person)}
							onCheckedChange={(checked) => handleTick(person, checked)}
						/>
					))}
				</div>
			)}

			{typedName !== '' && (
				<>
					{search.field.status === 'failed' && (
						<InlineError
							text="De leden zijn niet geladen."
							onRetry={search.field.onRetry}
						/>
					)}
					{search.field.status === 'none' && <p className="body is-small edition-staff-step-note">Geen lid met deze naam.</p>}
					{search.rows.length > 0 && (
						<div className="edition-staff-step-list">
							<p className="body is-caption edition-staff-step-note">Leden</p>
							{search.rows.map((member) => {
								const { handle, ...person } = member;

								return (
									<Checkbox
										key={person.memberId}
										variant="row"
										label={person.name}
										description={`@${handle} · ${RANK_LABELS[person.rank]}`}
										avatar={{ src: person.avatarUrl }}
										checked={isChosen(person)}
										onCheckedChange={(checked) => handleTick(person, checked)}
									/>
								);
							})}
						</div>
					)}
					<Checkbox
						variant="card"
						label={`“${typedName}” toevoegen zonder account`}
						description={WITHOUT_ACCOUNT_TEXT}
						checked={isChosen(nameOnly)}
						onCheckedChange={(checked) => handleTick(nameOnly, checked)}
					/>
					{value.length > 0 && (
						<p className="body is-small edition-staff-step-note">{`Gekozen: ${formatList(value.map((person) => getFirstName(person.name)))}`}</p>
					)}
				</>
			)}
		</div>
	);
};

export default EditionStaffStep;
