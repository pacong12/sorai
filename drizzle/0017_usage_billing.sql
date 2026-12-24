CREATE TABLE `prices` (
	`code` text PRIMARY KEY NOT NULL,
	`amount_idr` integer NOT NULL
);
--> statement-breakpoint
ALTER TABLE `orders` ADD `items` text DEFAULT '[]' NOT NULL;--> statement-breakpoint
ALTER TABLE `orders` ADD `invoice_number` integer;--> statement-breakpoint
CREATE UNIQUE INDEX `orders_invoice_number_unique` ON `orders` (`invoice_number`);--> statement-breakpoint
ALTER TABLE `pages` ADD `extras` text DEFAULT '[]' NOT NULL;--> statement-breakpoint
ALTER TABLE `pages` ADD `granted_items` text DEFAULT '{}' NOT NULL;--> statement-breakpoint
INSERT INTO prices (code, amount_idr) VALUES ('invitation', 35000), ('card', 15000), ('photo', 1000), ('music', 10000), ('theme', 10000), ('recipients', 15000), ('checkin', 30000);
--> statement-breakpoint
UPDATE templates SET tier = 'premium' WHERE tier = 'basic';
--> statement-breakpoint
-- Pages on a paid plan keep everything it included.
UPDATE pages SET granted_items = (
  SELECT json_object(
    pages.kind, 1,
    'photo', max(p.max_photos, (SELECT count(*) FROM media m WHERE m.page_id = pages.id)),
    'music', p.has_music, 'theme', 1, 'recipients', 1, 'checkin', p.has_checkin)
  FROM plans p WHERE p.id = pages.plan_id)
WHERE plan_id <> (SELECT id FROM plans WHERE code = 'free');
--> statement-breakpoint
-- Free pages that have been out before keep what they show and are not billed for it.
UPDATE pages SET granted_items = json_object(
  kind, 1,
  'photo', (SELECT count(*) FROM media m WHERE m.page_id = pages.id),
  'music', music_track_id IS NOT NULL,
  'theme', (SELECT t.tier <> 'free' FROM templates t WHERE t.id = pages.template_id))
WHERE plan_id = (SELECT id FROM plans WHERE code = 'free') AND published_at IS NOT NULL;
--> statement-breakpoint
UPDATE pages SET extras = '["checkin"]' WHERE kind = 'invitation' AND plan_id IN (SELECT id FROM plans WHERE has_checkin = 1);
--> statement-breakpoint
-- Receipts for payments from before: numbered in the order they were paid.
UPDATE orders SET invoice_number = (
  SELECT count(*) FROM orders o WHERE o.status = 'paid' AND (o.paid_at < orders.paid_at OR (o.paid_at = orders.paid_at AND o.id <= orders.id)))
WHERE status = 'paid';
