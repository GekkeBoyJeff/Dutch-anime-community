// What: whether a stored receipt is a picture, not a PDF.
// Why: a picture is shown on screen and in the printed claims; a PDF is opened on its own.
// Use: isPicture(claim.receipt_path)

export const isPicture = (path: string): boolean => !path.toLowerCase().endsWith('.pdf');
