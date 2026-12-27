CREATE TABLE `page_videos` (
	`storage_key` text PRIMARY KEY NOT NULL,
	`page_id` integer NOT NULL,
	`bytes` integer NOT NULL,
	`width` integer NOT NULL,
	`height` integer NOT NULL,
	`is_ready` integer DEFAULT false NOT NULL,
	`created_at` text NOT NULL,
	FOREIGN KEY (`page_id`) REFERENCES `pages`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `page_videos_page_idx` ON `page_videos` (`page_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `page_videos_one_ready` ON `page_videos` (`page_id`) WHERE is_ready = 1;--> statement-breakpoint
INSERT INTO `prices` (`code`, `amount_idr`, `usd_mid`, `usd_high`) VALUES ('video', 10000, 100, 200);
