ALTER TABLE `pages` ADD `details` text DEFAULT '{}' NOT NULL;--> statement-breakpoint
-- Every theme can now be used for every occasion: a template serves all occasions of its kind, and `template_occasions`
-- only says which ones it suits best. These six themes had no invitation or no card yet.
INSERT INTO `templates` (`id`, `code`, `name`, `kind`, `tier`, `theme`, `is_active`, `sort_order`) VALUES
  (41, 'undangan-winterdorf', 'Winterdorf', 'invitation', 'basic', 'alpine', 1, 33),
  (42, 'kartu-wayang', 'Wayang', 'card', 'free', 'jawa', 1, 34),
  (43, 'kartu-bali', 'Gapura Bali', 'card', 'basic', 'bali', 1, 35),
  (44, 'kartu-hanok', 'Hanok', 'card', 'free', 'korea', 1, 36),
  (45, 'kartu-mahal', 'Mahal', 'card', 'basic', 'india', 1, 37),
  (46, 'kartu-azulejo', 'Azulejo', 'card', 'free', 'portugal', 1, 38);--> statement-breakpoint
INSERT INTO `template_occasions` (`template_id`, `occasion`) VALUES
  (41, 'gathering'), (41, 'anniversary'),
  (42, 'eid_fitr'), (42, 'thank_you'),
  (43, 'thank_you'), (43, 'congratulations'),
  (44, 'new_year'), (44, 'birthday_card'),
  (45, 'congratulations'), (45, 'birthday_card'),
  (46, 'thank_you'), (46, 'birthday_card');
