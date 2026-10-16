ALTER TABLE `bracelets` DROP COLUMN `price_kes`;--> statement-breakpoint
UPDATE `bracelets` SET `edition_size` = 1 WHERE `code` = 'MB010';
