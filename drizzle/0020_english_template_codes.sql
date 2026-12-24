-- Template codes are part of public addresses (/catalog/wedding/invitation-wayang), so they are English. Proper names stay.
UPDATE templates SET code = 'invitation-' || substr(code, length('undangan-') + 1) WHERE code LIKE 'undangan-%';
--> statement-breakpoint
UPDATE templates SET code = 'card-' || substr(code, length('kartu-') + 1) WHERE code LIKE 'kartu-%';
--> statement-breakpoint
UPDATE templates SET code = CASE code
  WHEN 'invitation-gerbang-mawar' THEN 'invitation-rose-gate'
  WHEN 'invitation-pesta-balon' THEN 'invitation-balloon-party'
  WHEN 'invitation-toga' THEN 'invitation-graduation-cap'
  WHEN 'invitation-kembang-api' THEN 'invitation-fireworks'
  WHEN 'card-mawar' THEN 'card-roses'
  WHEN 'card-pesta-balon' THEN 'card-balloon-party'
  WHEN 'card-toga' THEN 'card-graduation-cap'
  WHEN 'card-kembang-api' THEN 'card-fireworks'
  ELSE code END
WHERE id < 1000;
