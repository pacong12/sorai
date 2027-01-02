INSERT INTO `prices` (`code`, `amount_idr`, `usd_mid`, `usd_high`) VALUES ('theme3d', 15000, 150, 300);--> statement-breakpoint
-- Pages that are out, or that somebody already paid something for, keep their theme without paying again.
UPDATE `pages` SET `granted_items` = json_set(`granted_items`, '$.theme3d', 1) WHERE `template_id` IN (SELECT `id` FROM `templates` WHERE `theme` IN ('gebyok', 'minang', 'bali', 'mihrab')) AND (`published_at` IS NOT NULL OR EXISTS (SELECT 1 FROM `orders` WHERE `orders`.`page_id` = `pages`.`id` AND `orders`.`status` = 'paid'));
