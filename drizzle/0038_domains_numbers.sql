CREATE TABLE `page_domains` (
	`page_id` integer PRIMARY KEY NOT NULL,
	`hostname` text NOT NULL,
	`remote_id` text,
	`state` text DEFAULT 'waiting' NOT NULL,
	`checked_at` text DEFAULT '' NOT NULL,
	`created_at` text NOT NULL,
	FOREIGN KEY (`page_id`) REFERENCES `pages`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `page_domains_hostname_unique` ON `page_domains` (`hostname`);--> statement-breakpoint
CREATE TABLE `page_numbers` (
	`id` integer PRIMARY KEY NOT NULL,
	`page_id` integer NOT NULL,
	`value` text NOT NULL,
	`label` text NOT NULL,
	`sort_order` integer DEFAULT 0 NOT NULL,
	FOREIGN KEY (`page_id`) REFERENCES `pages`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `page_numbers_page_idx` ON `page_numbers` (`page_id`);--> statement-breakpoint
INSERT INTO `prices` (`code`, `amount_idr`, `usd_mid`, `usd_high`) VALUES ('domain', 50000, 300, 500);
