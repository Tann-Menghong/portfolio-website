ALTER TABLE `messages` ADD `form_id` text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE `messages` ADD `form` text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE `messages` ADD `answers` text;