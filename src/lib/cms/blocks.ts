import { z } from "zod";

export const heroBannerBlockSchema = z.object({
  id: z.string(),
  type: z.literal("hero_banner"),
  headline: z.string().min(1).max(120),
  subheadline: z.string().max(240).optional(),
  ctaLabel: z.string().max(40).default("Shop Now"),
  ctaHref: z.string().default("#products"),
  imageUrl: z.string().optional(),
});

export const featuredProductsBlockSchema = z.object({
  id: z.string(),
  type: z.literal("featured_products"),
  title: z.string().min(1).max(80).default("Featured Products"),
  limit: z.number().int().min(1).max(24).default(8),
});

export const richTextAboutBlockSchema = z.object({
  id: z.string(),
  type: z.literal("rich_text_about"),
  title: z.string().min(1).max(80).default("About Our Store"),
  body: z.string().min(1).max(2000),
});

export const contactInfoBlockSchema = z.object({
  id: z.string(),
  type: z.literal("contact_info"),
  email: z.string().email().optional(),
  phone: z.string().max(30).optional(),
  location: z.string().max(120).optional(),
  whatsapp: z.string().max(30).optional(),
});

export const customFaqBlockSchema = z.object({
  id: z.string(),
  type: z.literal("custom_faq"),
  title: z.string().default("Frequently Asked Questions"),
  items: z
    .array(
      z.object({
        question: z.string().min(1).max(200),
        answer: z.string().min(1).max(600),
      })
    )
    .max(10),
});

export const cmsBlockSchema = z.discriminatedUnion("type", [
  heroBannerBlockSchema,
  featuredProductsBlockSchema,
  richTextAboutBlockSchema,
  contactInfoBlockSchema,
  customFaqBlockSchema,
]);

export const storeSectionsSchema = z.array(cmsBlockSchema).max(12);

export type CmsBlock = z.infer<typeof cmsBlockSchema>;
