CREATE TABLE "vouchers" (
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
ALTER TABLE "expenses" ALTER COLUMN "rate" SET DATA TYPE numeric(28, 12);--> statement-breakpoint
ALTER TABLE "expenses" ALTER COLUMN "amount_eur" SET DATA TYPE numeric(16, 2);--> statement-breakpoint
ALTER TABLE "expenses" ADD COLUMN "kind" text DEFAULT 'expense' NOT NULL;--> statement-breakpoint
ALTER TABLE "expenses" ADD COLUMN "voucher_id" integer;--> statement-breakpoint
ALTER TABLE "expenses" ADD COLUMN "voucher_amount" numeric(16, 2);--> statement-breakpoint
ALTER TABLE "expenses" ADD COLUMN "client_id" text;--> statement-breakpoint
ALTER TABLE "settings" ADD COLUMN "home_currency" text DEFAULT 'EUR' NOT NULL;--> statement-breakpoint
ALTER TABLE "vouchers" ADD CONSTRAINT "vouchers_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "vouchers_user_idx" ON "vouchers" USING btree ("user_id");--> statement-breakpoint
ALTER TABLE "expenses" ADD CONSTRAINT "expenses_voucher_id_vouchers_id_fk" FOREIGN KEY ("voucher_id") REFERENCES "public"."vouchers"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "expenses_voucher_idx" ON "expenses" USING btree ("voucher_id");--> statement-breakpoint
CREATE UNIQUE INDEX "expenses_user_client_idx" ON "expenses" USING btree ("user_id","client_id");