CREATE TABLE `content_items` (
	`id` text PRIMARY KEY NOT NULL,
	`kind` text NOT NULL,
	`data` text NOT NULL,
	`is_retired` integer DEFAULT false NOT NULL
);
--> statement-breakpoint
CREATE TABLE `content_state` (
	`kind` text PRIMARY KEY NOT NULL,
	`version` integer DEFAULT 0 NOT NULL,
	`bundle` text DEFAULT '' NOT NULL
);
