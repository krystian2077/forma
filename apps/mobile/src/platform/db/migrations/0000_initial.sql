CREATE TABLE `exercises` (
	`id` text PRIMARY KEY NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	`deleted_at` integer,
	`version` integer DEFAULT 0 NOT NULL,
	`name` text NOT NULL,
	`equipment` text NOT NULL,
	`primary_muscles` text NOT NULL,
	`secondary_muscles` text NOT NULL,
	`unilateral` integer NOT NULL,
	`default_set_type` text NOT NULL,
	`note` text
);
--> statement-breakpoint
CREATE TABLE `profile` (
	`id` text PRIMARY KEY NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	`deleted_at` integer,
	`version` integer DEFAULT 0 NOT NULL,
	`display_name` text NOT NULL,
	`height_mm` integer,
	`birth_year` integer,
	`goal` text,
	`weight_unit` text NOT NULL,
	`distance_unit` text NOT NULL,
	`locale` text NOT NULL,
	`onboarding_step` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `screen_layouts` (
	`id` text PRIMARY KEY NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	`deleted_at` integer,
	`version` integer DEFAULT 0 NOT NULL,
	`screen` text NOT NULL,
	`cards` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `settings` (
	`id` text PRIMARY KEY NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	`deleted_at` integer,
	`version` integer DEFAULT 0 NOT NULL,
	`key` text NOT NULL,
	`value` text
);
--> statement-breakpoint
CREATE TABLE `user_exercise_prefs` (
	`id` text PRIMARY KEY NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	`deleted_at` integer,
	`version` integer DEFAULT 0 NOT NULL,
	`exercise_id` text NOT NULL,
	`machine_note` text,
	`pinned` integer NOT NULL,
	`preferred_substitute_id` text
);
--> statement-breakpoint
CREATE TABLE `plan_days` (
	`id` text PRIMARY KEY NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	`deleted_at` integer,
	`version` integer DEFAULT 0 NOT NULL,
	`plan_id` text NOT NULL,
	`name` text NOT NULL,
	`weekdays` text NOT NULL,
	`position` integer NOT NULL,
	`estimated_minutes` integer,
	`rest_default_s` integer
);
--> statement-breakpoint
CREATE INDEX `plan_days_by_plan` ON `plan_days` (`plan_id`,`position`);--> statement-breakpoint
CREATE TABLE `plan_items` (
	`id` text PRIMARY KEY NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	`deleted_at` integer,
	`version` integer DEFAULT 0 NOT NULL,
	`plan_day_id` text NOT NULL,
	`exercise_id` text NOT NULL,
	`position` integer NOT NULL,
	`set_type` text NOT NULL,
	`sets` integer NOT NULL,
	`reps_min` integer,
	`reps_max` integer,
	`duration_s` integer,
	`distance_m` integer,
	`rest_s` integer,
	`unilateral` integer,
	`superset_group` text,
	`warmup_sets` integer NOT NULL,
	`note` text
);
--> statement-breakpoint
CREATE INDEX `plan_items_by_day` ON `plan_items` (`plan_day_id`,`position`);--> statement-breakpoint
CREATE TABLE `plans` (
	`id` text PRIMARY KEY NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	`deleted_at` integer,
	`version` integer DEFAULT 0 NOT NULL,
	`name` text NOT NULL,
	`source` text NOT NULL,
	`program_id` text,
	`program_version` integer,
	`length_weeks` integer,
	`start_date` text,
	`status` text NOT NULL,
	`archived_at` integer
);
--> statement-breakpoint
CREATE TABLE `proposals` (
	`id` text PRIMARY KEY NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	`deleted_at` integer,
	`version` integer DEFAULT 0 NOT NULL,
	`kind` text NOT NULL,
	`payload` text NOT NULL,
	`status` text NOT NULL,
	`resolved_at` integer,
	`undo_payload` text
);
--> statement-breakpoint
CREATE TABLE `sync_outbox` (
	`seq` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`table_name` text NOT NULL,
	`id` text NOT NULL,
	`op` text NOT NULL,
	`payload` text,
	`updated_at` integer NOT NULL,
	`parked` text,
	CONSTRAINT "sync_outbox_known_table" CHECK(table_name IN ('profile', 'settings', 'screen_layouts', 'exercises', 'user_exercise_prefs', 'plans', 'plan_days', 'plan_items', 'proposals', 'sessions', 'session_exercises', 'sets', 'records', 'badges', 'body_measurements', 'supplements', 'supplement_logs', 'recipes', 'reminders')),
	CONSTRAINT "sync_outbox_no_health_data" CHECK(table_name <> 'body_measurements' OR op = 'delete' OR json_extract(payload, '$.source') IS 'manual')
);
--> statement-breakpoint
CREATE UNIQUE INDEX `sync_outbox_by_record` ON `sync_outbox` (`table_name`,`id`);--> statement-breakpoint
CREATE TABLE `sync_seen` (
	`table_name` text NOT NULL,
	`id` text NOT NULL,
	PRIMARY KEY(`table_name`, `id`)
);
--> statement-breakpoint
CREATE TABLE `sync_state` (
	`id` integer PRIMARY KEY NOT NULL,
	`cursor` text,
	`sweeping` integer DEFAULT false NOT NULL
);
--> statement-breakpoint
CREATE TABLE `badges` (
	`id` text PRIMARY KEY NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	`deleted_at` integer,
	`version` integer DEFAULT 0 NOT NULL,
	`kind` text NOT NULL,
	`level` integer,
	`achieved_at` integer NOT NULL,
	`session_id` text
);
--> statement-breakpoint
CREATE TABLE `records` (
	`id` text PRIMARY KEY NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	`deleted_at` integer,
	`version` integer DEFAULT 0 NOT NULL,
	`exercise_id` text NOT NULL,
	`kind` text NOT NULL,
	`value` integer NOT NULL,
	`reps` integer,
	`weight_g` integer,
	`set_id` text,
	`achieved_at` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `records_by_exercise` ON `records` (`exercise_id`,`kind`);--> statement-breakpoint
CREATE TABLE `session_exercises` (
	`id` text PRIMARY KEY NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	`deleted_at` integer,
	`version` integer DEFAULT 0 NOT NULL,
	`session_id` text NOT NULL,
	`exercise_id` text NOT NULL,
	`position` integer NOT NULL,
	`plan_item_id` text,
	`skipped` integer NOT NULL,
	`swapped_from_id` text,
	`superset_group` text,
	`set_type` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `session_exercises_by_session` ON `session_exercises` (`session_id`,`position`);--> statement-breakpoint
CREATE INDEX `session_exercises_by_exercise` ON `session_exercises` (`exercise_id`);--> statement-breakpoint
CREATE TABLE `sessions` (
	`id` text PRIMARY KEY NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	`deleted_at` integer,
	`version` integer DEFAULT 0 NOT NULL,
	`plan_day_id` text,
	`name_snapshot` text NOT NULL,
	`local_date` text NOT NULL,
	`started_at` integer NOT NULL,
	`ended_at` integer,
	`status` text NOT NULL,
	`duration_s` integer NOT NULL,
	`total_volume_g` integer NOT NULL,
	`total_sets` integer NOT NULL,
	`note` text,
	`source` text NOT NULL,
	`recovery_adjustment` integer
);
--> statement-breakpoint
CREATE INDEX `sessions_by_start` ON `sessions` (`started_at`);--> statement-breakpoint
CREATE TABLE `sets` (
	`id` text PRIMARY KEY NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	`deleted_at` integer,
	`version` integer DEFAULT 0 NOT NULL,
	`session_exercise_id` text NOT NULL,
	`position` integer NOT NULL,
	`side` text NOT NULL,
	`is_warmup` integer NOT NULL,
	`weight_g` integer,
	`added_weight_g` integer,
	`assist_g` integer,
	`reps` integer,
	`duration_s` integer,
	`distance_m` integer,
	`incline` integer,
	`level` integer,
	`completed_at` integer NOT NULL,
	`rpe` integer
);
--> statement-breakpoint
CREATE INDEX `sets_by_exercise` ON `sets` (`session_exercise_id`,`position`);--> statement-breakpoint
CREATE TABLE `body_measurements` (
	`id` text PRIMARY KEY NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	`deleted_at` integer,
	`version` integer DEFAULT 0 NOT NULL,
	`date` text NOT NULL,
	`weight_g` integer,
	`waist_mm` integer,
	`source` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `body_photos` (
	`id` text PRIMARY KEY NOT NULL,
	`date` text NOT NULL,
	`file_uri` text NOT NULL,
	`pose` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `local_health_samples` (
	`session_id` text PRIMARY KEY NOT NULL,
	`avg_hr` integer,
	`max_hr` integer,
	`active_kcal` integer,
	`hr_series` text
);
--> statement-breakpoint
CREATE TABLE `recipes` (
	`id` text PRIMARY KEY NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	`deleted_at` integer,
	`version` integer DEFAULT 0 NOT NULL,
	`title` text NOT NULL,
	`category` text NOT NULL,
	`minutes` integer NOT NULL,
	`servings` integer NOT NULL,
	`kcal` integer,
	`protein_g` integer,
	`carbs_g` integer,
	`fat_g` integer,
	`ingredients` text NOT NULL,
	`steps` text NOT NULL,
	`tags` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `reminders` (
	`id` text PRIMARY KEY NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	`deleted_at` integer,
	`version` integer DEFAULT 0 NOT NULL,
	`title` text NOT NULL,
	`time` text NOT NULL,
	`weekdays` text NOT NULL,
	`enabled` integer NOT NULL,
	`kind` text NOT NULL,
	`ref_id` text
);
--> statement-breakpoint
CREATE TABLE `supplement_logs` (
	`id` text PRIMARY KEY NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	`deleted_at` integer,
	`version` integer DEFAULT 0 NOT NULL,
	`supplement_id` text NOT NULL,
	`date` text NOT NULL,
	`taken_at` integer NOT NULL,
	`skipped` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `supplement_logs_by_day` ON `supplement_logs` (`date`,`supplement_id`);--> statement-breakpoint
CREATE TABLE `supplements` (
	`id` text PRIMARY KEY NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	`deleted_at` integer,
	`version` integer DEFAULT 0 NOT NULL,
	`name` text NOT NULL,
	`abbr` text NOT NULL,
	`color` text NOT NULL,
	`dose_value` integer NOT NULL,
	`dose_unit` text NOT NULL,
	`time_of_day` text NOT NULL,
	`time` text,
	`days` text NOT NULL,
	`weekdays` text NOT NULL,
	`reminder` integer NOT NULL,
	`servings_per_pack` integer,
	`servings_left` integer,
	`note` text,
	`position` integer NOT NULL,
	`archived` integer NOT NULL
);
