CREATE TABLE `design_images` (
	`id` text PRIMARY KEY NOT NULL,
	`design_id` text NOT NULL,
	`mime` text DEFAULT 'image/jpeg' NOT NULL,
	`data` text NOT NULL,
	`thumb` text NOT NULL,
	`width` integer NOT NULL,
	`height` integer NOT NULL,
	`alt` text DEFAULT '' NOT NULL,
	`position` integer DEFAULT 0 NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`design_id`) REFERENCES `designs`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `design_images_design_idx` ON `design_images` (`design_id`,`position`);