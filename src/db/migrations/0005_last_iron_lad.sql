CREATE TABLE `artisan_applications` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text,
	`name` text NOT NULL,
	`email` text NOT NULL,
	`phone` text,
	`location` text NOT NULL,
	`craft_specialty` text NOT NULL,
	`biography` text NOT NULL,
	`product_description` text NOT NULL,
	`community_affiliation` text,
	`profile_photo` text,
	`work_examples` text,
	`supporting_photos` text,
	`website` text,
	`social_links` text,
	`status` text DEFAULT 'DRAFT' NOT NULL,
	`review_notes` text,
	`reviewer_id` text,
	`reviewer_name` text,
	`submitted_at` integer,
	`reviewed_at` integer,
	`changes_requested_at` integer,
	`changes_requested_by` text,
	`changes_requested_by_name` text,
	`changes_requested_reason` text,
	`rejection_reason` text,
	`withdrawn_at` integer,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`reviewer_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE TABLE `gift_card_transactions` (
	`id` text PRIMARY KEY NOT NULL,
	`gift_card_id` text NOT NULL,
	`order_id` text,
	`amount_usd` real NOT NULL,
	`type` text NOT NULL,
	`note` text,
	`created_by` text,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`gift_card_id`) REFERENCES `gift_cards`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`order_id`) REFERENCES `orders`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`created_by`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE TABLE `gift_cards` (
	`id` text PRIMARY KEY NOT NULL,
	`code` text NOT NULL,
	`amount_usd` real NOT NULL,
	`balance_usd` real NOT NULL,
	`purchaser_id` text,
	`recipient_email` text,
	`recipient_name` text,
	`message` text,
	`is_active` integer DEFAULT true NOT NULL,
	`is_redeemed` integer DEFAULT false NOT NULL,
	`expires_at` integer,
	`redeemed_at` integer,
	`redeemed_by` text,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`purchaser_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`redeemed_by`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE TABLE `order_tracking` (
	`id` text PRIMARY KEY NOT NULL,
	`order_id` text NOT NULL,
	`status` text NOT NULL,
	`notes` text,
	`tracking_number` text,
	`carrier` text,
	`location` text,
	`estimated_delivery` integer,
	`created_by` text,
	`created_by_name` text,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`order_id`) REFERENCES `orders`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`created_by`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE TABLE `product_availability_alerts` (
	`id` text PRIMARY KEY NOT NULL,
	`design_id` text NOT NULL,
	`user_id` text,
	`email` text,
	`is_active` integer DEFAULT true NOT NULL,
	`notified_at` integer,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`design_id`) REFERENCES `designs`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `product_bundle_items` (
	`id` text PRIMARY KEY NOT NULL,
	`bundle_id` text NOT NULL,
	`design_id` text NOT NULL,
	`quantity` integer DEFAULT 1 NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`bundle_id`) REFERENCES `product_bundles`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`design_id`) REFERENCES `designs`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `product_bundles` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`slug` text NOT NULL,
	`description` text NOT NULL,
	`cover_image` text,
	`bundle_price_usd` real,
	`is_published` integer DEFAULT false NOT NULL,
	`created_by` text,
	`updated_by` text,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`created_by`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`updated_by`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE TABLE `product_reviews` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`design_id` text NOT NULL,
	`order_id` text,
	`rating` integer NOT NULL,
	`title` text,
	`review` text NOT NULL,
	`is_verified_purchase` integer DEFAULT false NOT NULL,
	`is_approved` integer DEFAULT true NOT NULL,
	`is_hidden` integer DEFAULT false NOT NULL,
	`moderation_reason` text,
	`moderated_by` text,
	`moderated_at` integer,
	`reported_at` integer,
	`reported_by` text,
	`report_reason` text,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`design_id`) REFERENCES `designs`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`order_id`) REFERENCES `orders`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`moderated_by`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`reported_by`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE TABLE `recently_viewed` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text,
	`session_id` text,
	`design_id` text NOT NULL,
	`viewed_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`design_id`) REFERENCES `designs`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `review_reports` (
	`id` text PRIMARY KEY NOT NULL,
	`review_id` text NOT NULL,
	`reported_by` text,
	`reason` text NOT NULL,
	`details` text,
	`status` text DEFAULT 'OPEN' NOT NULL,
	`moderator_id` text,
	`moderator_name` text,
	`moderator_note` text,
	`resolved_at` integer,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`review_id`) REFERENCES `product_reviews`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`reported_by`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`moderator_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE TABLE `wishlists` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`design_id` text NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`design_id`) REFERENCES `designs`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `artisan_applications_user_idx` ON `artisan_applications` (`user_id`);--> statement-breakpoint
