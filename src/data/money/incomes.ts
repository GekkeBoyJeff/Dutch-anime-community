// The incomes of Geld: an income as the database gives it. Only Geld reads and changes incomes (RLS).

import type { Tables } from '@/types/database.types';

export type IncomeRow = Tables<'incomes'>;
