import { z } from "zod";
import { INTEREST_KEYS, SOURCE_KEYS, STAGE_KEYS } from "./core.mjs";

/** Who a campaign goes to. Empty fields mean "any". */
export const audienceSchema = z.object({
  interest: z.enum(INTEREST_KEYS).nullable().optional(),
  source: z.enum(SOURCE_KEYS).nullable().optional(),
  stages: z.array(z.enum(STAGE_KEYS)).max(7).optional(),
  created_within_days: z.number().int().min(1).max(3650).nullable().optional(),
});
