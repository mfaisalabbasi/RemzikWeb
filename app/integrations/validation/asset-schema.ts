import { z } from "zod";

const numericPositiveSchema = z.preprocess(
  (val) => (typeof val === "string" ? val.trim() : val),
  z
    .union([z.string(), z.number()])
    .refine(
      (v) =>
        String(v).length > 0 && Number.isFinite(Number(v)) && Number(v) > 0,
      {
        message: "Must be a positive number",
      },
    ),
);

const numericNonNegativeSchema = z.preprocess(
  (val) => (typeof val === "string" ? val.trim() : val),
  z
    .union([z.string(), z.number()])
    .refine(
      (v) =>
        String(v).length > 0 && Number.isFinite(Number(v)) && Number(v) >= 0,
      {
        message: "Must be zero or greater",
      },
    ),
);

export const assetSchema = z.object({
  title: z.string().trim().min(3, "Title must be at least 3 characters"),
  type: z.enum(["RESIDENTIAL", "COMMERCIAL", "INDUSTRIAL"]),
  description: z
    .string()
    .trim()
    .min(10, "Description must be at least 10 characters"),
  totalValue: numericPositiveSchema,
  location: z.string().trim().min(3, "Location must be at least 3 characters"),
  rentalIncome: numericNonNegativeSchema,
  assetSize: numericPositiveSchema,
  galleryImages: z.any().optional(),
  legalDocuments: z.any().optional(),
  financialDocuments: z.any().optional(),
  otherDocuments: z.any().optional(),
});
