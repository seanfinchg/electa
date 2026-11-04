import { redirect } from "next/navigation";

// /map opens the Senate map; each office has its own URL.
const MapIndex = () => redirect("/map/senate");

export default MapIndex;
