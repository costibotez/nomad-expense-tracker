ALTER TABLE "expenses" ALTER COLUMN "rate" SET DATA TYPE numeric(28, 12);--> statement-breakpoint
ALTER TABLE "expenses" ALTER COLUMN "amount_eur" SET DATA TYPE numeric(16, 2);--> statement-breakpoint
ALTER TABLE "vouchers" ALTER COLUMN "rate" SET DATA TYPE numeric(28, 12);--> statement-breakpoint
ALTER TABLE "settings" ADD COLUMN "home_currency" text DEFAULT 'EUR' NOT NULL;