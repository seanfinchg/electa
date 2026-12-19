// CivicDuty (A-6, D-37) is an independent site, not an official election source, so it is shown
// apart from the official links and labelled as a related tool. It covers Georgia only, so the
// vote pages link it for Georgia alone. The description follows the site's own summary.
export type RelatedTool = {
  name: string;
  url: string;
  description: string;
  states: readonly string[];
};

export const CIVIC_DUTY: RelatedTool = {
  name: "CivicDuty",
  url: "https://civicduty.app",
  description:
    "Follow Georgia legislative bills, local government decisions and how elected officials vote.",
  states: ["GA"],
};

export const relatedToolsFor = (postal: string): readonly RelatedTool[] =>
  [CIVIC_DUTY].filter((tool) => tool.states.includes(postal));
