CREATE TABLE `gift_accounts` (
	`id` integer PRIMARY KEY NOT NULL,
	`page_id` integer NOT NULL,
	`kind` text NOT NULL,
	`provider` text NOT NULL,
	`account_number` text NOT NULL,
	`holder_name` text NOT NULL,
	`sort_order` integer DEFAULT 0 NOT NULL,
	FOREIGN KEY (`page_id`) REFERENCES `pages`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `page_events` (
	`id` integer PRIMARY KEY NOT NULL,
	`page_id` integer NOT NULL,
	`title` text NOT NULL,
	`starts_at` text NOT NULL,
	`ends_at` text,
	`timezone` text NOT NULL,
	`venue_name` text NOT NULL,
	`address` text NOT NULL,
	`maps_url` text,
	`dress_code` text,
	`sort_order` integer DEFAULT 0 NOT NULL,
	FOREIGN KEY (`page_id`) REFERENCES `pages`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `page_members` (
	`page_id` integer NOT NULL,
	`user_id` text NOT NULL,
	`role` text NOT NULL,
	`created_at` text NOT NULL,
	PRIMARY KEY(`page_id`, `user_id`),
	FOREIGN KEY (`page_id`) REFERENCES `pages`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `page_members_one_owner` ON `page_members` (`page_id`) WHERE role = 'owner';--> statement-breakpoint
CREATE INDEX `page_members_user_idx` ON `page_members` (`user_id`);--> statement-breakpoint
CREATE TABLE `page_people` (
	`id` integer PRIMARY KEY NOT NULL,
	`page_id` integer NOT NULL,
	`role` text NOT NULL,
	`full_name` text NOT NULL,
	`nickname` text,
	`parents_text` text,
	`age` integer,
	`sort_order` integer DEFAULT 0 NOT NULL,
	FOREIGN KEY (`page_id`) REFERENCES `pages`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `page_stories` (
	`id` integer PRIMARY KEY NOT NULL,
	`page_id` integer NOT NULL,
	`title` text NOT NULL,
	`happened_on` text,
	`body` text NOT NULL,
	`sort_order` integer DEFAULT 0 NOT NULL,
	FOREIGN KEY (`page_id`) REFERENCES `pages`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `pages` (
	`id` integer PRIMARY KEY NOT NULL,
	`slug` text NOT NULL,
	`kind` text NOT NULL,
	`occasion` text NOT NULL,
	`template_id` integer NOT NULL,
	`plan_id` integer NOT NULL,
	`status` text DEFAULT 'draft' NOT NULL,
	`title` text DEFAULT '' NOT NULL,
	`sender_name` text DEFAULT '' NOT NULL,
	`message` text DEFAULT '' NOT NULL,
	`opening_text` text DEFAULT '' NOT NULL,
	`closing_text` text DEFAULT '' NOT NULL,
	`allow_wishes` integer DEFAULT true NOT NULL,
	`locale` text DEFAULT 'id' NOT NULL,
	`suspended_reason` text,
	`published_at` text,
	`expires_at` text,
	`archived_at` text,
	`lock_version` integer DEFAULT 0 NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`template_id`) REFERENCES `templates`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`plan_id`) REFERENCES `plans`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `pages_slug_unique` ON `pages` (`slug`);--> statement-breakpoint
CREATE INDEX `pages_status_idx` ON `pages` (`status`);--> statement-breakpoint
CREATE TABLE `plans` (
	`id` integer PRIMARY KEY NOT NULL,
	`code` text NOT NULL,
	`name` text NOT NULL,
	`kind` text NOT NULL,
	`price_idr` integer NOT NULL,
	`max_recipients` integer,
	`max_photos` integer NOT NULL,
	`has_watermark` integer NOT NULL,
	`is_active` integer DEFAULT true NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `plans_code_unique` ON `plans` (`code`);--> statement-breakpoint
CREATE TABLE `recipients` (
	`id` integer PRIMARY KEY NOT NULL,
	`page_id` integer NOT NULL,
	`name` text NOT NULL,
	`phone` text,
	`group_label` text,
	`code` text NOT NULL,
	`pax_quota` integer,
	`created_at` text NOT NULL,
	FOREIGN KEY (`page_id`) REFERENCES `pages`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `recipients_code_unique` ON `recipients` (`code`);--> statement-breakpoint
CREATE INDEX `recipients_page_name_idx` ON `recipients` (`page_id`,`name`);--> statement-breakpoint
CREATE TABLE `rsvps` (
	`id` integer PRIMARY KEY NOT NULL,
	`page_id` integer NOT NULL,
	`recipient_id` integer,
	`name` text NOT NULL,
	`attendance` text NOT NULL,
	`pax` integer NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`page_id`) REFERENCES `pages`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`recipient_id`) REFERENCES `recipients`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE UNIQUE INDEX `rsvps_one_per_recipient` ON `rsvps` (`recipient_id`) WHERE recipient_id IS NOT NULL;--> statement-breakpoint
CREATE INDEX `rsvps_page_idx` ON `rsvps` (`page_id`);--> statement-breakpoint
CREATE TABLE `template_occasions` (
	`template_id` integer NOT NULL,
	`occasion` text NOT NULL,
	PRIMARY KEY(`template_id`, `occasion`),
	FOREIGN KEY (`template_id`) REFERENCES `templates`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `templates` (
	`id` integer PRIMARY KEY NOT NULL,
	`code` text NOT NULL,
	`name` text NOT NULL,
	`kind` text NOT NULL,
	`tier` text NOT NULL,
	`is_active` integer DEFAULT true NOT NULL,
	`sort_order` integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `templates_code_unique` ON `templates` (`code`);--> statement-breakpoint
CREATE TABLE `wishes` (
	`id` integer PRIMARY KEY NOT NULL,
	`page_id` integer NOT NULL,
	`recipient_id` integer,
	`name` text NOT NULL,
	`message` text NOT NULL,
	`is_hidden` integer DEFAULT false NOT NULL,
	`ip_hash` text NOT NULL,
	`created_at` text NOT NULL,
	FOREIGN KEY (`page_id`) REFERENCES `pages`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`recipient_id`) REFERENCES `recipients`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE INDEX `wishes_page_created_idx` ON `wishes` (`page_id`,`created_at`);--> statement-breakpoint
CREATE INDEX `wishes_ip_created_idx` ON `wishes` (`ip_hash`,`created_at`);--> statement-breakpoint
CREATE TABLE `account` (
	`id` text PRIMARY KEY NOT NULL,
	`account_id` text NOT NULL,
	`provider_id` text NOT NULL,
	`user_id` text NOT NULL,
	`access_token` text,
	`refresh_token` text,
	`id_token` text,
	`access_token_expires_at` integer,
	`refresh_token_expires_at` integer,
	`scope` text,
	`password` text,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `session` (
	`id` text PRIMARY KEY NOT NULL,
	`expires_at` integer NOT NULL,
	`token` text NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	`ip_address` text,
	`user_agent` text,
	`user_id` text NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `session_token_unique` ON `session` (`token`);--> statement-breakpoint
CREATE TABLE `user` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`email` text NOT NULL,
	`email_verified` integer DEFAULT false NOT NULL,
	`image` text,
	`platform_role` text DEFAULT 'customer' NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `user_email_unique` ON `user` (`email`);--> statement-breakpoint
CREATE TABLE `verification` (
	`id` text PRIMARY KEY NOT NULL,
	`identifier` text NOT NULL,
	`value` text NOT NULL,
	`expires_at` integer NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);
