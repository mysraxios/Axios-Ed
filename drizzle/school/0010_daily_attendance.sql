CREATE TABLE `daily_attendance` (
	`id` text PRIMARY KEY NOT NULL,
	`student_enrollment_id` text NOT NULL,
	`date` text NOT NULL,
	`status` text NOT NULL,
	`note` text,
	`recorded_by` text NOT NULL,
	`recorded_at` text NOT NULL,
	`updated_by` text,
	`updated_at` text,
	FOREIGN KEY (`student_enrollment_id`) REFERENCES `student_enrollments`(`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "daily_attendance_status_check" CHECK("daily_attendance"."status" IN ('present', 'absent', 'late', 'excused'))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `daily_attendance_enrollment_date_unique` ON `daily_attendance` (`student_enrollment_id`,`date`);
--> statement-breakpoint
CREATE INDEX `daily_attendance_date_idx` ON `daily_attendance` (`date`);
