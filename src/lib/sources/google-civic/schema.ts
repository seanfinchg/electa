import { z } from "zod";

// The parts of the Civic Information API `voterinfo` response Electa uses, as documented at
// https://developers.google.com/civic-information/docs/v2/elections/voterInfoQuery
const AddressSchema = z.object({
  locationName: z.string().optional(),
  line1: z.string().optional(),
  line2: z.string().optional(),
  line3: z.string().optional(),
  city: z.string().optional(),
  state: z.string().optional(),
  zip: z.string().optional(),
});

const PlaceSchema = z.object({
  address: AddressSchema.optional(),
  name: z.string().optional(),
  pollingHours: z.string().optional(),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
});

export const VoterInfoSchema = z.object({
  election: z.object({ id: z.string(), name: z.string(), electionDay: z.string() }).optional(),
  pollingLocations: z.array(PlaceSchema).optional(),
  earlyVoteSites: z.array(PlaceSchema).optional(),
  dropOffLocations: z.array(PlaceSchema).optional(),
});

export type VoterInfoResponse = z.infer<typeof VoterInfoSchema>;
