// Whether a failed request carries this code, the code the database gives with a refusal: 23505 for a value that must
// be unique and is taken, 23514 for a check, or a code a function of the database raises itself (PT429).
export const hasErrorCode = (error: unknown, code: string): boolean => error instanceof Error && 'code' in error && error.code === code;
