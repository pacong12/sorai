INSERT INTO `prices` (`code`, `amount_idr`, `usd_mid`, `usd_high`) VALUES ('bundle', 69000, 900, 1900), ('unbranded', 15000, 300, 500);--> statement-breakpoint
-- Cards that are out, or were made with free rights, stay without our name.
UPDATE `pages` SET `granted_items` = json_set(`granted_items`, '$.unbranded', 1) WHERE `kind` = 'card' AND (`published_at` IS NOT NULL OR json_extract(`granted_items`, '$.card') > 0);--> statement-breakpoint
-- Who already paid what the package costs has the package.
UPDATE `pages` SET `granted_items` = json_set(`granted_items`, '$.bundle', 1) WHERE `kind` = 'invitation' AND (SELECT COALESCE(SUM(`amount`), 0) FROM `orders` WHERE `orders`.`page_id` = `pages`.`id` AND `orders`.`status` = 'paid' AND `orders`.`currency` = 'IDR' AND `orders`.`items` NOT LIKE '%"domain"%') >= 69000;--> statement-breakpoint
-- Only prices that nobody changed since.
UPDATE `prices` SET `amount_idr` = 25000 WHERE `code` = 'invitation' AND `amount_idr` = 35000;--> statement-breakpoint
UPDATE `prices` SET `amount_idr` = 0, `usd_mid` = 0, `usd_high` = 0 WHERE `code` = 'card' AND `amount_idr` = 15000;
