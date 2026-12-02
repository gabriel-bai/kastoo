import { eq } from "drizzle-orm";
import { z } from "zod";
import { userProfiles } from "../../db/schema";
import { AppError } from "../../lib/errors";
import { assertActive } from "../auth/authorize";
import type { ServiceContext } from "../platform/context";
import { isLocale } from "../../i18n/config";

export const experienceSchema = z.enum(["talent", "company"]);

export async function getUserProfile(ctx: ServiceContext) {
  const rows = await ctx.db
    .select()
    .from(userProfiles)
    .where(eq(userProfiles.userId, ctx.actor.userId))
    .limit(1);
  return rows[0] ?? null;
}

/** Record the chosen primary experience (ADR-0006). Can be changed later; both may coexist. */
export async function chooseExperience(ctx: ServiceContext, experience: unknown, locale: string) {
  assertActive(ctx.actor);
  const parsed = experienceSchema.safeParse(experience);
  if (!parsed.success) throw new AppError("INVALID_INPUT", "Choose talent or company.");
  await ctx.db
    .insert(userProfiles)
    .values({
      userId: ctx.actor.userId,
      primaryExperience: parsed.data,
      locale: isLocale(locale) ? locale : "fr",
    })
    .onConflictDoUpdate({ target: userProfiles.userId, set: { primaryExperience: parsed.data } });
  return parsed.data;
}
