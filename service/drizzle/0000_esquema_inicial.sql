CREATE TABLE `candidates` (
	`id` int AUTO_INCREMENT NOT NULL,
	`folio` varchar(12) NOT NULL,
	`name` varchar(120) NOT NULL,
	`email` varchar(160) NOT NULL,
	`phone` varchar(30),
	`vacancy_id` int NOT NULL,
	`stage` enum('recibido','revision','entrevista','seleccionado','descartado') NOT NULL DEFAULT 'recibido',
	`source` varchar(60),
	`notes` text,
	`assigned_to` int,
	`applied_at` datetime NOT NULL,
	`updated_at` datetime NOT NULL,
	`created_at` datetime NOT NULL,
	CONSTRAINT `candidates_id` PRIMARY KEY(`id`),
	CONSTRAINT `candidates_folio_unique` UNIQUE(`folio`),
	CONSTRAINT `candidates_email_unique` UNIQUE(`email`)
);
--> statement-breakpoint
CREATE TABLE `departments` (
	`id` int AUTO_INCREMENT NOT NULL,
	`name` varchar(60) NOT NULL,
	`created_at` datetime NOT NULL,
	CONSTRAINT `departments_id` PRIMARY KEY(`id`),
	CONSTRAINT `departments_name_unique` UNIQUE(`name`)
);
--> statement-breakpoint
CREATE TABLE `interviews` (
	`id` int AUTO_INCREMENT NOT NULL,
	`candidate_id` int NOT NULL,
	`scheduled_at` datetime NOT NULL,
	`interviewer` varchar(120) NOT NULL,
	`interviewer_id` int,
	`mode` enum('presencial','videollamada','telefonica') NOT NULL DEFAULT 'presencial',
	`location` varchar(200),
	`status` enum('programada','realizada','cancelada') NOT NULL DEFAULT 'programada',
	`result` text,
	`created_at` datetime NOT NULL,
	CONSTRAINT `interviews_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `job_profiles` (
	`id` int AUTO_INCREMENT NOT NULL,
	`department_id` int NOT NULL,
	`file_name` varchar(160) NOT NULL,
	`size` int NOT NULL,
	`data` longblob NOT NULL,
	`uploaded_by` int,
	`created_at` datetime NOT NULL,
	CONSTRAINT `job_profiles_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `stage_events` (
	`id` int AUTO_INCREMENT NOT NULL,
	`candidate_id` int NOT NULL,
	`from_stage` enum('recibido','revision','entrevista','seleccionado','descartado'),
	`to_stage` enum('recibido','revision','entrevista','seleccionado','descartado') NOT NULL,
	`note` varchar(255),
	`at` datetime NOT NULL,
	CONSTRAINT `stage_events_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `users` (
	`id` int AUTO_INCREMENT NOT NULL,
	`name` varchar(120) NOT NULL,
	`email` varchar(160) NOT NULL,
	`password_hash` varchar(255) NOT NULL,
	`role` enum('jefe_area','reclutador','director') NOT NULL DEFAULT 'reclutador',
	`department_id` int,
	`created_at` datetime NOT NULL,
	CONSTRAINT `users_id` PRIMARY KEY(`id`),
	CONSTRAINT `users_email_unique` UNIQUE(`email`)
);
--> statement-breakpoint
CREATE TABLE `vacancies` (
	`id` int AUTO_INCREMENT NOT NULL,
	`title` varchar(120) NOT NULL,
	`area` varchar(80) NOT NULL,
	`openings` int NOT NULL DEFAULT 1,
	`status` enum('abierta','pausada','cerrada') NOT NULL DEFAULT 'abierta',
	`description` text,
	`created_at` datetime NOT NULL,
	CONSTRAINT `vacancies_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
ALTER TABLE `candidates` ADD CONSTRAINT `candidates_vacancy_id_vacancies_id_fk` FOREIGN KEY (`vacancy_id`) REFERENCES `vacancies`(`id`) ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `candidates` ADD CONSTRAINT `candidates_assigned_to_users_id_fk` FOREIGN KEY (`assigned_to`) REFERENCES `users`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `interviews` ADD CONSTRAINT `interviews_candidate_id_candidates_id_fk` FOREIGN KEY (`candidate_id`) REFERENCES `candidates`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `interviews` ADD CONSTRAINT `interviews_interviewer_id_users_id_fk` FOREIGN KEY (`interviewer_id`) REFERENCES `users`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `job_profiles` ADD CONSTRAINT `job_profiles_department_id_departments_id_fk` FOREIGN KEY (`department_id`) REFERENCES `departments`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `job_profiles` ADD CONSTRAINT `job_profiles_uploaded_by_users_id_fk` FOREIGN KEY (`uploaded_by`) REFERENCES `users`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `stage_events` ADD CONSTRAINT `stage_events_candidate_id_candidates_id_fk` FOREIGN KEY (`candidate_id`) REFERENCES `candidates`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `users` ADD CONSTRAINT `users_department_id_departments_id_fk` FOREIGN KEY (`department_id`) REFERENCES `departments`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX `candidates_vacancy_idx` ON `candidates` (`vacancy_id`);--> statement-breakpoint
CREATE INDEX `candidates_stage_idx` ON `candidates` (`stage`);--> statement-breakpoint
CREATE INDEX `candidates_assigned_idx` ON `candidates` (`assigned_to`);--> statement-breakpoint
CREATE INDEX `interviews_scheduled_idx` ON `interviews` (`scheduled_at`);--> statement-breakpoint
CREATE INDEX `interviews_interviewer_idx` ON `interviews` (`interviewer_id`);--> statement-breakpoint
CREATE INDEX `job_profiles_department_idx` ON `job_profiles` (`department_id`);--> statement-breakpoint
CREATE INDEX `stage_events_candidate_idx` ON `stage_events` (`candidate_id`);