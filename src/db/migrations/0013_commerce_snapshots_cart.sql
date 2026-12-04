CREATE TABLE `cart_items` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`bracelet_id` text NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`bracelet_id`) REFERENCES `bracelets`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
ALTER TABLE `order_items` ADD `unit_price_minor` integer;--> statement-breakpoint
ALTER TABLE `order_items` ADD `unit_price_usd` real;--> statement-breakpoint
ALTER TABLE `orders` ADD `order_ref` text;--> statement-breakpoint
ALTER TABLE `orders` ADD `checkout_key` text;--> statement-breakpoint
ALTER TABLE `orders` ADD `total_amount_minor` integer;--> statement-breakpoint
ALTER TABLE `orders` ADD `subtotal_amount_minor` integer;--> statement-breakpoint
ALTER TABLE `orders` ADD `shipping_amount_minor` integer;--> statement-breakpoint
ALTER TABLE `orders` ADD `tax_amount_minor` integer;--> statement-breakpoint
ALTER TABLE `orders` ADD `discount_amount_minor` integer;--> statement-breakpoint
ALTER TABLE `orders` ADD `customer_email` text;--> statement-breakpoint
ALTER TABLE `orders` ADD `customer_name` text;--> statement-breakpoint
ALTER TABLE `orders` ADD `customer_phone` text;--> statement-breakpoint
ALTER TABLE `orders` ADD `shipping_county` text;--> statement-breakpoint
ALTER TABLE `orders` ADD `shipping_instructions` text;--> statement-breakpoint
ALTER TABLE `orders` ADD `paid_at` integer;--> statement-breakpoint
CREATE UNIQUE INDEX `cart_items_user_bracelet_idx` ON `cart_items` (`user_id`,`bracelet_id`);--> statement-breakpoint
CREATE INDEX `cart_items_user_idx` ON `cart_items` (`user_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `orders_order_ref_idx` ON `orders` (`order_ref`);--> statement-breakpoint
CREATE UNIQUE INDEX `orders_checkout_key_idx` ON `orders` (`checkout_key`);