CREATE INDEX `artisan_applications_status_idx` ON `artisan_applications` (`status`);--> statement-breakpoint
CREATE INDEX `artisan_applications_email_idx` ON `artisan_applications` (`email`);--> statement-breakpoint
CREATE INDEX `artisan_applications_created_idx` ON `artisan_applications` (`created_at`);--> statement-breakpoint
CREATE INDEX `gift_card_transactions_card_idx` ON `gift_card_transactions` (`gift_card_id`);--> statement-breakpoint
CREATE INDEX `gift_card_transactions_order_idx` ON `gift_card_transactions` (`order_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `gift_cards_code_idx` ON `gift_cards` (`code`);--> statement-breakpoint
CREATE INDEX `gift_cards_active_idx` ON `gift_cards` (`is_active`);--> statement-breakpoint
CREATE INDEX `gift_cards_purchaser_idx` ON `gift_cards` (`purchaser_id`);--> statement-breakpoint
CREATE INDEX `order_tracking_order_idx` ON `order_tracking` (`order_id`);--> statement-breakpoint
CREATE INDEX `order_tracking_created_idx` ON `order_tracking` (`created_at`);--> statement-breakpoint
CREATE UNIQUE INDEX `alerts_design_user_idx` ON `product_availability_alerts` (`design_id`,`user_id`);--> statement-breakpoint
CREATE INDEX `alerts_design_idx` ON `product_availability_alerts` (`design_id`);--> statement-breakpoint
CREATE INDEX `alerts_active_idx` ON `product_availability_alerts` (`is_active`);--> statement-breakpoint
CREATE UNIQUE INDEX `bundle_items_bundle_design_idx` ON `product_bundle_items` (`bundle_id`,`design_id`);--> statement-breakpoint
CREATE INDEX `bundle_items_bundle_idx` ON `product_bundle_items` (`bundle_id`);--> statement-breakpoint
CREATE INDEX `bundle_items_design_idx` ON `product_bundle_items` (`design_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `product_bundles_slug_idx` ON `product_bundles` (`slug`);--> statement-breakpoint
CREATE INDEX `product_bundles_published_idx` ON `product_bundles` (`is_published`);--> statement-breakpoint
CREATE UNIQUE INDEX `reviews_user_design_idx` ON `product_reviews` (`user_id`,`design_id`);--> statement-breakpoint
CREATE INDEX `reviews_design_idx` ON `product_reviews` (`design_id`);--> statement-breakpoint
CREATE INDEX `reviews_user_idx` ON `product_reviews` (`user_id`);--> statement-breakpoint
CREATE INDEX `reviews_approved_idx` ON `product_reviews` (`is_approved`,`is_hidden`);--> statement-breakpoint
CREATE UNIQUE INDEX `recently_viewed_user_design_idx` ON `recently_viewed` (`user_id`,`design_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `recently_viewed_session_design_idx` ON `recently_viewed` (`session_id`,`design_id`);--> statement-breakpoint
CREATE INDEX `recently_viewed_user_idx` ON `recently_viewed` (`user_id`);--> statement-breakpoint
CREATE INDEX `recently_viewed_session_idx` ON `recently_viewed` (`session_id`);--> statement-breakpoint
CREATE INDEX `recently_viewed_viewed_at_idx` ON `recently_viewed` (`viewed_at`);--> statement-breakpoint
CREATE INDEX `review_reports_review_idx` ON `review_reports` (`review_id`);--> statement-breakpoint
CREATE INDEX `review_reports_status_idx` ON `review_reports` (`status`);--> statement-breakpoint
CREATE INDEX `review_reports_created_idx` ON `review_reports` (`created_at`);--> statement-breakpoint
CREATE UNIQUE INDEX `wishlists_user_design_idx` ON `wishlists` (`user_id`,`design_id`);--> statement-breakpoint
CREATE INDEX `wishlists_user_idx` ON `wishlists` (`user_id`);--> statement-breakpoint
CREATE INDEX `wishlists_design_idx` ON `wishlists` (`design_id`);