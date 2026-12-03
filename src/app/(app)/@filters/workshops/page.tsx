import { WorkshopFilterPanel } from "../../workshops/WorkshopFilterPanel";
import type { RawParams } from "../../workshops/params";

/**
 * The Workshops page's filters, shown in the left sidebar (a "parallel route":
 * the sidebar's @filters slot is filled only on /workshops).
 */
export default async function WorkshopFiltersSlot({ searchParams }: { searchParams: Promise<RawParams> }) {
  return <WorkshopFilterPanel raw={await searchParams} />;
}
