import { routes } from "@/lib/routes";
import { DashboardView } from "@/components/dashboard-view";
import { getSettings } from "@/lib/queries";
import { requireUser } from "@/lib/session";

export default async function DashboardPage({ searchParams }: PageProps<"/app/overview">) {
  const params = await searchParams;
  const country = typeof params.country === "string" ? params.country : "";
  const userId = await requireUser();
  const name = (await getSettings(userId))?.name;
  return <DashboardView userId={userId} country={country} basePath={routes.overview} heading={name ? `Hi, ${name}` : "Overview"} />;
}
