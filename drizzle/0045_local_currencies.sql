ALTER TABLE `prices` ADD `myr` integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `prices` ADD `inr` integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `prices` ADD `krw` integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `prices` ADD `eur` integer DEFAULT 0 NOT NULL;--> statement-breakpoint
-- Near what the dollar prices came to on 2 January 2027, rounded to prices people are used to. What is free stays free everywhere.
UPDATE `prices` SET
  `myr` = CASE `code` WHEN 'invitation' THEN 1900 WHEN 'card' THEN 1200 WHEN 'photo' THEN 80 WHEN 'music' THEN 400 WHEN 'theme' THEN 400 WHEN 'theme3d' THEN 600 WHEN 'recipients' THEN 800 WHEN 'checkin' THEN 1200 WHEN 'album' THEN 1200 WHEN 'video' THEN 400 WHEN 'domain' THEN 1200 WHEN 'bundle' THEN 3500 WHEN 'unbranded' THEN 1200 ELSE 0 END,
  `inr` = CASE `code` WHEN 'invitation' THEN 44900 WHEN 'card' THEN 27900 WHEN 'photo' THEN 1900 WHEN 'music' THEN 9900 WHEN 'theme' THEN 9900 WHEN 'theme3d' THEN 14900 WHEN 'recipients' THEN 17900 WHEN 'checkin' THEN 27900 WHEN 'album' THEN 27900 WHEN 'video' THEN 9900 WHEN 'domain' THEN 27900 WHEN 'bundle' THEN 79900 WHEN 'unbranded' THEN 27900 ELSE 0 END,
  `krw` = CASE `code` WHEN 'invitation' THEN 19900 WHEN 'card' THEN 6500 WHEN 'photo' THEN 600 WHEN 'music' THEN 2500 WHEN 'theme' THEN 2500 WHEN 'theme3d' THEN 6500 WHEN 'recipients' THEN 5000 WHEN 'checkin' THEN 8000 WHEN 'album' THEN 8000 WHEN 'video' THEN 2500 WHEN 'domain' THEN 6500 WHEN 'bundle' THEN 38000 WHEN 'unbranded' THEN 6500 ELSE 0 END,
  `eur` = CASE `code` WHEN 'invitation' THEN 1400 WHEN 'card' THEN 450 WHEN 'photo' THEN 50 WHEN 'music' THEN 200 WHEN 'theme' THEN 200 WHEN 'theme3d' THEN 450 WHEN 'recipients' THEN 400 WHEN 'checkin' THEN 550 WHEN 'album' THEN 550 WHEN 'video' THEN 200 WHEN 'domain' THEN 450 WHEN 'bundle' THEN 2700 WHEN 'unbranded' THEN 450 ELSE 0 END
WHERE `amount_idr` > 0;
