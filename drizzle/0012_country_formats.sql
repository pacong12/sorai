CREATE TABLE `recipient_events` (
	`recipient_id` integer NOT NULL,
	`event_id` integer NOT NULL,
	PRIMARY KEY(`recipient_id`, `event_id`),
	FOREIGN KEY (`recipient_id`) REFERENCES `recipients`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`event_id`) REFERENCES `page_events`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `recipient_events_event_idx` ON `recipient_events` (`event_id`);--> statement-breakpoint
ALTER TABLE `page_events` ADD `note` text;--> statement-breakpoint
ALTER TABLE `page_events` ADD `is_private` integer DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE `pages` ADD `rsvp_deadline` text;--> statement-breakpoint
ALTER TABLE `pages` ADD `ask_food_note` integer DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE `rsvps` ADD `food_note` text;