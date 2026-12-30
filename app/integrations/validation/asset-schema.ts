import { z } from "zod";

const toFiniteNumber = (val: unknown): number => {
  if (typeof val === "number") return val;
  if (typeof val === "string") return Number(val.trim());
  return Number.NaN;
};

const numericPositiveSchema = z
  .union([z.string(), z.number()])
  .refine((val) => {
    const str = typeof val === "string" ? val.trim() : String(val ?? "");
    const num = toFiniteNumber(val);
    return str.length > 0 && Number.isFinite(num) && num > 0;
  }, "Must be a positive number");

const numericNonNegativeSchema = z
  .union([z.string(), z.number()])
  .refine((val) => {
    const str = typeof val === "string" ? val.trim() : String(val ?? "");
    const num = toFiniteNumber(val);
    return str.length > 0 && Number.isFinite(num) && num >= 0;
  }, "Must be zero or greater");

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

export type AssetFormInput = z.input<typeof assetSchema>;
export type AssetFormOutput = z.output<typeof assetSchema>;
