CREATE TABLE `design_related` (
	`design_id` text NOT NULL,
	`related_design_id` text NOT NULL,
	`position` integer DEFAULT 0 NOT NULL,
	FOREIGN KEY (`design_id`) REFERENCES `designs`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`related_design_id`) REFERENCES `designs`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `discount_codes` (
	`id` text PRIMARY KEY NOT NULL,
	`code` text NOT NULL,
	`description` text DEFAULT '' NOT NULL,
	`kind` text NOT NULL,
	`value` real NOT NULL,
	`min_subtotal_usd` real,
	`max_uses` integer,
	`used_count` integer DEFAULT 0 NOT NULL,
	`starts_at` integer,
	`ends_at` integer,
	`active` integer DEFAULT true NOT NULL,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `notification_templates` (
	`key` text PRIMARY KEY NOT NULL,
	`title` text NOT NULL,
	`body` text NOT NULL,
	`updated_at` integer NOT NULL,
	`updated_by` text
);
--> statement-breakpoint
CREATE TABLE `return_requests` (
	`id` text PRIMARY KEY NOT NULL,
	`order_id` text NOT NULL,
	`order_item_id` text NOT NULL,
	`kind` text DEFAULT 'RETURN' NOT NULL,
	`reason` text NOT NULL,
	`status` text DEFAULT 'REQUESTED' NOT NULL,
	`resolution_note` text,
	`created_by` text NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`order_id`) REFERENCES `orders`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`order_item_id`) REFERENCES `order_items`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `shipping_methods` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`description` text DEFAULT '' NOT NULL,
	`price_usd` real NOT NULL,
	`free_over_usd` real,
	`countries` text,
	`active` integer DEFAULT true NOT NULL,
	`position` integer DEFAULT 0 NOT NULL,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `site_settings` (
	`key` text PRIMARY KEY NOT NULL,
	`value` text NOT NULL,
	`updated_at` integer NOT NULL,
	`updated_by` text
);
--> statement-breakpoint
ALTER TABLE `bracelets` ADD `compare_at_price_usd` real;--> statement-breakpoint
ALTER TABLE `bracelets` ADD `cost_usd` real;--> statement-breakpoint
ALTER TABLE `bracelets` ADD `size` text;--> statement-breakpoint
ALTER TABLE `bracelets` ADD `material` text;--> statement-breakpoint
ALTER TABLE `bracelets` ADD `dimensions` text;--> statement-breakpoint
ALTER TABLE `bracelets` ADD `weight_grams` integer;--> statement-breakpoint
ALTER TABLE `designs` ADD `status` text DEFAULT 'PUBLISHED' NOT NULL;--> statement-breakpoint
ALTER TABLE `designs` ADD `publish_at` integer;--> statement-breakpoint
ALTER TABLE `designs` ADD `seo_title` text;--> statement-breakpoint
ALTER TABLE `designs` ADD `meta_description` text;--> statement-breakpoint
ALTER TABLE `designs` ADD `tags` text;--> statement-breakpoint
ALTER TABLE `designs` ADD `display_order` integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `orders` ADD `subtotal_amount` real;--> statement-breakpoint
ALTER TABLE `orders` ADD `shipping_amount` real DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `orders` ADD `tax_amount` real DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `orders` ADD `discount_amount` real DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `orders` ADD `discount_code` text;--> statement-breakpoint
ALTER TABLE `orders` ADD `shipping_method_name` text;--> statement-breakpoint
CREATE UNIQUE INDEX `design_related_pk` ON `design_related` (`design_id`,`related_design_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `discount_codes_code_idx` ON `discount_codes` (`code`);--> statement-breakpoint
CREATE INDEX `return_requests_order_idx` ON `return_requests` (`order_id`);--> statement-breakpoint
CREATE INDEX `return_requests_status_idx` ON `return_requests` (`status`);