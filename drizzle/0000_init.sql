CREATE TABLE `basket_items` (
	`id` text PRIMARY KEY NOT NULL,
	`sandbox_id` text NOT NULL,
	`owner` text NOT NULL,
	`bake_id` integer NOT NULL,
	`option_id` text NOT NULL,
	`quantity` integer NOT NULL,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `basket_items_sandbox_idx` ON `basket_items` (`sandbox_id`,`owner`);--> statement-breakpoint
CREATE TABLE `sandboxes` (
	`id` text PRIMARY KEY NOT NULL,
	`created_at` integer NOT NULL,
	`last_used_at` integer NOT NULL,
	`switches` text DEFAULT '{}' NOT NULL,
	`chaos_counter` integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE INDEX `sandboxes_last_used_idx` ON `sandboxes` (`last_used_at`);--> statement-breakpoint
CREATE TABLE `sessions` (
	`token` text PRIMARY KEY NOT NULL,
	`sandbox_id` text NOT NULL,
	`user_id` text NOT NULL,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `sessions_sandbox_idx` ON `sessions` (`sandbox_id`);