CREATE TABLE `categories` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`name` text NOT NULL,
	`slug` text NOT NULL,
	`sort_order` integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `categories_name_unique` ON `categories` (`name`);--> statement-breakpoint
CREATE UNIQUE INDEX `categories_slug_unique` ON `categories` (`slug`);--> statement-breakpoint
-- Isi kategori dari proyek yang sudah ada (database yang sudah di-seed). Database kosong diisi oleh scripts/seed.ts.
INSERT OR IGNORE INTO `categories` (`name`, `slug`, `sort_order`)
SELECT DISTINCT `category`, lower(replace(trim(`category`), ' ', '-')), 0 FROM `projects`;
