INSERT INTO "Site" ("name", "type", "created_at", "updated_at")
VALUES ('Upgrade Site', 'sekolah', NOW(), NOW());

INSERT INTO "Sekolah" (
  "site_id",
  "uuid",
  "name",
  "username",
  "password",
  "created_at",
  "updated_at"
)
VALUES (
  1,
  gen_random_uuid(),
  'Upgrade School',
  'upgrade-school',
  'hashed',
  NOW(),
  NOW()
);
