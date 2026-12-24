ALTER TABLE `pages` ADD `checkin_pin_hash` text;--> statement-breakpoint
ALTER TABLE `plans` ADD `has_checkin` integer DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE `recipients` ADD `checked_in_at` text;--> statement-breakpoint
ALTER TABLE `recipients` ADD `checked_in_pax` integer;--> statement-breakpoint
UPDATE `plans` SET `has_checkin` = 1 WHERE `code` = 'invitation_premium';