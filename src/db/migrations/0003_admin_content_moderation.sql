CREATE TABLE `announcements` (
	`id` text PRIMARY KEY NOT NULL,
	`title` text NOT NULL,
	`body` text NOT NULL,
	`audience` text DEFAULT 'ALL' NOT NULL,
	`sent_by` text,
	`sent_by_name` text NOT NULL,
	`sent_at` integer,
	`recipient_count` integer,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`sent_by`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE TABLE `community_members` (
	`id` text PRIMARY KEY NOT NULL,
	`community_id` text NOT NULL,
	`user_id` text,
	`name` text NOT NULL,
	`email` text NOT NULL,
	`role` text DEFAULT 'MEMBER' NOT NULL,
	`consent_given` integer DEFAULT false NOT NULL,
	`bio` text,
	`joined_at` integer,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`community_id`) REFERENCES `communities`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE TABLE `community_requests` (
	`id` text PRIMARY KEY NOT NULL,
	`community_name` text NOT NULL,
	`county` text NOT NULL,
	`contact_name` text NOT NULL,
	`contact_email` text NOT NULL,
	`summary` text NOT NULL,
	`status` text DEFAULT 'PENDING' NOT NULL,
	`decided_by` text,
	`decided_at` integer,
	`decision_note` text,
	`community_id` text,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`decided_by`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`community_id`) REFERENCES `communities`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE TABLE `content_categories` (
	`id` text PRIMARY KEY NOT NULL,
	`slug` text NOT NULL,
	`name` text NOT NULL,
	`description` text,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `content_entries` (
	`id` text PRIMARY KEY NOT NULL,
	`slug` text NOT NULL,
	`kind` text NOT NULL,
	`status` text DEFAULT 'DRAFT' NOT NULL,
	`title` text NOT NULL,
	`summary` text NOT NULL,
	`body` text NOT NULL,
	`community_id` text,
	`artisan_id` text,
	`author` text NOT NULL,
	`seo_title` text,
	`seo_description` text,
	`seo_canonical` text,
	`published_at` integer,
	`created_by` text,
	`updated_by` text,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`community_id`) REFERENCES `communities`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`artisan_id`) REFERENCES `artisan_profiles`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`created_by`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`updated_by`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE TABLE `content_entry_categories` (
	`entry_id` text NOT NULL,
	`category_id` text NOT NULL,
	FOREIGN KEY (`entry_id`) REFERENCES `content_entries`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`category_id`) REFERENCES `content_categories`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `content_entry_tags` (
	`entry_id` text NOT NULL,
	`tag_id` text NOT NULL,
	FOREIGN KEY (`entry_id`) REFERENCES `content_entries`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`tag_id`) REFERENCES `content_tags`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `content_media` (
	`id` text PRIMARY KEY NOT NULL,
	`entry_id` text NOT NULL,
	`url` text NOT NULL,
	`alt` text NOT NULL,
	`caption` text,
	`role` text DEFAULT 'GALLERY' NOT NULL,
	`position` integer DEFAULT 0 NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`entry_id`) REFERENCES `content_entries`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `content_tags` (
	`id` text PRIMARY KEY NOT NULL,
	`slug` text NOT NULL,
	`name` text NOT NULL,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `featured_slots` (
	`id` text PRIMARY KEY NOT NULL,
	`slot` text NOT NULL,
	`entity_id` text NOT NULL,
	`note` text,
	`position` integer DEFAULT 0 NOT NULL,
	`active` integer DEFAULT true NOT NULL,
	`set_by` text,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`set_by`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE TABLE `moderation_actions` (
	`id` text PRIMARY KEY NOT NULL,
	`report_id` text,
	`action` text NOT NULL,
	`subject_type` text NOT NULL,
	`subject_id` text NOT NULL,
	`moderator_id` text,
	`moderator_name` text NOT NULL,
	`note` text,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`report_id`) REFERENCES `reports`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`moderator_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE TABLE `reports` (
	`id` text PRIMARY KEY NOT NULL,
	`subject_type` text NOT NULL,
	`subject_id` text NOT NULL,
	`reason` text NOT NULL,
	`detail` text,
	`status` text DEFAULT 'OPEN' NOT NULL,
	`reported_by` text,
	`assigned_to` text,
	`resolved_by` text,
	`resolved_at` integer,
	`resolution_note` text,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`reported_by`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`assigned_to`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`resolved_by`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
ALTER TABLE `users` ADD `status` text DEFAULT 'ACTIVE' NOT NULL;--> statement-breakpoint
ALTER TABLE `users` ADD `is_verified` integer DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE `users` ADD `verified_at` integer;--> statement-breakpoint
ALTER TABLE `users` ADD `verified_by` text;--> statement-breakpoint
ALTER TABLE `users` ADD `suspended_at` integer;--> statement-breakpoint
ALTER TABLE `users` ADD `suspended_by` text;--> statement-breakpoint
ALTER TABLE `users` ADD `suspended_reason` text;--> statement-breakpoint
ALTER TABLE `users` ADD `deactivated_at` integer;--> statement-breakpoint
ALTER TABLE `users` ADD `deactivated_by` text;--> statement-breakpoint
ALTER TABLE `users` ADD `disabled_at` integer;--> statement-breakpoint
ALTER TABLE `users` ADD `disabled_by` text;--> statement-breakpoint
CREATE INDEX `announcements_sent_idx` ON `announcements` (`sent_at`);--> statement-breakpoint
CREATE INDEX `community_members_community_idx` ON `community_members` (`community_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `community_members_user_idx` ON `community_members` (`user_id`);--> statement-breakpoint
CREATE INDEX `community_requests_status_idx` ON `community_requests` (`status`);--> statement-breakpoint
CREATE UNIQUE INDEX `content_categories_slug_idx` ON `content_categories` (`slug`);--> statement-breakpoint
CREATE UNIQUE INDEX `content_entries_slug_idx` ON `content_entries` (`slug`);--> statement-breakpoint
CREATE INDEX `content_entries_status_idx` ON `content_entries` (`status`);--> statement-breakpoint
CREATE INDEX `content_entries_kind_idx` ON `content_entries` (`kind`);--> statement-breakpoint
CREATE INDEX `content_entries_published_idx` ON `content_entries` (`published_at`);--> statement-breakpoint
CREATE UNIQUE INDEX `content_entry_categories_pair_idx` ON `content_entry_categories` (`entry_id`,`category_id`);--> statement-breakpoint
CREATE INDEX `content_entry_categories_entry_idx` ON `content_entry_categories` (`entry_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `content_entry_tags_pair_idx` ON `content_entry_tags` (`entry_id`,`tag_id`);--> statement-breakpoint
CREATE INDEX `content_entry_tags_entry_idx` ON `content_entry_tags` (`entry_id`);--> statement-breakpoint
CREATE INDEX `content_media_entry_idx` ON `content_media` (`entry_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `content_tags_slug_idx` ON `content_tags` (`slug`);--> statement-breakpoint
CREATE INDEX `featured_slots_slot_idx` ON `featured_slots` (`slot`);--> statement-breakpoint
CREATE INDEX `moderation_actions_report_idx` ON `moderation_actions` (`report_id`);--> statement-breakpoint
CREATE INDEX `moderation_actions_created_idx` ON `moderation_actions` (`created_at`);--> statement-breakpoint
CREATE INDEX `reports_status_idx` ON `reports` (`status`);--> statement-breakpoint
CREATE INDEX `reports_subject_idx` ON `reports` (`subject_type`,`subject_id`);--> statement-breakpoint
CREATE INDEX `reports_created_idx` ON `reports` (`created_at`);--> statement-breakpoint
CREATE INDEX `users_status_idx` ON `users` (`status`);