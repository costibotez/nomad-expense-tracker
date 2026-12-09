import { NextResponse } from "next/server";
import { ACCOUNTS } from "@/lib/auth";
import { getOffer } from "@/lib/offer";

/**
 * The current price and founder spots, for the NomadWealth site to show the
 * same numbers as this one. Public and holds nothing about any account.
 */
export async function GET() {
  const offer = await getOffer();
  const selling = ACCOUNTS && offer.buyUrl !== null;
  return NextResponse.json(
    { selling, price: offer.price, fullPrice: offer.fullPrice, spots: offer.spots },
    {
      headers: {
        "cache-control": "public, max-age=60, s-maxage=300, stale-while-revalidate=600",
        "access-control-allow-origin": "*",
      },
    },
  );
}
