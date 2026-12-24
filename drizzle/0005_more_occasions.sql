INSERT INTO `templates` (`id`, `code`, `name`, `kind`, `tier`, `is_active`, `sort_order`) VALUES
  (4, 'syukuran-hangat', 'Hangat', 'invitation', 'free', 1, 4),
  (5, 'perayaan-sederhana', 'Sederhana', 'invitation', 'free', 1, 5),
  (6, 'kartu-meriah', 'Meriah', 'card', 'free', 1, 6),
  (7, 'kartu-sederhana', 'Sederhana', 'card', 'free', 1, 7);
--> statement-breakpoint
INSERT INTO `template_occasions` (`template_id`, `occasion`) VALUES
  (4, 'aqiqah'), (4, 'khitanan'), (4, 'syukuran'), (4, 'graduation'),
  (5, 'gathering'), (5, 'anniversary'),
  (6, 'christmas'), (6, 'lunar_new_year'), (6, 'new_year'),
  (7, 'thank_you'), (7, 'congratulations'), (7, 'birthday_card');
