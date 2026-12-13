CREATE TABLE `emails` (
	`id` text PRIMARY KEY NOT NULL,
	`sandbox_id` text NOT NULL,
	`to_address` text NOT NULL,
	`subject` text NOT NULL,
	`body` text NOT NULL,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `emails_sandbox_idx` ON `emails` (`sandbox_id`);--> statement-breakpoint
CREATE TABLE `orders` (
	`id` text PRIMARY KEY NOT NULL,
	`sandbox_id` text NOT NULL,
	`owner` text NOT NULL,
	`number` text NOT NULL,
	`status` text NOT NULL,
	`created_at` integer NOT NULL,
	`name` text NOT NULL,
	`email` text NOT NULL,
	`phone` text NOT NULL,
	`cake_message` text NOT NULL,
	`shop` text NOT NULL,
	`date` text NOT NULL,
	`time` text NOT NULL,
	`items` text NOT NULL,
	`total_cents` integer NOT NULL,
	`payment_token` text NOT NULL,
	`card_last4` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `orders_sandbox_idx` ON `orders` (`sandbox_id`,`owner`);