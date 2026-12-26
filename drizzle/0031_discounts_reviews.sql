CREATE TABLE `discounts` (
	`id` integer PRIMARY KEY NOT NULL,
	`code` text NOT NULL,
	`percent` integer NOT NULL,
	`first_day` text NOT NULL,
	`last_day` text NOT NULL,
	`max_uses` integer,
	`is_public` integer DEFAULT false NOT NULL,
	`is_active` integer DEFAULT true NOT NULL,
	`created_at` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `discounts_code_unique` ON `discounts` (`code`);--> statement-breakpoint
CREATE TABLE `reviews` (
	`id` integer PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`name` text NOT NULL,
	`text` text NOT NULL,
	`locale` text NOT NULL,
	`occasion` text NOT NULL,
	`is_shown` integer DEFAULT false NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `reviews_user_id_unique` ON `reviews` (`user_id`);--> statement-breakpoint
ALTER TABLE `orders` ADD `discount_id` integer REFERENCES discounts(id) ON DELETE SET NULL;--> statement-breakpoint
ALTER TABLE `pages` ADD `discount_id` integer REFERENCES discounts(id) ON DELETE SET NULL;