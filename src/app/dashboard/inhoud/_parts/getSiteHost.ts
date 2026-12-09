// What: the public site's address without http:// or https://, written before a page's path
// ("dutchanimecommunity.nl/over-dac"): the site of this build (see buildSiteUrl).
// Why: the list of pages, the page editor's settings and the publish dialog of a post all show where a page lives.
// Use: `${getSiteHost()}${page.path}`

import { buildSiteUrl } from '@/lib/buildSiteUrl';

export const getSiteHost = (): string => new URL(buildSiteUrl('/')).host;
