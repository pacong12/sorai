CREATE TABLE `media` (
	`id` integer PRIMARY KEY NOT NULL,
	`page_id` integer NOT NULL,
	`kind` text NOT NULL,
	`person_id` integer,
	`storage_key` text NOT NULL,
	`mime` text NOT NULL,
	`bytes` integer NOT NULL,
	`created_at` text NOT NULL,
	FOREIGN KEY (`page_id`) REFERENCES `pages`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`person_id`) REFERENCES `page_people`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `media_storage_key_unique` ON `media` (`storage_key`);--> statement-breakpoint
CREATE INDEX `media_page_idx` ON `media` (`page_id`);--> statement-breakpoint
CREATE TABLE `music_tracks` (
	`id` integer PRIMARY KEY NOT NULL,
	`title` text NOT NULL,
	`artist` text NOT NULL,
	`license` text NOT NULL,
	`storage_key` text NOT NULL,
	`bytes` integer NOT NULL,
	`is_active` integer DEFAULT true NOT NULL,
	`created_at` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `music_tracks_storage_key_unique` ON `music_tracks` (`storage_key`);--> statement-breakpoint
ALTER TABLE `pages` ADD `music_track_id` integer REFERENCES music_tracks(id) ON DELETE set null;--> statement-breakpoint
ALTER TABLE `plans` ADD `has_music` integer DEFAULT false NOT NULL;--> statement-breakpoint
UPDATE `plans` SET `max_photos` = 0, `has_music` = 0 WHERE `code` = 'free';--> statement-breakpoint
INSERT INTO `plans` (`id`, `code`, `name`, `kind`, `price_idr`, `max_recipients`, `max_photos`, `has_watermark`, `has_music`, `is_active`) VALUES
  (2, 'card', 'Kartu', 'card', 20000, 500, 1, 0, 1, 1),
  (3, 'invitation_basic', 'Undangan Basic', 'invitation', 49000, 300, 10, 0, 1, 1),
  (4, 'invitation_premium', 'Undangan Premium', 'invitation', 129000, NULL, 30, 0, 1, 1);
