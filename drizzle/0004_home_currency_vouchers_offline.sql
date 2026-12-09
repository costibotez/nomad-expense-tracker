-- Safe to run on a database that already has the columns and the vouchers table:
-- previews built before accounts arrived applied an earlier version of these changes.
CREATE TABLE IF NOT EXISTS "vouchers" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" integer NOT NULL,
	"issuer" text NOT NULL,
	"currency" text NOT NULL,
	"amount" numeric(16, 2) NOT NULL,
	"rate" numeric(28, 12) NOT NULL,
	"issued_on" date NOT NULL,
	"expires_on" date,
	"note" text DEFAULT '' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
-- Vouchers made before accounts belong to user 1, the owner, like every other row did.
ALTER TABLE "vouchers" ADD COLUMN IF NOT EXISTS "user_id" integer DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE "vouchers" ALTER COLUMN "user_id" DROP DEFAULT;--> statement-breakpoint
ALTER TABLE "vouchers" ALTER COLUMN "rate" SET DATA TYPE numeric(28, 12);--> statement-breakpoint
ALTER TABLE "expenses" ALTER COLUMN "rate" SET DATA TYPE numeric(28, 12);--> statement-breakpoint
ALTER TABLE "expenses" ALTER COLUMN "amount_eur" SET DATA TYPE numeric(16, 2);--> statement-breakpoint
ALTER TABLE "expenses" ADD COLUMN IF NOT EXISTS "kind" text DEFAULT 'expense' NOT NULL;--> statement-breakpoint
ALTER TABLE "expenses" ADD COLUMN IF NOT EXISTS "voucher_id" integer;--> statement-breakpoint
ALTER TABLE "expenses" ADD COLUMN IF NOT EXISTS "voucher_amount" numeric(16, 2);--> statement-breakpoint
ALTER TABLE "expenses" ADD COLUMN IF NOT EXISTS "client_id" text;--> statement-breakpoint
-- The earlier version made a client id unique across everyone. It is now unique per user.
ALTER TABLE "expenses" DROP CONSTRAINT IF EXISTS "expenses_client_id_unique";--> statement-breakpoint
ALTER TABLE "settings" ADD COLUMN IF NOT EXISTS "home_currency" text DEFAULT 'EUR' NOT NULL;--> statement-breakpoint
ALTER TABLE "vouchers" DROP CONSTRAINT IF EXISTS "vouchers_user_id_users_id_fk";--> statement-breakpoint
ALTER TABLE "vouchers" ADD CONSTRAINT "vouchers_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "vouchers_user_idx" ON "vouchers" USING btree ("user_id");--> statement-breakpoint
ALTER TABLE "expenses" DROP CONSTRAINT IF EXISTS "expenses_voucher_id_vouchers_id_fk";--> statement-breakpoint
ALTER TABLE "expenses" ADD CONSTRAINT "expenses_voucher_id_vouchers_id_fk" FOREIGN KEY ("voucher_id") REFERENCES "public"."vouchers"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "expenses_voucher_idx" ON "expenses" USING btree ("voucher_id");--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "expenses_user_client_idx" ON "expenses" USING btree ("user_id","client_id");
