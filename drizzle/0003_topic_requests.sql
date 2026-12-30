CREATE TABLE `topic_requests` (
	`id` text PRIMARY KEY NOT NULL,
	`topic` text NOT NULL,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `topic_requests_created_idx` ON `topic_requests` (`created_at`);