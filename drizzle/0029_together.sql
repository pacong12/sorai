CREATE TABLE `guest_photos` (
	`id` integer PRIMARY KEY NOT NULL,
	`page_id` integer NOT NULL,
	`name` text DEFAULT '' NOT NULL,
	`storage_key` text NOT NULL,
	`mime` text NOT NULL,
	`bytes` integer NOT NULL,
	`is_shown` integer DEFAULT false NOT NULL,
	`ip_hash` text NOT NULL,
	`created_at` text NOT NULL,
	FOREIGN KEY (`page_id`) REFERENCES `pages`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `guest_photos_storage_key_unique` ON `guest_photos` (`storage_key`);--> statement-breakpoint
CREATE INDEX `guest_photos_page_idx` ON `guest_photos` (`page_id`);--> statement-breakpoint
CREATE INDEX `guest_photos_ip_created_idx` ON `guest_photos` (`ip_hash`,`created_at`);--> statement-breakpoint
CREATE TABLE `voices` (
	`id` integer PRIMARY KEY NOT NULL,
	`page_id` integer NOT NULL,
	`wish_id` integer,
	`storage_key` text NOT NULL,
	`mime` text NOT NULL,
	`bytes` integer NOT NULL,
	`created_at` text NOT NULL,
	FOREIGN KEY (`page_id`) REFERENCES `pages`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`wish_id`) REFERENCES `wishes`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `voices_wish_id_unique` ON `voices` (`wish_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `voices_storage_key_unique` ON `voices` (`storage_key`);--> statement-breakpoint
CREATE UNIQUE INDEX `voices_one_of_sender` ON `voices` (`page_id`) WHERE wish_id IS NULL;--> statement-breakpoint
CREATE INDEX `voices_page_idx` ON `voices` (`page_id`);--> statement-breakpoint
ALTER TABLE `pages` ADD `opens_at` text;--> statement-breakpoint
ALTER TABLE `pages` ADD `opens_zone` text;--> statement-breakpoint
ALTER TABLE `pages` ADD `sign_token` text;--> statement-breakpoint
CREATE UNIQUE INDEX `pages_sign_token_unique` ON `pages` (`sign_token`);--> statement-breakpoint
ALTER TABLE `wishes` ADD `kind` text DEFAULT 'wish' NOT NULL;--> statement-breakpoint
INSERT INTO `prices` (`code`, `amount_idr`, `usd_mid`, `usd_high`) SELECT 'album', `amount_idr`, `usd_mid`, `usd_high` FROM `prices` WHERE `code` = 'checkin';
