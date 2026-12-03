import { useState } from "react";
import type { ReactElement } from "react";
import { Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { ChevronRight, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AddToCartButton } from "@/components/store/cart";
import { productQuery } from "@/lib/catalog.functions";
import { copy, formatPrice, productTitle, productDescription } from "@/lib/store";
import type { GalleryImage, Locale } from "@/lib/store";

export function ProductPage({ locale, slug }: { locale: Locale; slug: string }): ReactElement {
  const { data: product } = useSuspenseQuery(productQuery(slug));
  const text = copy[locale];
  return (
    <div className="cet-container">
      <div className="cet-breadcrumb">
        <Link to="/$locale" params={{ locale }}>
          {text.home}
        </Link>
        <ChevronRight size={12} />
        <Link to="/$locale/products" params={{ locale }}>
          {text.products}
        </Link>
        <ChevronRight size={12} />
        <span>{productTitle(product, locale)}</span>
      </div>
      <section className="cet-detail">
        <ProductImages
          main={product.image}
          gallery={product.gallery ?? []}
          alt={productTitle(product, locale)}
        />
        <div>
          <p className="cet-eyebrow">{product.brand}</p>
          <h1>{productTitle(product, locale)}</h1>
          <p className="text-xs text-muted-foreground">SKU: {product.sku}</p>
          <div className="cet-detail-price">{formatPrice(product.price, locale)}</div>
          {product.preview ? <div className="cet-preview-notice">{text.previewDetail}</div> : null}
          <h2 className="text-sm font-semibold">{text.description}</h2>
          <p className="cet-detail-description">{productDescription(product, locale)}</p>
          {product.specs.length > 0 ? (
            <>
              <h2 className="text-sm font-semibold">{text.specs}</h2>
              <p className="cet-detail-description whitespace-pre-line">{product.specs}</p>
            </>
          ) : null}
          <div className="flex flex-wrap gap-3">
            <AddToCartButton product={product} locale={locale} withLabel />
            <Button asChild variant="outline">
              <Link to="/$locale/products" params={{ locale }}>
                <ArrowLeft />
                {text.products}
              </Link>
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
}

function ProductImages({
  main,
  gallery,
  alt,
}: Readonly<{ main: string; gallery: ReadonlyArray<GalleryImage>; alt: string }>): ReactElement {
  const [active, setActive] = useState(0);
  const current = gallery[active]?.url ?? main;
  return (
    <div>
      <img className="cet-detail-image" src={current} alt={alt} fetchPriority="high" />
      {gallery.length > 1 ? (
        <div className="mt-3 flex gap-2 overflow-x-auto">
          {gallery.map((image, index) => (
            <button
              key={image.url}
              type="button"
              aria-label={`${alt} ${index + 1}`}
              aria-pressed={index === active}
              onClick={() => {
                setActive(index);
              }}
              className={`shrink-0 rounded-md border-2 bg-white p-1 ${index === active ? "border-foreground" : "border-transparent"}`}
            >
              <img
                src={image.thumb}
                alt=""
                loading="lazy"
                width={72}
                height={72}
                className="size-16 object-contain"
              />
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
