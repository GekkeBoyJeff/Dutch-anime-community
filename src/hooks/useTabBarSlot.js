// What: hands the header of the open page the element at the top of the tab bar's card (DashboardMenu) where its buttons
// go below the desktop width. DashboardShell keeps that element, which the tab bar gives it once it is on screen. What
// the header puts in it is the card's top row; with the attribute data-floating on its root it floats at the right
// above the tabs instead, without the card, as a button of its own width does.
// Why: the header draws its own buttons, so their clicks, spinners and the ⋯ menu stay part of the page, while the
// screen shows them in the tab bar: above the page, where a thumb reaches them, and held still while the page changes.
// Use: const tabBarSlot = useTabBarSlot(); {tabBarSlot && createPortal(<BottomActions actions={actions} />, tabBarSlot)}

import { createContext, useContext } from 'react';

// The element in the tab bar for the page's buttons; none before the tab bar is on screen (the frame's first render)
// and outside the dashboard's frame, such as a story of the header alone.
export const TabBarSlotContext = createContext<HTMLElement | null>(null);

export const useTabBarSlot = () => useContext(TabBarSlotContext);
