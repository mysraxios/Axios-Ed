CREATE TABLE `finance_settings` (
    `id` text PRIMARY KEY NOT NULL DEFAULT 'default',
    `currency_code` text DEFAULT 'SDG' NOT NULL,
    `currency_scale` integer DEFAULT 2 NOT NULL,
    `invoice_prefix` text DEFAULT 'INV' NOT NULL,
    `receipt_prefix` text DEFAULT 'RCT' NOT NULL,
    `updated_at` text NOT NULL,
    `updated_by_user_id` text NOT NULL,
    CONSTRAINT `finance_currency_scale_check` CHECK (`currency_scale` BETWEEN 0 AND 4)
);
--> statement-breakpoint
CREATE TABLE `fee_categories` (
    `id` text PRIMARY KEY NOT NULL,
    `name` text NOT NULL,
    `description` text,
    `is_active` integer DEFAULT true NOT NULL,
    `created_at` text NOT NULL,
    `created_by_user_id` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `fee_categories_name_unique` ON `fee_categories` (`name`);
--> statement-breakpoint
CREATE TABLE `fee_structures` (
    `id` text PRIMARY KEY NOT NULL,
    `academic_year_id` text NOT NULL,
    `class_id` text,
    `category_id` text NOT NULL,
    `name` text NOT NULL,
    `amount` integer NOT NULL,
    `frequency` text DEFAULT 'one_time' NOT NULL,
    `term` text,
    `due_date` text,
    `is_active` integer DEFAULT true NOT NULL,
    `created_at` text NOT NULL,
    `created_by_user_id` text NOT NULL,
    FOREIGN KEY (`academic_year_id`) REFERENCES `academic_years`(`id`) ON UPDATE no action ON DELETE no action,
    FOREIGN KEY (`class_id`) REFERENCES `school_classes`(`id`) ON UPDATE no action ON DELETE no action,
    FOREIGN KEY (`category_id`) REFERENCES `fee_categories`(`id`) ON UPDATE no action ON DELETE no action,
    CONSTRAINT `fee_structure_amount_positive` CHECK (`amount` > 0),
    CONSTRAINT `fee_structure_frequency_check` CHECK (`frequency` IN ('one_time','term','monthly','yearly'))
);
--> statement-breakpoint
CREATE INDEX `fee_structures_year_class_idx` ON `fee_structures` (`academic_year_id`,`class_id`);
--> statement-breakpoint
CREATE TABLE `student_invoices` (
    `id` text PRIMARY KEY NOT NULL,
    `invoice_number` text NOT NULL,
    `enrollment_id` text NOT NULL,
    `academic_year_id` text NOT NULL,
    `fee_structure_id` text,
    `issue_date` text NOT NULL,
    `due_date` text,
    `status` text DEFAULT 'draft' NOT NULL,
    `subtotal` integer NOT NULL,
    `discount_total` integer DEFAULT 0 NOT NULL,
    `total` integer NOT NULL,
    `currency_code` text NOT NULL,
    `notes` text,
    `created_at` text NOT NULL,
    `created_by_user_id` text NOT NULL,
    `issued_at` text,
    `voided_at` text,
    `voided_by_user_id` text,
    `void_reason` text,
    FOREIGN KEY (`enrollment_id`) REFERENCES `student_enrollments`(`id`) ON UPDATE no action ON DELETE no action,
    FOREIGN KEY (`academic_year_id`) REFERENCES `academic_years`(`id`) ON UPDATE no action ON DELETE no action,
    FOREIGN KEY (`fee_structure_id`) REFERENCES `fee_structures`(`id`) ON UPDATE no action ON DELETE no action,
    CONSTRAINT `student_invoice_amounts_check` CHECK (`subtotal` >= 0 AND `discount_total` >= 0 AND `total` >= 0 AND `discount_total` <= `subtotal` AND `total` = `subtotal` - `discount_total`),
    CONSTRAINT `student_invoice_status_check` CHECK (`status` IN ('draft','issued','void'))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `student_invoices_invoice_number_unique` ON `student_invoices` (`invoice_number`);
--> statement-breakpoint
CREATE UNIQUE INDEX `student_invoice_fee_enrollment_unique` ON `student_invoices` (`fee_structure_id`,`enrollment_id`);
--> statement-breakpoint
CREATE INDEX `student_invoices_enrollment_idx` ON `student_invoices` (`enrollment_id`,`academic_year_id`);
--> statement-breakpoint
CREATE INDEX `student_invoices_status_due_idx` ON `student_invoices` (`status`,`due_date`);
--> statement-breakpoint
CREATE TABLE `student_invoice_items` (
    `id` text PRIMARY KEY NOT NULL,
    `invoice_id` text NOT NULL,
    `category_id` text,
    `description` text NOT NULL,
    `quantity` integer DEFAULT 1 NOT NULL,
    `unit_amount` integer NOT NULL,
    `discount_amount` integer DEFAULT 0 NOT NULL,
    `line_total` integer NOT NULL,
    FOREIGN KEY (`invoice_id`) REFERENCES `student_invoices`(`id`) ON UPDATE no action ON DELETE cascade,
    FOREIGN KEY (`category_id`) REFERENCES `fee_categories`(`id`) ON UPDATE no action ON DELETE set null,
    CONSTRAINT `student_invoice_item_amounts_check` CHECK (`quantity` > 0 AND `unit_amount` >= 0 AND `discount_amount` >= 0 AND `line_total` >= 0 AND `discount_amount` <= (`quantity` * `unit_amount`) AND `line_total` = (`quantity` * `unit_amount`) - `discount_amount`)
);
--> statement-breakpoint
CREATE INDEX `student_invoice_items_invoice_idx` ON `student_invoice_items` (`invoice_id`);
--> statement-breakpoint
CREATE TABLE `financial_accounts` (
    `id` text PRIMARY KEY NOT NULL,
    `name` text NOT NULL,
    `account_type` text NOT NULL,
    `opening_balance` integer DEFAULT 0 NOT NULL,
    `is_active` integer DEFAULT true NOT NULL,
    `created_at` text NOT NULL,
    `created_by_user_id` text NOT NULL,
    CONSTRAINT `financial_account_type_check` CHECK (`account_type` IN ('cash','bank','mobile_wallet')),
    CONSTRAINT `financial_account_opening_balance_check` CHECK (`opening_balance` >= 0)
);
--> statement-breakpoint
CREATE TABLE `student_payments` (
    `id` text PRIMARY KEY NOT NULL,
    `receipt_number` text NOT NULL,
    `enrollment_id` text NOT NULL,
    `amount` integer NOT NULL,
    `paid_at` text NOT NULL,
    `payment_method` text NOT NULL,
    `account_id` text NOT NULL,
    `reference` text,
    `status` text DEFAULT 'posted' NOT NULL,
    `notes` text,
    `created_at` text NOT NULL,
    `created_by_user_id` text NOT NULL,
    `voided_at` text,
    `voided_by_user_id` text,
    `void_reason` text,
    FOREIGN KEY (`enrollment_id`) REFERENCES `student_enrollments`(`id`) ON UPDATE no action ON DELETE no action,
    FOREIGN KEY (`account_id`) REFERENCES `financial_accounts`(`id`) ON UPDATE no action ON DELETE no action,
    CONSTRAINT `student_payment_amount_positive` CHECK (`amount` > 0),
    CONSTRAINT `student_payment_status_check` CHECK (`status` IN ('posted','void'))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `student_payments_receipt_number_unique` ON `student_payments` (`receipt_number`);
--> statement-breakpoint
CREATE INDEX `student_payments_enrollment_date_idx` ON `student_payments` (`enrollment_id`,`paid_at`);
--> statement-breakpoint
CREATE TABLE `payment_allocations` (
    `id` text PRIMARY KEY NOT NULL,
    `payment_id` text NOT NULL,
    `invoice_id` text NOT NULL,
    `amount` integer NOT NULL,
    FOREIGN KEY (`payment_id`) REFERENCES `student_payments`(`id`) ON UPDATE no action ON DELETE no action,
    FOREIGN KEY (`invoice_id`) REFERENCES `student_invoices`(`id`) ON UPDATE no action ON DELETE no action,
    CONSTRAINT `payment_allocation_amount_positive` CHECK (`amount` > 0)
);
--> statement-breakpoint
CREATE UNIQUE INDEX `payment_allocation_payment_invoice_unique` ON `payment_allocations` (`payment_id`,`invoice_id`);
--> statement-breakpoint
CREATE INDEX `payment_allocations_invoice_idx` ON `payment_allocations` (`invoice_id`);
--> statement-breakpoint
CREATE TABLE `staff_salary_structures` (
    `id` text PRIMARY KEY NOT NULL,
    `staff_user_id` text NOT NULL,
    `effective_from` text NOT NULL,
    `effective_to` text,
    `basic_salary` integer NOT NULL,
    `currency_code` text NOT NULL,
    `is_active` integer DEFAULT true NOT NULL,
    `notes` text,
    `created_at` text NOT NULL,
    `created_by_user_id` text NOT NULL,
    FOREIGN KEY (`staff_user_id`) REFERENCES `staff_profiles`(`user_id`) ON UPDATE no action ON DELETE no action,
    CONSTRAINT `staff_salary_basic_positive` CHECK (`basic_salary` >= 0)
);
--> statement-breakpoint
CREATE INDEX `staff_salary_staff_effective_idx` ON `staff_salary_structures` (`staff_user_id`,`effective_from`,`effective_to`);
--> statement-breakpoint
CREATE TABLE `staff_salary_components` (
    `id` text PRIMARY KEY NOT NULL,
    `salary_structure_id` text NOT NULL,
    `component_type` text NOT NULL,
    `name` text NOT NULL,
    `amount` integer NOT NULL,
    FOREIGN KEY (`salary_structure_id`) REFERENCES `staff_salary_structures`(`id`) ON UPDATE no action ON DELETE cascade,
    CONSTRAINT `staff_salary_component_type_check` CHECK (`component_type` IN ('allowance','deduction')),
    CONSTRAINT `staff_salary_component_amount_positive` CHECK (`amount` >= 0)
);
--> statement-breakpoint
CREATE INDEX `staff_salary_components_structure_idx` ON `staff_salary_components` (`salary_structure_id`);
--> statement-breakpoint
CREATE TABLE `payroll_periods` (
    `id` text PRIMARY KEY NOT NULL,
    `period_year` integer NOT NULL,
    `period_month` integer NOT NULL,
    `status` text DEFAULT 'draft' NOT NULL,
    `created_at` text NOT NULL,
    `created_by_user_id` text NOT NULL,
    `approved_at` text,
    `approved_by_user_id` text,
    `closed_at` text,
    `closed_by_user_id` text,
    CONSTRAINT `payroll_period_month_check` CHECK (`period_month` BETWEEN 1 AND 12),
    CONSTRAINT `payroll_period_year_check` CHECK (`period_year` BETWEEN 2000 AND 2200),
    CONSTRAINT `payroll_period_status_check` CHECK (`status` IN ('draft','approved','closed'))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `payroll_period_year_month_unique` ON `payroll_periods` (`period_year`,`period_month`);
--> statement-breakpoint
CREATE TABLE `payroll_items` (
    `id` text PRIMARY KEY NOT NULL,
    `period_id` text NOT NULL,
    `staff_user_id` text NOT NULL,
    `basic_salary` integer NOT NULL,
    `allowances_total` integer DEFAULT 0 NOT NULL,
    `deductions_total` integer DEFAULT 0 NOT NULL,
    `advance_deduction` integer DEFAULT 0 NOT NULL,
    `net_salary` integer NOT NULL,
    `currency_code` text NOT NULL,
    `components_snapshot` text DEFAULT '[]' NOT NULL,
    `status` text DEFAULT 'draft' NOT NULL,
    `created_at` text NOT NULL,
    FOREIGN KEY (`period_id`) REFERENCES `payroll_periods`(`id`) ON UPDATE no action ON DELETE cascade,
    FOREIGN KEY (`staff_user_id`) REFERENCES `staff_profiles`(`user_id`) ON UPDATE no action ON DELETE no action,
    CONSTRAINT `payroll_item_amounts_check` CHECK (`basic_salary` >= 0 AND `allowances_total` >= 0 AND `deductions_total` >= 0 AND `advance_deduction` >= 0 AND `net_salary` >= 0 AND `net_salary` = `basic_salary` + `allowances_total` - `deductions_total` - `advance_deduction`),
    CONSTRAINT `payroll_item_status_check` CHECK (`status` IN ('draft','approved'))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `payroll_period_staff_unique` ON `payroll_items` (`period_id`,`staff_user_id`);
--> statement-breakpoint
CREATE TABLE `payroll_payments` (
    `id` text PRIMARY KEY NOT NULL,
    `payroll_item_id` text NOT NULL,
    `amount` integer NOT NULL,
    `paid_at` text NOT NULL,
    `payment_method` text NOT NULL,
    `account_id` text NOT NULL,
    `reference` text,
    `status` text DEFAULT 'posted' NOT NULL,
    `created_at` text NOT NULL,
    `created_by_user_id` text NOT NULL,
    `voided_at` text,
    `voided_by_user_id` text,
    `void_reason` text,
    FOREIGN KEY (`payroll_item_id`) REFERENCES `payroll_items`(`id`) ON UPDATE no action ON DELETE no action,
    FOREIGN KEY (`account_id`) REFERENCES `financial_accounts`(`id`) ON UPDATE no action ON DELETE no action,
    CONSTRAINT `payroll_payment_amount_positive` CHECK (`amount` > 0),
    CONSTRAINT `payroll_payment_status_check` CHECK (`status` IN ('posted','void'))
);
--> statement-breakpoint
CREATE INDEX `payroll_payments_item_date_idx` ON `payroll_payments` (`payroll_item_id`,`paid_at`);
--> statement-breakpoint
CREATE TABLE `payroll_item_adjustments` (
    `id` text PRIMARY KEY NOT NULL,
    `payroll_item_id` text NOT NULL,
    `adjustment_type` text NOT NULL,
    `description` text NOT NULL,
    `amount` integer NOT NULL,
    `created_at` text NOT NULL,
    `created_by_user_id` text NOT NULL,
    FOREIGN KEY (`payroll_item_id`) REFERENCES `payroll_items`(`id`) ON UPDATE no action ON DELETE cascade,
    CONSTRAINT `payroll_item_adjustment_type_check` CHECK (`adjustment_type` IN ('allowance','deduction')),
    CONSTRAINT `payroll_item_adjustment_amount_positive` CHECK (`amount` > 0)
);
--> statement-breakpoint
CREATE INDEX `payroll_item_adjustments_item_idx` ON `payroll_item_adjustments` (`payroll_item_id`);
--> statement-breakpoint
CREATE TABLE `staff_advances` (
    `id` text PRIMARY KEY NOT NULL,
    `staff_user_id` text NOT NULL,
    `amount` integer NOT NULL,
    `issued_at` text NOT NULL,
    `purpose` text,
    `account_id` text NOT NULL,
    `status` text DEFAULT 'open' NOT NULL,
    `created_at` text NOT NULL,
    `created_by_user_id` text NOT NULL,
    FOREIGN KEY (`staff_user_id`) REFERENCES `staff_profiles`(`user_id`) ON UPDATE no action ON DELETE no action,
    FOREIGN KEY (`account_id`) REFERENCES `financial_accounts`(`id`) ON UPDATE no action ON DELETE no action,
    CONSTRAINT `staff_advance_amount_positive` CHECK (`amount` > 0),
    CONSTRAINT `staff_advance_status_check` CHECK (`status` IN ('open','settled','void'))
);
--> statement-breakpoint
CREATE INDEX `staff_advances_staff_status_idx` ON `staff_advances` (`staff_user_id`,`status`);
--> statement-breakpoint
CREATE TABLE `staff_advance_repayments` (
    `id` text PRIMARY KEY NOT NULL,
    `advance_id` text NOT NULL,
    `payroll_item_id` text NOT NULL,
    `amount` integer NOT NULL,
    `created_at` text NOT NULL,
    FOREIGN KEY (`advance_id`) REFERENCES `staff_advances`(`id`) ON UPDATE no action ON DELETE no action,
    FOREIGN KEY (`payroll_item_id`) REFERENCES `payroll_items`(`id`) ON UPDATE no action ON DELETE no action,
    CONSTRAINT `staff_advance_repayment_amount_positive` CHECK (`amount` > 0)
);
--> statement-breakpoint
CREATE UNIQUE INDEX `staff_advance_payroll_item_unique` ON `staff_advance_repayments` (`advance_id`,`payroll_item_id`);
--> statement-breakpoint
CREATE TABLE `expense_categories` (
    `id` text PRIMARY KEY NOT NULL,
    `name` text NOT NULL,
    `is_active` integer DEFAULT true NOT NULL,
    `created_at` text NOT NULL,
    `created_by_user_id` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `expense_categories_name_unique` ON `expense_categories` (`name`);
--> statement-breakpoint
CREATE TABLE `school_expenses` (
    `id` text PRIMARY KEY NOT NULL,
    `category_id` text NOT NULL,
    `description` text NOT NULL,
    `amount` integer NOT NULL,
    `expense_date` text NOT NULL,
    `payment_method` text NOT NULL,
    `account_id` text NOT NULL,
    `reference` text,
    `status` text DEFAULT 'posted' NOT NULL,
    `created_at` text NOT NULL,
    `created_by_user_id` text NOT NULL,
    `voided_at` text,
    `voided_by_user_id` text,
    `void_reason` text,
    FOREIGN KEY (`category_id`) REFERENCES `expense_categories`(`id`) ON UPDATE no action ON DELETE no action,
    FOREIGN KEY (`account_id`) REFERENCES `financial_accounts`(`id`) ON UPDATE no action ON DELETE no action,
    CONSTRAINT `school_expense_amount_positive` CHECK (`amount` > 0),
    CONSTRAINT `school_expense_status_check` CHECK (`status` IN ('posted','void'))
);
--> statement-breakpoint
CREATE INDEX `school_expenses_date_idx` ON `school_expenses` (`expense_date`);
--> statement-breakpoint
CREATE TABLE `other_income` (
    `id` text PRIMARY KEY NOT NULL,
    `title` text NOT NULL,
    `description` text,
    `amount` integer NOT NULL,
    `received_at` text NOT NULL,
    `payment_method` text NOT NULL,
    `account_id` text NOT NULL,
    `reference` text,
    `status` text DEFAULT 'posted' NOT NULL,
    `created_at` text NOT NULL,
    `created_by_user_id` text NOT NULL,
    `voided_at` text,
    `voided_by_user_id` text,
    `void_reason` text,
    FOREIGN KEY (`account_id`) REFERENCES `financial_accounts`(`id`) ON UPDATE no action ON DELETE no action,
    CONSTRAINT `other_income_amount_positive` CHECK (`amount` > 0),
    CONSTRAINT `other_income_status_check` CHECK (`status` IN ('posted','void'))
);
--> statement-breakpoint
CREATE INDEX `other_income_date_idx` ON `other_income` (`received_at`);
--> statement-breakpoint
CREATE TABLE `financial_transactions` (
    `id` text PRIMARY KEY NOT NULL,
    `account_id` text NOT NULL,
    `source_type` text NOT NULL,
    `source_id` text NOT NULL,
    `direction` text NOT NULL,
    `amount` integer NOT NULL,
    `transaction_date` text NOT NULL,
    `payment_method` text NOT NULL,
    `reference` text,
    `status` text DEFAULT 'posted' NOT NULL,
    `reversal_of_id` text,
    `created_at` text NOT NULL,
    `created_by_user_id` text NOT NULL,
    FOREIGN KEY (`account_id`) REFERENCES `financial_accounts`(`id`) ON UPDATE no action ON DELETE no action,
    CONSTRAINT `financial_transaction_direction_check` CHECK (`direction` IN ('inflow','outflow')),
    CONSTRAINT `financial_transaction_amount_positive` CHECK (`amount` > 0),
    CONSTRAINT `financial_transaction_status_check` CHECK (`status` IN ('posted','reversed'))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `financial_transaction_source_unique` ON `financial_transactions` (`source_type`,`source_id`);
--> statement-breakpoint
CREATE UNIQUE INDEX `financial_transaction_reversal_unique` ON `financial_transactions` (`reversal_of_id`);
--> statement-breakpoint
CREATE INDEX `financial_transactions_date_account_idx` ON `financial_transactions` (`transaction_date`,`account_id`);
--> statement-breakpoint
CREATE TABLE `financial_audit_logs` (
    `id` text PRIMARY KEY NOT NULL,
    `entity_type` text NOT NULL,
    `entity_id` text NOT NULL,
    `action` text NOT NULL,
    `details` text,
    `actor_user_id` text NOT NULL,
    `created_at` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `financial_audit_entity_idx` ON `financial_audit_logs` (`entity_type`,`entity_id`);
--> statement-breakpoint
CREATE INDEX `financial_audit_created_idx` ON `financial_audit_logs` (`created_at`);
