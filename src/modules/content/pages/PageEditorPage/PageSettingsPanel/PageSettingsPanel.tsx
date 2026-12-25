import { getSiteHost } from '@/lib/buildSiteUrl';
import Icon from '@/materials/basics/Icon/Icon';
import Interactive from '@/materials/basics/Interactive/Interactive';
import Field from '@/materials/forms/Field/Field';
import Select from '@/materials/forms/Select/Select';
import Switch from '@/materials/forms/Switch/Switch';
import TextInput from '@/materials/forms/TextInput/TextInput';
import type { NavLink } from '@/materials/structures/Navigation/Navigation';
import { getMediaUrl } from '@/modules/content/data/mediaPhotos';
import { findPathProblem } from '@/modules/content/lib/findPathProblem';
import { PAGE_DESCRIPTION_MAX, PAGE_TITLE_MAX } from '@/modules/content/lib/pageProblems';
import type { PageSettings } from '@/modules/content/lib/pageVersion';
import BlockIcon from '@/modules/content/pages/PageEditorPage/BlockIcon/BlockIcon';
import BlockImageField from '@/modules/content/pages/PageEditorPage/BlockImageField/BlockImageField';
import BlockTypedField from '@/modules/content/pages/PageEditorPage/BlockTypedField/BlockTypedField';
import PageEditorPanel from '@/modules/content/pages/PageEditorPage/PageEditorPanel/PageEditorPanel';
import PageEditorPanelGroup from '@/modules/content/pages/PageEditorPage/PageEditorPanelGroup/PageEditorPanelGroup';

export type PageSettingsPanelProps = {
	// The settings of the page as they are in the editor now.
	settings: PageSettings;
	// Whether the settings can be changed (edit access to "Inhoud").
	canEdit: boolean;
	// The addresses of the other pages, which this page cannot take.
	takenPaths: string[];
	// The items of the menu bar this page shows (its own, or Home's), to choose its current item from.
	navItems: NavLink[];
	// "Live sinds 12 november", under "Versies". Defaults to none, for a page that was never live.
	liveSince?: string;
	// Called with the new settings, and the field it came from (one step per field for "Ongedaan maken").
	onChange: (settings: PageSettings, field: string) => void;
	// Called by "Versies".
	onOpenVersions: () => void;
};

// The value of "Actief in het menu" when no item is chosen; the setting itself is then empty.
const NO_ACTIVE_ITEM = 'none';

/**
 * PageSettingsPanel is the page itself, behind the gear in the editor's bar: its title, its address, which item of the
 * menu bar is current on it, the text and picture for Google and a shared link, and whether it is on the site.
 *
 * Like the blocks, a change here goes live when the web developer approves it. Home keeps its address and stays on the
 * site.
 */
const PageSettingsPanel = ({
	settings,
	canEdit,
	takenPaths,
	navItems,
	liveSince,
	onChange,
	onOpenVersions,
}: PageSettingsPanelProps) => {
	const isHome = settings.path === '/';
	const pathProblem = findPathProblem(settings.path, takenPaths);

	const changeSetting = <Key extends keyof PageSettings>(key: Key, value: PageSettings[Key]) => {
		onChange({
			...settings,
			[key]: value,
		}, key);
	};

	return (
		<PageEditorPanel
			tile={{ icon: 'settings' }}
			title="Pagina"
			text="Titel, adres, menu en hoe hij gedeeld wordt"
			className="page-settings-panel"
		>
			<PageEditorPanelGroup title="Pagina">
				<BlockTypedField
					label="Titel"
					max={PAGE_TITLE_MAX}
					value={settings.title}
					disabled={!canEdit}
					onValueChange={(title) => changeSetting('title', title)}
				/>
				<Field
					label="Adres"
					description={isHome ? 'Home blijft op dit adres.' : 'Verander je het, dan stuurt het oude adres door.'}
					error={pathProblem}
					isInvalid={pathProblem !== undefined}
				>
					<TextInput
						size="compact"
						prefix={`${getSiteHost()}/`}
						className="page-settings-panel-address"
						value={settings.path.slice(1)}
						disabled={!canEdit || isHome}
						onValueChange={(value) => changeSetting('path', `/${value.trim().toLowerCase()}`)}
					/>
				</Field>
				<Field
					label="Actief in het menu"
					description="Dit item licht op in de menubalk. Op het adres van een item of een adres eronder licht het ook vanzelf op."
				>
					<Select
						size="compact"
						items={[
							{
								value: NO_ACTIVE_ITEM,
								label: 'Geen',
							},
							...navItems.map((item) => ({
								value: item.url,
								label: `${item.value} · ${item.url}`,
							})),
						]}
						value={settings.activeMenuUrl || NO_ACTIVE_ITEM}
						disabled={!canEdit}
						onValueChange={(value) => changeSetting('activeMenuUrl', value && value !== NO_ACTIVE_ITEM ? value : '')}
					/>
				</Field>
			</PageEditorPanelGroup>

			<PageEditorPanelGroup title="Google en delen">
				<BlockTypedField
					label="Beschrijving"
					max={PAGE_DESCRIPTION_MAX}
					hint="Wat Google en een gedeelde link laten zien."
					isMultiline
					value={settings.description}
					disabled={!canEdit}
					onValueChange={(description) => changeSetting('description', description)}
				/>
				<BlockImageField
					label="Deelbeeld"
					hint="Als iemand de pagina deelt · 1200 × 630"
					value={settings.shareImagePath ? getMediaUrl(settings.shareImagePath) : ''}
					disabled={!canEdit}
					onValueChange={(path) => changeSetting('shareImagePath', path ?? '')}
				/>
			</PageEditorPanelGroup>

			<PageEditorPanelGroup title="Zichtbaar">
				<Switch
					size="compact"
					label="Op de site"
					description={isHome ? 'Home staat altijd op de site.' : 'Uit: de pagina is weg en het adres geeft een nette melding.'}
					checked={settings.isVisible}
					disabled={!canEdit || isHome}
					onCheckedChange={(checked) => changeSetting('isVisible', checked)}
				/>
			</PageEditorPanelGroup>

			<PageEditorPanelGroup>
				<Interactive onClick={onOpenVersions}>
					<BlockIcon icon="history" />
					<span className="page-settings-panel-versions">
						<span className="body">Versies</span>
						<span className="body is-small">{liveSince ?? 'Nog nooit live'}</span>
					</span>
					<Icon name="chevron-right" />
				</Interactive>
			</PageEditorPanelGroup>
		</PageEditorPanel>
	);
};

export default PageSettingsPanel;
