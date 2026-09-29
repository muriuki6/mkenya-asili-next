CREATE TABLE `artisan_profiles` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text,
	`community_id` text NOT NULL,
	`name` text NOT NULL,
	`origin` text NOT NULL,
	`bio` text NOT NULL,
	`craft_history` text NOT NULL,
	`specialization` text NOT NULL,
	`years_active` integer NOT NULL,
	`pieces_made` integer NOT NULL,
	`countries_reached` integer NOT NULL,
	`quote` text NOT NULL,
	`swatch_seed` integer DEFAULT 7 NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`community_id`) REFERENCES `communities`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `bracelets` (
	`id` text PRIMARY KEY NOT NULL,
	`code` text NOT NULL,
	`design_id` text NOT NULL,
	`artisan_id` text NOT NULL,
	`community_id` text NOT NULL,
	`collection` text DEFAULT 'Heritage Collection' NOT NULL,
	`edition_number` integer NOT NULL,
	`edition_size` integer DEFAULT 100 NOT NULL,
	`price_usd` real NOT NULL,
	`price_kes` real NOT NULL,
	`status` text DEFAULT 'IN_STOCK' NOT NULL,
	`owner_id` text,
	`created_at` integer NOT NULL,
	`activated_at` integer,
	FOREIGN KEY (`design_id`) REFERENCES `designs`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`artisan_id`) REFERENCES `artisan_profiles`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`community_id`) REFERENCES `communities`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`owner_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `circle_memberships` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`created_at` integer NOT NULL,
	`points` integer DEFAULT 0 NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `communities` (
	`id` text PRIMARY KEY NOT NULL,
	`slug` text NOT NULL,
	`name` text NOT NULL,
	`county` text NOT NULL,
	`status` text DEFAULT 'FUTURE' NOT NULL,
	`summary` text NOT NULL,
	`description` text NOT NULL,
	`lat` real NOT NULL,
	`lon` real NOT NULL,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `designs` (
	`id` text PRIMARY KEY NOT NULL,
	`slug` text NOT NULL,
	`name` text NOT NULL,
	`community_id` text NOT NULL,
	`artisan_id` text NOT NULL,
	`story` text NOT NULL,
	`design_inspiration` text NOT NULL,
	`daily_life_context` text NOT NULL,
	`symbolic_patterns` text NOT NULL,
	`living_tradition` text NOT NULL,
	`colors` text NOT NULL,
	`category` text DEFAULT 'Bracelets' NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`community_id`) REFERENCES `communities`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`artisan_id`) REFERENCES `artisan_profiles`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `impact_initiatives` (
	`id` text PRIMARY KEY NOT NULL,
	`community_id` text NOT NULL,
	`title` text NOT NULL,
	`description` text NOT NULL,
	`partner` text NOT NULL,
	`status` text DEFAULT 'PLANNING' NOT NULL,
	`target_date` integer NOT NULL,
	`amount_usd` real DEFAULT 0 NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`community_id`) REFERENCES `communities`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `journey_events` (
	`id` text PRIMARY KEY NOT NULL,
	`bracelet_id` text NOT NULL,
	`label` text NOT NULL,
	`city` text NOT NULL,
	`country` text NOT NULL,
	`lat` real NOT NULL,
	`lon` real NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`bracelet_id`) REFERENCES `bracelets`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `ledger_entries` (
	`id` text PRIMARY KEY NOT NULL,
	`order_item_id` text NOT NULL,
	`bucket` text NOT NULL,
	`amount_usd` real NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`order_item_id`) REFERENCES `order_items`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `notifications` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`type` text DEFAULT 'SYSTEM' NOT NULL,
	`title` text NOT NULL,
	`body` text NOT NULL,
	`is_read` integer DEFAULT false NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `order_items` (
	`id` text PRIMARY KEY NOT NULL,
	`order_id` text NOT NULL,
	`bracelet_id` text NOT NULL,
	`unit_price` real NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`order_id`) REFERENCES `orders`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`bracelet_id`) REFERENCES `bracelets`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `orders` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`status` text DEFAULT 'PAID' NOT NULL,
	`currency` text DEFAULT 'USD' NOT NULL,
	`total_amount` real NOT NULL,
	`shipping_name` text NOT NULL,
	`shipping_line1` text NOT NULL,
	`shipping_city` text NOT NULL,
	`shipping_country` text NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `password_resets` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`token` text NOT NULL,
	`expires_at` integer NOT NULL,
	`used_at` integer,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `reward_events` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`label` text NOT NULL,
	`points` integer NOT NULL,
	`status` text DEFAULT 'EARNED' NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `sessions` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`token_hash` text NOT NULL,
	`expires_at` integer NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `story_unlocks` (
	`id` text PRIMARY KEY NOT NULL,
	`bracelet_id` text NOT NULL,
	`story_key` text NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`bracelet_id`) REFERENCES `bracelets`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `users` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`email` text NOT NULL,
	`password_hash` text NOT NULL,
	`role` text DEFAULT 'CUSTOMER' NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `artisan_community_idx` ON `artisan_profiles` (`community_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `artisan_user_idx` ON `artisan_profiles` (`user_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `bracelets_code_idx` ON `bracelets` (`code`);--> statement-breakpoint
CREATE INDEX `bracelets_status_idx` ON `bracelets` (`status`);--> statement-breakpoint
CREATE INDEX `bracelets_design_idx` ON `bracelets` (`design_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `circle_user_idx` ON `circle_memberships` (`user_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `communities_slug_idx` ON `communities` (`slug`);--> statement-breakpoint
CREATE UNIQUE INDEX `designs_slug_idx` ON `designs` (`slug`);--> statement-breakpoint
CREATE INDEX `designs_community_idx` ON `designs` (`community_id`);--> statement-breakpoint
CREATE INDEX `designs_artisan_idx` ON `designs` (`artisan_id`);--> statement-breakpoint
CREATE INDEX `impact_community_idx` ON `impact_initiatives` (`community_id`);--> statement-breakpoint
CREATE INDEX `journey_bracelet_idx` ON `journey_events` (`bracelet_id`);--> statement-breakpoint
CREATE INDEX `ledger_bucket_idx` ON `ledger_entries` (`bucket`);--> statement-breakpoint
CREATE INDEX `notif_user_idx` ON `notifications` (`user_id`,`is_read`);--> statement-breakpoint
CREATE INDEX `order_items_order_idx` ON `order_items` (`order_id`);--> statement-breakpoint
CREATE INDEX `orders_user_idx` ON `orders` (`user_id`);--> statement-breakpoint
CREATE INDEX `orders_status_idx` ON `orders` (`status`);--> statement-breakpoint
CREATE UNIQUE INDEX `password_resets_token_idx` ON `password_resets` (`token`);--> statement-breakpoint
CREATE INDEX `reward_user_idx` ON `reward_events` (`user_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `sessions_token_idx` ON `sessions` (`token_hash`);--> statement-breakpoint
CREATE INDEX `sessions_user_idx` ON `sessions` (`user_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `story_unlocks_unique_idx` ON `story_unlocks` (`bracelet_id`,`story_key`);--> statement-breakpoint
CREATE UNIQUE INDEX `users_email_idx` ON `users` (`email`);