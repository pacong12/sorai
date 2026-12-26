-- T-091: which templates suit the new occasions best. By code, because the ids are only sure where nobody added templates.
INSERT INTO `template_occasions` (`template_id`, `occasion`)
  SELECT `id`, 'engagement' FROM `templates` WHERE `code` IN ('invitation-rose-gate', 'invitation-wayang', 'invitation-wau', 'invitation-bali', 'invitation-sakura', 'invitation-shuangxi', 'invitation-hanok', 'invitation-mahal', 'invitation-azulejo', 'invitation-lavande', 'invitation-fireworks')
  UNION ALL SELECT `id`, 'baby_shower' FROM `templates` WHERE `code` IN ('invitation-balloon-party', 'invitation-sakura', 'invitation-hanok', 'invitation-azulejo', 'invitation-lavande', 'invitation-papel-picado')
  UNION ALL SELECT `id`, 'housewarming' FROM `templates` WHERE `code` IN ('invitation-balloon-party', 'invitation-wayang', 'invitation-fanous', 'invitation-azulejo', 'invitation-papel-picado', 'invitation-winterdorf')
  UNION ALL SELECT `id`, 'valentine' FROM `templates` WHERE `code` IN ('card-roses', 'card-lavande', 'card-azulejo', 'card-sakura', 'card-fireworks')
  UNION ALL SELECT `id`, 'mothers_day' FROM `templates` WHERE `code` IN ('card-roses', 'card-azulejo', 'card-lavande', 'card-sakura', 'card-hanok', 'card-mahal');
