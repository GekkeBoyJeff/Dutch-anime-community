// The names that more than one data file gives a part of a shape's props: each says where that part stands in
// shapes.ts, and the schema of its shape says what it holds.
import type { CategoryProps, FactListProps, IconProps, JsonLdProps, ListItemProps, PhotoPlaceholderProps, QueryContentProps } from '@/types/shapes';

// The colour of the square of a Category.
export type CategoryColor = CategoryProps['color'];

// One fact of a FactList.
export type Fact = NonNullable<FactListProps['items']>[number];

// The name of an icon.
export type IconName = IconProps['name'];

// A row of a list of ListItems, with the key React tells the rows apart by.
export type KeyedListItem = ListItemProps & { key: string };

// One of the drawn pictures of PhotoPlaceholder.
export type PhotoPlaceholderName = NonNullable<PhotoPlaceholderProps['name']>;

// A query as QueryContent takes it, with the type of the data it gives.
export type QueryContentQuery<Data> = QueryContentProps['query'] & { data: Data | undefined };

// One schema.org object for JsonLd, as JSON-LD writes it.
export type StructuredDataNode = JsonLdProps['data'];
