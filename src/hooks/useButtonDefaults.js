// What: hands every Button inside a frame the size and the icon side it takes when it names none of its own: the
// dashboard's layout gives its frame small buttons with the icon before the words, and the open page the icon side of
// its module; outside a frame that sets them (the site, a tool that fills the screen) a button keeps default and end.
// Why: the dashboard's buttons differ from the site's in one place, instead of a size and a side on every button.
// Use: const defaults = useButtonDefaults(); <ButtonDefaultsContext.Provider value={DASHBOARD_BUTTONS}>…</…>

import { createContext, useContext } from 'react';

// The size and the icon side a frame gives every button inside it that names none of its own. Without a frame that
// sets them, a button keeps its own defaults.
// size: The size of a button with words.
//   A size of Button.
// iconPosition: Where the icon goes: before the words (start) or after them (end).
//   An iconPosition of Button.
export const ButtonDefaultsContext = createContext({});

export const useButtonDefaults = () => useContext(ButtonDefaultsContext);
