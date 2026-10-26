# 0011 rollback

Migration 0011 only adds one table, `story_content`. Nothing existing is altered.

To undo it (this deletes the story text/video links administrators wrote):

```sql
DROP TABLE story_content;
```

Then remove the `0011_*` entry from `src/db/migrations/meta/_journal.json` if you also want drizzle to forget it. Story pages keep working without the table's rows: they fall back to the design, artisan and community records.
