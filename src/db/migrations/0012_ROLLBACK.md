# 0012 rollback

Migration 0012 adds one nullable column to the table created in 0011:

```sql
ALTER TABLE story_content ADD artisan_photo_url text;
```

Nothing existing is changed or removed, and no row needs a value: a blank means the page falls back to a drawn portrait.

To undo it (SQLite 3.35+ and Turso support this; it deletes only the saved portrait links):

```sql
ALTER TABLE story_content DROP COLUMN artisan_photo_url;
```

Then remove the `0012_*` entry from `src/db/migrations/meta/_journal.json` if you also want drizzle to forget it. Roll the code back first, because the story pages select this column.
