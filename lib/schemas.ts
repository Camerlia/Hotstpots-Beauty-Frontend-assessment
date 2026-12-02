import { z } from "zod";

export const categorySchema = z.object({ id: z.string(), name: z.string(), slug: z.string().optional(), imageUrl: z.string().nullish() });
export const serviceSchema = z.object({
  id: z.string(), name: z.string(), slug: z.string().optional(), price: z.number(),
  provider: z.object({ id: z.string(), name: z.string() }),
  imageUrls: z.array(z.string()).default([]),
  category: categorySchema.nullish(),
});
const paginationSchema = z.object({ total: z.number(), page: z.number(), totalPages: z.number(), isFirst: z.boolean(), isLast: z.boolean() });
export const pageOf = <T extends z.ZodTypeAny>(item: T) => z.object({ data: z.array(item), pagination: paginationSchema });
export const calendarSchema = z.object({ calendar: z.array(z.object({ date: z.string(), status: z.string() })) });
export const slotsSchema = z.object({ slots: z.array(z.object({ start: z.string(), end: z.string() })) });
export const bookingSchema = z.object({ id: z.string(), providerId: z.string(), serviceId: z.string(), startsAt: z.string() });


export const bookingFormSchema = z.object({
  email: z.string().trim().min(1, "Enter your email address").max(254, "That email is too long").email("Enter a valid email address, like name@example.com"),
  startsAt: z.string().min(1, "Select a date and time first"),
});


const optionalPrice = z.string().trim()
  .transform((v) => (v === "" ? undefined : Number(v)))
  .pipe(z.number({ invalid_type_error: "Enter a number" }).min(0, "Prices can’t be negative").optional());
export const priceFilterSchema = z
  .object({ min: optionalPrice, max: optionalPrice })
  .refine((v) => v.min === undefined || v.max === undefined || v.min <= v.max, { message: "Minimum must be lower than maximum", path: ["max"] });

export type Category = z.infer<typeof categorySchema>;
export type Service = z.infer<typeof serviceSchema>;
export type Slot = z.infer<typeof slotsSchema>["slots"][number];
export type Booking = z.infer<typeof bookingSchema>;
