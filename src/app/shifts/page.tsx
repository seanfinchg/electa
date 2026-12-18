import { redirect } from "next/navigation";

// /shifts opens the Senate view, which has the longest history; each office has its own URL.
const ShiftsIndex = () => redirect("/shifts/senate");

export default ShiftsIndex;
