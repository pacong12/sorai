CREATE TABLE `planner_envelopes` (
	`planner_id` integer NOT NULL,
	`category` text NOT NULL,
	`amount` integer NOT NULL,
	PRIMARY KEY(`planner_id`, `category`),
	FOREIGN KEY (`planner_id`) REFERENCES `planners`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `planner_helpers` (
	`planner_id` integer NOT NULL,
	`user_id` text NOT NULL,
	`sees_money` integer DEFAULT false NOT NULL,
	`created_at` text NOT NULL,
	PRIMARY KEY(`planner_id`, `user_id`),
	FOREIGN KEY (`planner_id`) REFERENCES `planners`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `planner_helpers_user_idx` ON `planner_helpers` (`user_id`);--> statement-breakpoint
CREATE TABLE `planner_payments` (
	`id` integer PRIMARY KEY NOT NULL,
	`planner_id` integer NOT NULL,
	`vendor_id` integer NOT NULL,
	`label` text NOT NULL,
	`amount` integer NOT NULL,
	`due_on` text DEFAULT '' NOT NULL,
	`paid_on` text DEFAULT '' NOT NULL,
	FOREIGN KEY (`planner_id`) REFERENCES `planners`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`vendor_id`) REFERENCES `planner_vendors`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `planner_payments_planner_idx` ON `planner_payments` (`planner_id`);--> statement-breakpoint
CREATE INDEX `planner_payments_due_idx` ON `planner_payments` (`due_on`);--> statement-breakpoint
CREATE TABLE `planner_tasks` (
	`id` integer PRIMARY KEY NOT NULL,
	`planner_id` integer NOT NULL,
	`title` text NOT NULL,
	`note` text DEFAULT '' NOT NULL,
	`due_on` text DEFAULT '' NOT NULL,
	`done_on` text DEFAULT '' NOT NULL,
	`source` text DEFAULT '' NOT NULL,
	FOREIGN KEY (`planner_id`) REFERENCES `planners`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `planner_tasks_planner_idx` ON `planner_tasks` (`planner_id`);--> statement-breakpoint
CREATE TABLE `planner_vendors` (
	`id` integer PRIMARY KEY NOT NULL,
	`planner_id` integer NOT NULL,
	`category` text NOT NULL,
	`name` text NOT NULL,
	`phone` text DEFAULT '' NOT NULL,
	`state` text DEFAULT 'candidate' NOT NULL,
	`price` integer DEFAULT 0 NOT NULL,
	`note` text DEFAULT '' NOT NULL,
	FOREIGN KEY (`planner_id`) REFERENCES `planners`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `planner_vendors_planner_idx` ON `planner_vendors` (`planner_id`);--> statement-breakpoint
CREATE TABLE `planners` (
	`id` integer PRIMARY KEY NOT NULL,
	`owner_id` text NOT NULL,
	`title` text NOT NULL,
	`event_on` text DEFAULT '' NOT NULL,
	`currency` text NOT NULL,
	`budget` integer DEFAULT 0 NOT NULL,
	`page_id` integer,
	`remind` integer DEFAULT true NOT NULL,
	`join_token` text,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`owner_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`page_id`) REFERENCES `pages`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE UNIQUE INDEX `planners_join_token_unique` ON `planners` (`join_token`);--> statement-breakpoint
CREATE INDEX `planners_owner_idx` ON `planners` (`owner_id`);--> statement-breakpoint
CREATE INDEX `planners_page_idx` ON `planners` (`page_id`);