import { notFound, redirect } from "next/navigation";

import { isShiftOffice, SHIFT_OFFICES } from "@/app/shifts/[office]/[year]/shift-view.ts";
import { HistoryUnavailable } from "@/app/shifts/HistoryUnavailable.tsx";
import { officeHistory } from "@/lib/history/load.ts";
import { shiftYears } from "@/lib/history/shift.ts";

type Params = { office: string };

export const generateStaticParams = () => SHIFT_OFFICES.map((office) => ({ office }));

// An office opens on its latest election with a comparison.
const OfficeShiftsIndex = async ({ params }: { params: Promise<Params> }) => {
  const { office } = await params;
  if (!isShiftOffice(office)) notFound();
  const history = await officeHistory(office);
  if (!history.ok) return <HistoryUnavailable office={office} reason={history.reason} />;
  const [latest] = shiftYears(history.seats, office);
  if (latest === undefined) notFound();
  return redirect(`/shifts/${office}/${latest}`);
};

export default OfficeShiftsIndex;
