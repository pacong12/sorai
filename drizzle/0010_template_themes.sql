ALTER TABLE `templates` ADD `theme` text DEFAULT 'brand' NOT NULL;--> statement-breakpoint
UPDATE `templates` SET `theme` = 'wedding' WHERE `code` = 'wedding-klasik';--> statement-breakpoint
UPDATE `templates` SET `theme` = 'birthday' WHERE `code` = 'birthday-ceria';--> statement-breakpoint
UPDATE `templates` SET `theme` = 'eid' WHERE `code` = 'eid-hangat';--> statement-breakpoint
UPDATE `templates` SET `theme` = 'warm' WHERE `code` = 'syukuran-hangat';--> statement-breakpoint
UPDATE `templates` SET `theme` = 'festive' WHERE `code` = 'kartu-meriah';--> statement-breakpoint
INSERT INTO `templates` (`id`, `code`, `name`, `kind`, `tier`, `theme`, `is_active`, `sort_order`) VALUES
  (8, 'undangan-taman', 'Taman', 'invitation', 'basic', 'garden', 1, 8),
  (9, 'undangan-malam', 'Malam', 'invitation', 'premium', 'midnight', 1, 9),
  (10, 'undangan-sogan', 'Sogan', 'invitation', 'basic', 'sogan', 1, 10),
  (11, 'undangan-pastel', 'Pastel', 'invitation', 'free', 'blush', 1, 11),
  (12, 'kartu-pastel', 'Pastel', 'card', 'free', 'blush', 1, 12),
  (13, 'kartu-malam', 'Malam', 'card', 'basic', 'midnight', 1, 13),
  (14, 'kartu-sogan', 'Sogan', 'card', 'free', 'sogan', 1, 14);--> statement-breakpoint
INSERT INTO `template_occasions` (`template_id`, `occasion`) VALUES
  (8, 'wedding'), (8, 'anniversary'), (8, 'syukuran'),
  (9, 'wedding'), (9, 'anniversary'), (9, 'gathering'),
  (10, 'wedding'), (10, 'khitanan'), (10, 'aqiqah'), (10, 'syukuran'),
  (11, 'birthday'), (11, 'aqiqah'), (11, 'graduation'),
  (12, 'birthday_card'), (12, 'thank_you'), (12, 'congratulations'),
  (13, 'eid_fitr'), (13, 'new_year'), (13, 'christmas'), (13, 'lunar_new_year'),
  (14, 'eid_fitr'), (14, 'thank_you');
