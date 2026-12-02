import type { CmsBlock } from "@/lib/cms/blocks";
import type { DemoProduct, DemoStore } from "@/lib/demo-data";
import { ProductCard } from "@/components/ProductCard";
import { Mail, MapPin, Phone } from "lucide-react";

export function CmsRenderer({
  store,
  products,
}: {
  store: DemoStore;
  products: DemoProduct[];
}) {
  const primary = store.themeConfig?.primaryColor ?? "#090E1A";

  return (
    <div className="space-y-12">
      {store.sections.map((block: CmsBlock) => {
        switch (block.type) {
          case "hero_banner":
            return (
              <section
                key={block.id}
                style={{ backgroundColor: primary }}
                className="rounded-2xl px-6 py-12 text-white sm:px-10 sm:py-16"
              >
                <div className="max-w-2xl">
                  <h2 className="text-2xl font-bold tracking-tight sm:text-4xl">
                    {block.headline}
                  </h2>
                  {block.subheadline && (
                    <p className="mt-3 text-sm text-white/90 sm:text-base">{block.subheadline}</p>
                  )}
                  <a
                    href={block.ctaHref}
                    className="mt-6 inline-block rounded-lg bg-white px-5 py-2.5 text-sm font-semibold text-slate-900 hover:bg-slate-100"
                  >
                    {block.ctaLabel}
                  </a>
                </div>
              </section>
            );

          case "featured_products":
            return (
              <section key={block.id} id="products">
                <div className="mb-5 flex items-center justify-between">
                  <h3 className="text-xl font-bold text-slate-900">{block.title}</h3>
                  <span className="text-xs text-slate-500">
                    {products.length} products available
                  </span>
                </div>
                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
                  {products.slice(0, block.limit).map((product) => (
                    <ProductCard key={product.id} product={product} />
                  ))}
                </div>
              </section>
            );

          case "rich_text_about":
            return (
              <section
                key={block.id}
                className="rounded-2xl border border-slate-200 bg-slate-50 p-6 sm:p-8"
              >
                <h3 className="text-lg font-bold text-slate-900">{block.title}</h3>
                <p className="mt-2 max-w-3xl text-sm leading-relaxed text-slate-600">
                  {block.body}
                </p>
              </section>
            );

          case "contact_info":
            return (
              <section
                key={block.id}
                className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8"
              >
                <h3 className="text-lg font-bold text-slate-900">Store Contact & Location</h3>
                <div className="mt-4 grid gap-4 sm:grid-cols-3 text-sm text-slate-600">
                  {block.email && (
                    <div className="flex items-center gap-2">
                      <Mail className="h-4 w-4 text-teal-700" />
                      <span>{block.email}</span>
                    </div>
                  )}
                  {block.phone && (
                    <div className="flex items-center gap-2">
                      <Phone className="h-4 w-4 text-teal-700" />
                      <span>{block.phone}</span>
                    </div>
                  )}
                  {block.location && (
                    <div className="flex items-center gap-2">
                      <MapPin className="h-4 w-4 text-teal-700" />
                      <span>{block.location}</span>
                    </div>
                  )}
                </div>
              </section>
            );

          case "custom_faq":
            return (
              <section key={block.id} className="space-y-4">
                <h3 className="text-lg font-bold text-slate-900">{block.title}</h3>
                <div className="grid gap-3 sm:grid-cols-2">
                  {block.items.map((item, idx) => (
                    <div
                      key={idx}
                      className="rounded-xl border border-slate-200 bg-white p-4"
                    >
                      <p className="text-sm font-semibold text-slate-900">{item.question}</p>
                      <p className="mt-1 text-xs leading-relaxed text-slate-600">{item.answer}</p>
                    </div>
                  ))}
                </div>
              </section>
            );

          default:
            return null;
        }
      })}
    </div>
  );
}
