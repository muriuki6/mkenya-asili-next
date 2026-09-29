CREATE TABLE `inventory_movements` (
	`id` text PRIMARY KEY NOT NULL,
	`design_id` text NOT NULL,
	`change` integer NOT NULL,
	`previous_qty` integer NOT NULL,
	`new_qty` integer NOT NULL,
	`source` text DEFAULT 'ADJUSTMENT' NOT NULL,
	`reason` text NOT NULL,
	`admin_id` text,
	`admin_name` text NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`design_id`) REFERENCES `designs`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
ALTER TABLE `designs` ADD `low_stock_threshold` integer DEFAULT 2 NOT NULL;--> statement-breakpoint
CREATE INDEX `inventory_design_idx` ON `inventory_movements` (`design_id`);--> statement-breakpoint
CREATE INDEX `inventory_created_idx` ON `inventory_movements` (`created_at`);