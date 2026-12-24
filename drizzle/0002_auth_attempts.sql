CREATE TABLE `auth_attempts` (
	`id` integer PRIMARY KEY NOT NULL,
	`scope` text NOT NULL,
	`key_hash` text NOT NULL,
	`created_at` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `auth_attempts_scope_key_created_idx` ON `auth_attempts` (`scope`,`key_hash`,`created_at`);