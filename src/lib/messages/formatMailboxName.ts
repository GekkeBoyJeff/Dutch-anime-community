// What: the short name of a mailbox: its address up to and with the @ ("info@" for info@dutchanimecommunity.nl).
// Why: the list of "Mail", the line under an answer and the answer field all name a mailbox this way, and must read the
// same.
// Use: formatMailboxName(conversation.address)

export const formatMailboxName = (address: string): string => `${address.split('@')[0]}@`;
