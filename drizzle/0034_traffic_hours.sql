CREATE TABLE `traffic_hours` (
	`hour` text NOT NULL,
	`kind` text NOT NULL,
	`name` text DEFAULT '' NOT NULL,
	`count` integer NOT NULL,
	PRIMARY KEY(`hour`, `kind`, `name`)
);
