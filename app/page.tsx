import { getDateRange } from "@/lib/db";
import DashboardClient from "@/components/DashboardClient";

export default function HomePage() {
  const dateRange = getDateRange();
  return <DashboardClient initialDateRange={dateRange} />;
}

