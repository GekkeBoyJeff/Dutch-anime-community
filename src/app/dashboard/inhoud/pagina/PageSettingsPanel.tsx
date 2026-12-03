'use client';

// 'use client' makes this component also run in the browser: it keeps in state whether the media library is open.

import { useState } from 'react';

import { getFileName } from '@/lib/getFileName';
import { getMediaUrl, SITE_HOST } from '@/lib/loadContent';
import type { PageSettings } from '@/lib/pageVersion';
import Button from '@/materials/basics/Button/Button';
import Icon from '@/materials/basics/Icon/Icon';
import Media from '@/materials/basics/Media/Media';
import Field from '@/materials/forms/Field/Field';
import Select from '@/materials/forms/Select/Select';
import Switch from '@/materials/forms/Switch/Switch';
import TextInput from '@/materials/forms/TextInput/TextInput';
import type { NavLink } from '@/materials/structures/Navigation/Navigation';

import { findPathProblem } from '../findPathProblem';
import MediaPicker from '../MediaPicker';

import { PAGE_DESCRIPTION_MAX, PAGE_TITLE_MAX } from './pageBlocks';
import TypedField from './TypedField';

// The page itself, behind the gear in the editor's bar: its title, its address, which item of the menu bar is current on
// it, the text and picture for Google and a shared link, and whether it is on the site.

type PageSettingsPanelProps = {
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
const NO_ACTIVE_ITEM = 'geen';

// Like the blocks, a change here goes live when the web developer approves it. Home keeps its address and stays on the
// site.
const PageSettingsPanel = ({
	settings,
	canEdit,
	takenPaths,
	navItems,
	liveSince,
	onChange,
	onOpenVersions,
}: PageSettingsPanelProps) => {
	const [isPicking, setIsPicking] = useState(false);
	const isHome = settings.path === '/';
	const pathProblem = findPathProblem(settings.path, takenPaths);

	const changeSetting = <Key extends keyof PageSettings>(key: Key, value: PageSettings[Key]) => {
		onChange({
			...settings,
			[key]: value,
		}, key);
	};

	return (
		<section
			className="page-settings"
			aria-label="Pagina"
			// The white colour set, so the fields get a line around them on the white panel (on the page background they
			// only get a faint shadow).
			data-colorset="white"
		>
			<header className="editor-panel-head">
				<span className="block-icon is-light-grey">
					<Icon name="settings" />
				</span>
				<span className="editor-panel-title">
					<span className="body editor-panel-name">Pagina</span>
					<span className="body is-small">Titel, adres, menu en hoe hij gedeeld wordt</span>
				</span>
			</header>

			<div className="editor-panel-body">
				<section className="editor-panel-group">
					<h3 className="editor-panel-group-title">Pagina</h3>
					<TypedField
						label="Titel"
						max={PAGE_TITLE_MAX}
						value={settings.title}
						disabled={!canEdit}
						onChange={(title) => changeSetting('title', title)}
					/>
					<Field
						label="Adres"
						description={isHome ? 'Home blijft op dit adres.' : 'Verander je het, dan stuurt het oude adres door.'}
						error={pathProblem}
						isInvalid={pathProblem !== undefined}
					>
						<TextInput
							size="compact"
							prefix={`${SITE_HOST}/`}
							className="page-settings-address"
							value={settings.path.slice(1)}
							disabled={!canEdit || isHome}
							onChange={(event) => changeSetting('path', `/${event.target.value.trim().toLowerCase()}`)}
						/>
					</Field>
					<Field
						label="Actief in het menu"
						description="Dit item licht op in de menubalk. Op het adres van een item of een adres eronder licht het ook vanzelf op."
					>
						<Select
							size="compact"
							options={[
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
				</section>

				<section className="editor-panel-group">
					<h3 className="editor-panel-group-title">Google en delen</h3>
					<TypedField
						label="Beschrijving"
						max={PAGE_DESCRIPTION_MAX}
						hint="Wat Google en een gedeelde link laten zien."
						isMultiline
						value={settings.description}
						disabled={!canEdit}
						onChange={(description) => changeSetting('description', description)}
					/>
					<div className="page-settings-share">
						<span className="page-settings-share-image">
							{settings.shareImagePath && (
								<Media
									src={getMediaUrl(settings.shareImagePath)}
									ratio="16by10"
									className="page-settings-share-media"
								/>
							)}
							{!settings.shareImagePath && <Icon name="image" />}
						</span>
						<span className="page-settings-share-text">
							<span className="body">{settings.shareImagePath ? getFileName(settings.shareImagePath) : 'Nog geen deelbeeld'}</span>
							<span className="body is-small">Als iemand de pagina deelt · 1200 × 630</span>
							{canEdit && (
								<span className="page-settings-share-actions">
									<Button
										variant="outline"
										size="compact"
										value={settings.shareImagePath ? 'Vervangen' : 'Kiezen'}
										icon="upload"
										iconPosition="end"
										onClick={() => setIsPicking(true)}
									/>
									{settings.shareImagePath && (
										<button
											type="button"
											className="page-settings-remove"
											onClick={() => changeSetting('shareImagePath', '')}
										>
											Weghalen
										</button>
									)}
								</span>
							)}
						</span>
					</div>
					<MediaPicker
						open={isPicking}
						onOpenChange={setIsPicking}
						onPick={(media) => changeSetting('shareImagePath', media.path)}
					/>
				</section>

				<section className="editor-panel-group">
					<h3 className="editor-panel-group-title">Zichtbaar</h3>
					<Switch
						size="compact"
						label="Op de site"
						description={isHome ? 'Home staat altijd op de site.' : 'Uit: de pagina is weg en het adres geeft een nette melding.'}
						checked={settings.isVisible}
						disabled={!canEdit || isHome}
						onCheckedChange={(checked) => changeSetting('isVisible', checked)}
					/>
				</section>

				<section className="editor-panel-group">
					<button
						type="button"
						className="page-settings-versions"
						onClick={onOpenVersions}
					>
						<span className="block-icon is-light-grey">
							<Icon name="history" />
						</span>
						<span className="editor-panel-title">
							<span className="body">Versies</span>
							<span className="body is-small">{liveSince ?? 'Nog nooit live'}</span>
						</span>
						<Icon name="chevron-right" />
					</button>
				</section>
			</div>
		</section>
	);
};

export default PageSettingsPanel;
