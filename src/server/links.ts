import { z } from "zod";

/** A web link that must be a full http(s) address. Shared by templates and feedback links. */
export const webLink = (label: string) =>
  z
    .string()
    .trim()
    .min(1, `Paste the ${label}.`)
    .max(2000, `The ${label} is too long.`)
    .refine((s) => /^https?:\/\/\S+$/i.test(s), {
      message: `The ${label} must be a full web address starting with https://`,
    });
