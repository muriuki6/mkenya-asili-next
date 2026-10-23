CREATE TABLE `categories` (
	`id` text PRIMARY KEY NOT NULL,
	`slug` text NOT NULL,
	`name` text NOT NULL,
	`description` text DEFAULT '' NOT NULL,
	`status` text DEFAULT 'DRAFT' NOT NULL,
	`position` integer DEFAULT 0 NOT NULL,
	`cover_image_id` text,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`cover_image_id`) REFERENCES `design_images`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE TABLE `collections` (
	`id` text PRIMARY KEY NOT NULL,
	`slug` text NOT NULL,
	`title` text NOT NULL,
	`description` text DEFAULT '' NOT NULL,
	`status` text DEFAULT 'DRAFT' NOT NULL,
	`featured` integer DEFAULT false NOT NULL,
	`position` integer DEFAULT 0 NOT NULL,
	`cover_image_id` text,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`cover_image_id`) REFERENCES `design_images`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE UNIQUE INDEX `categories_slug_unique` ON `categories` (`slug`);--> statement-breakpoint
CREATE UNIQUE INDEX `categories_name_unique` ON `categories` (`name`);--> statement-breakpoint
CREATE UNIQUE INDEX `collections_slug_unique` ON `collections` (`slug`);--> statement-breakpoint
CREATE UNIQUE INDEX `collections_title_unique` ON `collections` (`title`);
--> statement-breakpoint
INSERT INTO `collections` (`id`, `slug`, `title`, `description`, `status`, `featured`, `position`, `created_at`)
SELECT lower(hex(randomblob(16))), lower(replace(replace(`collection`, ' ', '-'), '''', '')), `collection`, '', 'PUBLISHED', 0, 0, CAST(strftime('%s', 'now') AS INTEGER)
FROM (SELECT DISTINCT `collection` FROM `bracelets` WHERE `collection` <> '');
--> statement-breakpoint
INSERT INTO `categories` (`id`, `slug`, `name`, `description`, `status`, `position`, `created_at`)
SELECT lower(hex(randomblob(16))), lower(replace(replace(`category`, ' ', '-'), '''', '')), `category`, '', 'PUBLISHED', 0, CAST(strftime('%s', 'now') AS INTEGER)
FROM (SELECT DISTINCT `category` FROM `designs` WHERE `category` <> '');
