// What: lets a link ask for the data of the page it leads to before it is clicked: the dashboard's layout provides the
// function, which fetches that page's query ahead (src/modules/dashboard/data/pageQueries.ts); outside the dashboard it
// does nothing.
// Why: most dashboard pages then open with their data, and their loading shape rarely shows.
// Use: const prefetchPage = usePagePrefetch(); prefetchPage('/dashboard/leden/lid/?id=4');

import { createContext, useContext } from 'react';

// The function a link calls with the address it leads to. Without the dashboard's layout around it, a link asks
// nothing.
export const PagePrefetchContext = createContext<(url: string) => void>(() => undefined);

export const usePagePrefetch = () => useContext(PagePrefetchContext);
