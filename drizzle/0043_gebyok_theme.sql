-- T-134: the carved doors of a Javanese house, as an invitation and as a card. Its occasions together take every format there is.
INSERT INTO `templates` (`id`, `code`, `name`, `kind`, `tier`, `theme`, `is_active`, `sort_order`) VALUES
  (63, 'invitation-gebyok', 'Through the Carved Doors', 'invitation', 'premium', 'gebyok', 1, 8),
  (64, 'card-gebyok', 'Through the Carved Doors', 'card', 'premium', 'gebyok', 1, 8);--> statement-breakpoint
WITH suited(code, occasion) AS (VALUES
  ('invitation-gebyok', 'anniversary'),
  ('invitation-gebyok', 'engagement'),
  ('invitation-gebyok', 'gathering'),
  ('invitation-gebyok', 'graduation'),
  ('invitation-gebyok', 'housewarming'),
  ('invitation-gebyok', 'khitanan'),
  ('invitation-gebyok', 'syukuran'),
  ('invitation-gebyok', 'wedding'),
  ('card-gebyok', 'birthday_card'),
  ('card-gebyok', 'congratulations'),
  ('card-gebyok', 'eid_fitr'),
  ('card-gebyok', 'mothers_day'),
  ('card-gebyok', 'thank_you'))
INSERT INTO `template_occasions` (`template_id`, `occasion`)
SELECT templates.id, suited.occasion FROM suited JOIN templates ON templates.code = suited.code;
