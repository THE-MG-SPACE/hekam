import ProductImageGallery from '@/components/ProductImageGallery';
import type { Product } from '@/types/site';

function ProductCard({ product }: { product: Product }) {
  return (
    <article
      className={`group overflow-hidden rounded-xl border transition-colors hover:border-cyan-400/70 ${
        product.featured
          ? 'border-cyan-300/50 bg-slate-800/80 shadow-lg shadow-cyan-950/30'
          : 'border-cyan-500/20 bg-slate-800/60'
      }`}
    >
      <ProductImageGallery
        title={product.title}
        image={product.image}
        images={product.images}
        featured={product.featured}
      />
      <div className="p-6">
        <h4 className={`mb-3 text-xl font-bold transition-colors group-hover:text-cyan-400 ${product.featured ? 'text-cyan-300' : 'text-white'}`}>
          {product.title}
        </h4>
        {product.category !== 'General' && (
          <p className="mb-3 text-xs font-bold uppercase tracking-wider text-cyan-300">{product.category}</p>
        )}
        <p className="mb-5 min-h-16 text-sm leading-relaxed text-slate-400">{product.description}</p>
        <div className="flex flex-wrap gap-2">
          {product.tags.map((tag, index) => (
            <span key={`${product.id}-${index}`} className="rounded border border-cyan-500/20 bg-cyan-500/10 px-2 py-1 text-xs text-cyan-300">
              {tag}
            </span>
          ))}
        </div>
      </div>
    </article>
  );
}

export default function Catalog({ products }: { products: Product[] }) {
  const groupedProducts = new Map<string, Product[]>();
  for (const product of products) {
    const group = groupedProducts.get(product.brand) ?? [];
    group.push(product);
    groupedProducts.set(product.brand, group);
  }

  return (
    <section className="bg-slate-900/50 px-6 py-24" id="catalog">
      <div className="mx-auto w-full max-w-7xl">
        <p className="mb-3 text-center text-sm font-bold uppercase tracking-[0.25em] text-cyan-400">Product range</p>
        <h2 className="mb-12 text-center text-4xl font-bold text-white md:text-5xl">
          {products.some((product) => product.featured) ? 'Featured Machinery' : 'Our Machinery'}
        </h2>
        {products.length === 0 ? (
          <p className="rounded-xl border border-cyan-500/20 bg-slate-800/60 p-8 text-center text-slate-300">
            Product details are being updated. Please contact our showroom for assistance.
          </p>
        ) : (
          <div className="space-y-16">
            {[...groupedProducts.entries()].map(([brand, brandProducts]) => {
              const orderedProducts = [...brandProducts].sort((a, b) => Number(b.featured) - Number(a.featured));
              const hasFeatured = brandProducts.some((product) => product.featured);

              return (
                <section
                  key={brand}
                  className={hasFeatured
                    ? 'rounded-2xl border border-cyan-400/30 bg-gradient-to-br from-cyan-500/10 to-slate-900/70 p-6 md:p-8'
                    : ''}
                >
                  <div className="mb-8">
                    {hasFeatured && (
                      <p className="mb-2 text-sm font-bold uppercase tracking-[0.2em] text-cyan-300">Featured brand</p>
                    )}
                    <h3 className="text-3xl font-black text-white md:text-4xl">{brand} Machines</h3>
                  </div>
                  <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
                    {orderedProducts.map((product) => (
                      <ProductCard key={product.id} product={product} />
                    ))}
                  </div>
                </section>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
