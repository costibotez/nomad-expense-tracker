ALTER TABLE "expenses" ADD COLUMN "deposit_amount" numeric(16, 2);--> statement-breakpoint
ALTER TABLE "expenses" ADD COLUMN "deposit_due_on" date;--> statement-breakpoint
ALTER TABLE "expenses" ADD COLUMN "deposit_returned_on" date;