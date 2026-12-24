INSERT INTO `plans` (`id`, `code`, `name`, `kind`, `price_idr`, `max_recipients`, `max_photos`, `has_watermark`, `is_active`) VALUES (1, 'free', 'Gratis', 'any', 0, 30, 0, 1, 1);
--> statement-breakpoint
INSERT INTO `templates` (`id`, `code`, `name`, `kind`, `tier`, `is_active`, `sort_order`) VALUES
  (1, 'wedding-klasik', 'Klasik', 'invitation', 'free', 1, 1),
  (2, 'birthday-ceria', 'Ceria', 'invitation', 'free', 1, 2),
  (3, 'eid-hangat', 'Hangat', 'card', 'free', 1, 3);
--> statement-breakpoint
INSERT INTO `template_occasions` (`template_id`, `occasion`) VALUES (1, 'wedding'), (2, 'birthday'), (3, 'eid_fitr');
