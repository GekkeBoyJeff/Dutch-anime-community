// What: makes Home in the local database before the first route test, when it is not there yet.
// Why: every page of the site follows the menu bar and footer of Home, also the one a member signs in on, so without it
// nothing opens. A fresh database has no pages.
// Use: playwright.config.js runs it once, as its globalSetup.

import { queryDatabase } from './localSupabase';

const FRAME = JSON.stringify({
	brand: {
		title: 'DAC',
		src: '/media/dac-logo.svg',
	},
});

const makeHome = () => {
	queryDatabase(`
		with home as (
			insert into public.pages (path, title) select '/', 'Home'
			where not exists (select 1 from public.pages where path = '/')
			returning id
		)
		insert into public.page_versions (page_id, blocks, status, navigation, footer)
		select id, '[{"id": "a", "block": "PageHeader", "props": {"heading": {"title": "Home"}}}]', 'live', '${FRAME}', '${FRAME}' from home
	`);
	queryDatabase(`
		update public.pages as page set live_version_id = version.id
		from public.page_versions as version
		where version.page_id = page.id and version.status = 'live' and page.path = '/' and page.live_version_id is null
	`);
};

export default makeHome;
