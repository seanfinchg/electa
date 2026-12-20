import { redirect } from "next/navigation";

import { PresidentUnavailable } from "@/app/president/PresidentUnavailable.tsx";
import { yearHref } from "@/app/president/president-view.ts";
import { presidentHistory } from "@/lib/history/load.ts";

// Opens on the latest election in the dataset.
const PresidentIndex = async () => {
  const history = await presidentHistory();
  if (!history.ok) return <PresidentUnavailable reason={history.reason} />;
  const [latest] = history.years;
  if (latest === undefined) return <PresidentUnavailable reason="missing" />;
  return redirect(yearHref(latest.year));
};

export default PresidentIndex;
