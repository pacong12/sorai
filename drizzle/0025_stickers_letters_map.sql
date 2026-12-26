ALTER TABLE `page_events` ADD `latitude` real;--> statement-breakpoint
ALTER TABLE `page_events` ADD `longitude` real;--> statement-breakpoint
ALTER TABLE `pages` ADD `name_font` text DEFAULT 'classic' NOT NULL;--> statement-breakpoint
ALTER TABLE `wishes` ADD `sticker` text;