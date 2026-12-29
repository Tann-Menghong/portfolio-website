/** Version of the backup file layout. Raise it when a site that doesn't know the newest parts would lose them. */
export const BACKUP_FORMAT = 2;

/** What a restore puts back, for the messages around it. */
export type Restored = { pages: number; projects: number; posts: number; collections: number };
