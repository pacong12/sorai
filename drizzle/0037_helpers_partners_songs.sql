CREATE TABLE `page_invites` (
	`id` integer PRIMARY KEY NOT NULL,
	`page_id` integer NOT NULL,
	`email` text NOT NULL,
	`token` text NOT NULL,
	`invited_by` text NOT NULL,
	`expires_at` text NOT NULL,
	`created_at` text NOT NULL,
	FOREIGN KEY (`page_id`) REFERENCES `pages`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`invited_by`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `page_invites_token_unique` ON `page_invites` (`token`);--> statement-breakpoint
CREATE UNIQUE INDEX `page_invites_page_email` ON `page_invites` (`page_id`,`email`);--> statement-breakpoint
ALTER TABLE `discounts` ADD `partner` text;--> statement-breakpoint
ALTER TABLE `discounts` ADD `commission_percent` integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `expenses` ADD `partner_discount_id` integer REFERENCES discounts(id) ON DELETE set null;--> statement-breakpoint
ALTER TABLE `music_tracks` ADD `page_id` integer REFERENCES pages(id) ON DELETE cascade;--> statement-breakpoint
CREATE INDEX `music_tracks_page_idx` ON `music_tracks` (`page_id`);--> statement-breakpoint
ALTER TABLE `orders` ADD `partner_discount_id` integer REFERENCES discounts(id) ON DELETE set null;--> statement-breakpoint
ALTER TABLE `orders` ADD `commission` integer DEFAULT 0 NOT NULL;