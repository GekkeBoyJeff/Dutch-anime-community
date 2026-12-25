// What: the tel: link of a phone number as it was typed ("030 123 45 67" gives "tel:0301234567").
// Why: a number is written with spaces and dashes so people can read it, but a phone dials only digits and a leading
// "+"; every "Bellen" button builds its link the same way.
// Use: <Button url={buildPhoneUrl(contact.phone)} value="Bellen" />

export const buildPhoneUrl = (phone: string): string => `tel:${phone.replace(/[^\d+]/g, '')}`;
