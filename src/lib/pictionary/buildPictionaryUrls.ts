// What: the addresses of Anime Pictionary: the game, its "Publieksscherm" for the audience, and its library.
// Why: the menu (which pages fill the screen), the card on "Apps", the bar of the game and the library, and the button
// that opens the "Publieksscherm" go to the same places, so each address is written once.
// Use: <Button url={PICTIONARY_URL} />, window.open(PICTIONARY_SCREEN_URL, …)

// The game, which fills the screen.
export const PICTIONARY_URL = '/dashboard/apps/pictionary/';

// The "Publieksscherm": the second window, which the host drags to the beamer.
export const PICTIONARY_SCREEN_URL = '/dashboard/apps/pictionary/scherm/';

// The library: every anime with how far its hints are, to write them.
export const PICTIONARY_LIBRARY_URL = '/dashboard/apps/pictionary/bibliotheek/';
