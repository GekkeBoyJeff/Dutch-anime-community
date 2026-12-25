/**
 * StatusBarFill is a strip in the page colour behind the phone's status bar. An iPhone that runs the site or the
 * dashboard as an installed app (iOS 26 and up) then paints its status bar in that colour instead of blurring the top;
 * it looks for a fixed, opaque element across the full width there, so the strip stays a real element, without
 * pointer-events: none. Without a status bar (a browser, a preview) it has no height.
 */
const StatusBarFill = () => <div className="status-bar-fill" />;

export default StatusBarFill;
