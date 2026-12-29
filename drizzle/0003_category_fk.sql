ALTER TABLE `credentials` ADD `category_id` integer REFERENCES categories(id) ON DELETE set null;--> statement-breakpoint
ALTER TABLE `projects` ADD `category_id` integer REFERENCES categories(id) ON DELETE set null;--> statement-breakpoint
-- Pindahkan relasi lama (nama kategori) ke foreign key.
UPDATE `projects` SET `category_id` = (SELECT `id` FROM `categories` WHERE `categories`.`name` = `projects`.`category`);--> statement-breakpoint
UPDATE `credentials` SET `category_id` = (SELECT `id` FROM `categories` WHERE `categories`.`name` = `credentials`.`category`) WHERE `category` IS NOT NULL;
