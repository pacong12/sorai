-- Every theme now has its own drawing and animation. Templates that only changed colors go away,
-- and four new themes take their place, so each occasion still has an active free template (BR-07).
INSERT INTO `templates` (`id`, `code`, `name`, `kind`, `tier`, `theme`, `is_active`, `sort_order`) VALUES
  (33, 'undangan-gerbang-mawar', 'Gerbang Mawar', 'invitation', 'free', 'roses', 1, 1),
  (34, 'undangan-pesta-balon', 'Pesta Balon', 'invitation', 'free', 'party', 1, 2),
  (35, 'undangan-toga', 'Toga', 'invitation', 'free', 'campus', 1, 3),
  (36, 'undangan-kembang-api', 'Kembang Api', 'invitation', 'basic', 'fireworks', 1, 4),
  (37, 'kartu-mawar', 'Mawar', 'card', 'free', 'roses', 1, 5),
  (38, 'kartu-pesta-balon', 'Pesta Balon', 'card', 'free', 'party', 1, 6),
  (39, 'kartu-toga', 'Toga', 'card', 'free', 'campus', 1, 7),
  (40, 'kartu-kembang-api', 'Kembang Api', 'card', 'free', 'fireworks', 1, 8);--> statement-breakpoint
INSERT INTO `template_occasions` (`template_id`, `occasion`) VALUES
  (33, 'wedding'), (33, 'anniversary'), (33, 'aqiqah'), (33, 'syukuran'),
  (34, 'birthday'), (34, 'aqiqah'), (34, 'gathering'),
  (35, 'graduation'),
  (36, 'wedding'), (36, 'birthday'), (36, 'anniversary'), (36, 'gathering'),
  (37, 'thank_you'),
  (38, 'birthday_card'), (38, 'congratulations'),
  (39, 'congratulations'),
  (40, 'new_year'), (40, 'congratulations');--> statement-breakpoint
-- The only Christmas drawing; it was for paid plans while the color template was the free one.
UPDATE `templates` SET `tier` = 'free', `is_active` = 1 WHERE `code` = 'kartu-winterdorf';--> statement-breakpoint
UPDATE `templates` SET `is_active` = 1 WHERE `code` IN ('undangan-wau', 'kartu-wau', 'kartu-peony');--> statement-breakpoint
-- Pages keep their content and move to a free template drawn for the same occasion.
UPDATE `pages` SET `template_id` = CASE `occasion`
    WHEN 'birthday' THEN 34 WHEN 'gathering' THEN 34 WHEN 'graduation' THEN 35 WHEN 'khitanan' THEN 17
    WHEN 'thank_you' THEN 37 WHEN 'birthday_card' THEN 38 WHEN 'congratulations' THEN 38 WHEN 'new_year' THEN 40
    WHEN 'eid_fitr' THEN 26 WHEN 'lunar_new_year' THEN 28 WHEN 'christmas' THEN 32
    ELSE 33 END
  WHERE `template_id` IN (SELECT `id` FROM `templates` WHERE `theme` IN ('brand', 'wedding', 'birthday', 'eid', 'warm', 'festive', 'garden', 'midnight', 'blush', 'sogan'));--> statement-breakpoint
DELETE FROM `template_occasions` WHERE `template_id` IN (SELECT `id` FROM `templates` WHERE `theme` IN ('brand', 'wedding', 'birthday', 'eid', 'warm', 'festive', 'garden', 'midnight', 'blush', 'sogan'));--> statement-breakpoint
DELETE FROM `templates` WHERE `theme` IN ('brand', 'wedding', 'birthday', 'eid', 'warm', 'festive', 'garden', 'midnight', 'blush', 'sogan');
