# Migration 0010 — rollback and recovery

0010 is additive: new tables (site_settings, shipping_methods, discount_codes, notification_templates, return_requests, design_related)
and new columns on designs, bracelets and orders (all nullable or defaulted). No existing row is changed.

Before applying to production: Turso `turso db shell <db> .dump > backup.sql` (or Admin > Database > Backups for a local file).

To roll back (only if nothing has used the new features; otherwise you lose that data):
    DROP TABLE design_related; DROP TABLE return_requests; DROP TABLE notification_templates;
    DROP TABLE discount_codes; DROP TABLE shipping_methods; DROP TABLE site_settings;
    ALTER TABLE bracelets DROP COLUMN compare_at_price_usd; ... cost_usd, size, material, dimensions, weight_grams;
    ALTER TABLE designs DROP COLUMN status; ... publish_at, seo_title, meta_description, tags, display_order;
    ALTER TABLE orders DROP COLUMN subtotal_amount; ... shipping_amount, tax_amount, discount_amount, discount_code, shipping_method_name;
    DELETE FROM __drizzle_migrations WHERE created_at = (SELECT max(created_at) FROM __drizzle_migrations);
To recover: restore the backup taken above.
