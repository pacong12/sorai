ALTER TABLE `orders` RENAME COLUMN `amount_idr` TO `amount`;--> statement-breakpoint
ALTER TABLE `orders` RENAME COLUMN `total_idr` TO `total_amount`;--> statement-breakpoint
ALTER TABLE `orders` ADD `currency` text DEFAULT 'IDR' NOT NULL;--> statement-breakpoint
ALTER TABLE `prices` ADD `usd_mid` integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `prices` ADD `usd_high` integer DEFAULT 0 NOT NULL;--> statement-breakpoint
UPDATE orders SET items = replace(items, '"unitIdr"', '"unitAmount"');--> statement-breakpoint
-- US cents. An item that is free in rupiah stays free everywhere.
UPDATE prices SET
  usd_mid = CASE code WHEN 'invitation' THEN 500 WHEN 'card' THEN 300 WHEN 'photo' THEN 20 WHEN 'music' THEN 100 WHEN 'theme' THEN 100 WHEN 'recipients' THEN 200 WHEN 'checkin' THEN 300 ELSE 0 END,
  usd_high = CASE code WHEN 'invitation' THEN 1200 WHEN 'card' THEN 500 WHEN 'photo' THEN 50 WHEN 'music' THEN 200 WHEN 'theme' THEN 200 WHEN 'recipients' THEN 400 WHEN 'checkin' THEN 600 ELSE 0 END
WHERE amount_idr > 0;
