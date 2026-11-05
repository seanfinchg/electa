import { redirect } from "next/navigation";

// Senate polls first: they are the most numerous, and the office tabs lead to the rest.
const PollsPage = () => redirect("/polls/senate");

export default PollsPage;
