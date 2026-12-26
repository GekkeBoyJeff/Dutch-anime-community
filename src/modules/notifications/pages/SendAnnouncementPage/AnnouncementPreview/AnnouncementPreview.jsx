import FactList from '@/materials/components/FactList/FactList';
import ListItem from '@/materials/components/ListItem/ListItem';
import { NOTIFICATION_KINDS } from '@/modules/notifications/lib/notificationKinds';

/**
 * AnnouncementPreview is a notification of "Melding versturen" before it goes: the row as "Meldingen" will show it, who
 * it goes to and what a tap opens.
 */
const AnnouncementPreview = ({
	// The title as it is typed; before one is typed the row says what goes there.
	title,
	// The text as it is typed; an empty text is left out of the row.
	text,
	// Who it goes to, in words ("Yakuza en Penningmeester"); '' before a choice.
	recipients,
	// The page a tap opens ("/regels/"); '' for none: then a tap opens Meldingen.
	url,
}) => (
	<>
		<ul className="announcement-preview-row">
			<ListItem
				mark={{
					icon: NOTIFICATION_KINDS.announcements.icon,
					tone: 'muted',
				}}
				title={title.trim() || 'Titel van de melding'}
				sub={text.trim() || undefined}
				value="Nu"
			/>
		</ul>
		<FactList
			variant="label-column"
			items={[
				{
					label: 'Naar',
					value: recipients || 'Nog niet gekozen',
				},
				{
					label: 'Tik opent',
					value: url || 'Meldingen, waar de hele tekst staat',
				},
			]}
		/>
	</>
);

export default AnnouncementPreview;
