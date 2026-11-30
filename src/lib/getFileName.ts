// What: the file name at the end of a stored path or address, without its folders ("uploads/bon-trein.jpg" → "bon-trein.jpg").
// Why: a field with a photo, a receipt or a logo shows which file it holds, and the money and content screens must show it
// the same way.
// Use: const name = getFileName(cost.receipt_path);
export const getFileName = (path: string): string => path.split('/').at(-1) ?? path;
