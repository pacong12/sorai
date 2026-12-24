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
