import Modal from '@/materials/components/Modal/Modal';
import RadioGroup from '@/materials/forms/RadioGroup/RadioGroup';
import { Constants } from '@/types/database.types';
import type { Enums } from '@/types/database.types';

type PracticalIcon = Enums<'practical_part_icon'>;

export type PracticalIconDialogProps = {
	// Whether it is open.
	open: boolean;
	// The title of the part: "Parkeren en ov"; empty for a part without one yet.
	partTitle: string;
	// The icon it has now.
	value: PracticalIcon;
	// Called with the icon chosen.
	onValueChange: (icon: PracticalIcon) => void;
	// "Klaar", or closed another way.
	onClose: () => void;
};

const ICONS = Constants.public.Enums.practical_part_icon;

// What each icon stands for.
const ICON_LABELS: Record<PracticalIcon, string> = {
	info: 'Info',
	door: 'Ingang',
	car: 'Reizen',
	clock: 'Tijden',
	plug: 'Stand',
	gem: 'Afspraken',
	warning: 'Regels',
};

/**
 * PracticalIconDialog is the choice of the icon before a part of Informatie: the seven there are, each with its word. A
 * tap shows it at once in the form behind it.
 */
const PracticalIconDialog = ({
	open,
	partTitle,
	value,
	onValueChange,
	onClose,
}: PracticalIconDialogProps) => {
	const handleChoose = (chosen: string) => {
		const icon = ICONS.find((item) => item === chosen);

		if (icon) {
			onValueChange(icon);
		}
	};

	return (
		<Modal
			open={open}
			title={`Icoon voor ${partTitle || 'dit onderdeel'}`}
			text="Het staat voor de naam, bij de informatie van de con en van elke editie."
			confirmLabel="Klaar"
			cancelLabel=""
			onConfirm={onClose}
			onClose={onClose}
		>
			<RadioGroup
				variant="tile"
				ariaLabel="Icoon"
				items={ICONS.map((icon) => ({
					value: icon,
					label: ICON_LABELS[icon],
					icon,
				}))}
				value={value}
				onValueChange={handleChoose}
			/>
		</Modal>
	);
};

export default PracticalIconDialog;
