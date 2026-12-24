import { z } from "zod";

export const requiredText = (max: number) => z.string().trim().min(1).max(max);

/** Empty input becomes null so optional columns store NULL, not "". */
export const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .transform((value) => (value ? value : null));

export const optionalInt = (min: number, max: number) =>
  z
    .string()
    .trim()
    .optional()
    .transform((value, ctx) => {
      if (!value) return null;
      const parsed = Number(value);
      if (!Number.isInteger(parsed) || parsed < min || parsed > max) {
        ctx.addIssue({ code: "custom", message: "out_of_range" });
        return z.NEVER;
      }
      return parsed;
    });

export const checkbox = z
  .string()
  .optional()
  .transform((value) => value === "on");
