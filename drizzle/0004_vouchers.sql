CREATE TABLE "vouchers" (
	"id" serial PRIMARY KEY NOT NULL,
	"issuer" text NOT NULL,
	"currency" text NOT NULL,
	"amount" numeric(16, 2) NOT NULL,
	"rate" numeric(20, 8) NOT NULL,
	"issued_on" date NOT NULL,
	"expires_on" date,
	"note" text DEFAULT '' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "expenses" ADD COLUMN "kind" text DEFAULT 'expense' NOT NULL;--> statement-breakpoint
ALTER TABLE "expenses" ADD COLUMN "voucher_id" integer;--> statement-breakpoint
ALTER TABLE "expenses" ADD COLUMN "voucher_amount" numeric(16, 2);--> statement-breakpoint
ALTER TABLE "expenses" ADD CONSTRAINT "expenses_voucher_id_vouchers_id_fk" FOREIGN KEY ("voucher_id") REFERENCES "public"."vouchers"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "expenses_voucher_idx" ON "expenses" USING btree ("voucher_id");