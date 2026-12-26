CREATE TABLE `contacts` (
	`user_id` text PRIMARY KEY NOT NULL,
	`stop_token` text NOT NULL,
	`news_since` text,
	`whatsapp` text,
	`whatsapp_since` text,
	`birthday` text,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `contacts_stop_token_unique` ON `contacts` (`stop_token`);