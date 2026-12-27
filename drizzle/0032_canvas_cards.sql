CREATE TABLE `design_assets` (
	`id` integer PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`storage_key` text NOT NULL,
	`mime` text NOT NULL,
	`bytes` integer NOT NULL,
	`width` integer NOT NULL,
	`height` integer NOT NULL,
	`created_at` text NOT NULL,
	`last_used_at` text NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `design_assets_storage_key_unique` ON `design_assets` (`storage_key`);--> statement-breakpoint
CREATE INDEX `design_assets_user_idx` ON `design_assets` (`user_id`);--> statement-breakpoint
CREATE TABLE `page_design_assets` (
	`page_id` integer NOT NULL,
	`asset_id` integer NOT NULL,
	`added_at` text NOT NULL,
	PRIMARY KEY(`page_id`, `asset_id`),
	FOREIGN KEY (`page_id`) REFERENCES `pages`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`asset_id`) REFERENCES `design_assets`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `page_design_assets_asset_idx` ON `page_design_assets` (`asset_id`);--> statement-breakpoint
CREATE TABLE `page_designs` (
	`page_id` integer PRIMARY KEY NOT NULL,
	`design` text NOT NULL,
	`lock_version` integer DEFAULT 1 NOT NULL,
	`picture_key` text,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`page_id`) REFERENCES `pages`(`id`) ON UPDATE no action ON DELETE cascade
);
