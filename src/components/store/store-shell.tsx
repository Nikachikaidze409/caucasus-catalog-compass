import { useState } from "react";
import type { ReactElement, ReactNode } from "react";
import { Link, useNavigate, useLocation } from "@tanstack/react-router";
import { useQuery, useQueryClient, useSuspenseQuery, keepPreviousData } from "@tanstack/react-query";
import {
  ArrowRight,
  LogOut,
  Search,
  UserRound,
  Menu,
  ChevronDown,
  Smartphone,
  Laptop,
  Headphones,
  Refrigerator,
  Coffee,
  Gamepad2,
  Tablet,
  Box,
  Tag,
  X,
  ShoppingCart,
} from "lucide-react";
import { CartProvider, useCart } from "@/components/store/cart";
import { supabase } from "@/integrations/supabase/client";
import { commerceCopy } from "@/lib/commerce-copy";
import { Button } from "@/components/ui/button";
import { catalogQuery, catalogSearchQuery } from "@/lib/catalog.functions";
import { copy, localeSchema, discoverySchema, formatPrice, productTitle } from "@/lib/store";
import type { Locale } from "@/lib/store";

export function CategoryIcon({ name }: { name: string }): ReactElement {
  if (name === "smartphone") {
    return <Smartphone />;
  }
  if (name === "laptop") {
    return <Laptop />;
  }
  if (name === "headphones") {
    return <Headphones />;
  }
  if (name === "refrigerator") {
    return <Refrigerator />;
  }
  if (name === "coffee") {
    return <Coffee />;
  }
  if (name === "gamepad") {
    return <Gamepad2 />;
  }
  if (name === "tablet") {
    return <Tablet />;
  }
  return <Box />;
}
function CartLink({ locale }: Readonly<{ locale: Locale }>): ReactElement {
  const { count } = useCart();
  return (
    <Link
      to="/$locale/cart"
      params={{ locale }}
      className="cet-account cet-cart-link"
      aria-label={commerceCopy[locale].cart}
    >
      <ShoppingCart size={21} />
      <span>{commerceCopy[locale].cart}</span>
      {count > 0 ? <strong>{count}</strong> : null}
    </Link>
  );
}
function AccountLink({ locale }: Readonly<{ locale: Locale }>): ReactElement {
  const { userId } = useCart();
  return (
    <Link
      to={userId === null ? "/$locale/auth" : "/$locale/account"}
      params={{ locale }}
      className="cet-account"
    >
      <UserRound size={21} />
      <span>{copy[locale].account}</span>
    </Link>
  );
}
function SignOutLink({ locale }: Readonly<{ locale: Locale }>): ReactElement | null {
  const { userId } = useCart();
  const client = useQueryClient();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  if (userId === null) {
    return null;
  }
  async function signOut(): Promise<void> {
    setBusy(true);
    await client.cancelQueries();
    client.clear();
    const { error } = await supabase.auth.signOut();
    if (error === null) {
      await navigate({ to: "/$locale/auth", params: { locale }, replace: true });
    } else {
      setBusy(false);
    }
  }
  return (
    <button
      type="button"
      disabled={busy}
      onClick={() => {
        void signOut();
      }}
      className="cet-account"
      aria-label={copy[locale].logout}
      title={copy[locale].logout}
    >
      <LogOut size={21} />
      <span>{copy[locale].logout}</span>
    </button>
  );
}

export function StoreShell({
  locale,
  children,
}: {
  locale: Locale;
  children: ReactNode;
}): ReactElement {
  const { data } = useSuspenseQuery(catalogQuery);
  const text = copy[locale];
  const navigate = useNavigate();
  const location = useLocation();
  const search = discoverySchema.parse(location.search);
  const [query, setQuery] = useState(search.q);
  const [focused, setFocused] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const suggestionResult = useQuery({
    ...catalogSearchQuery(locale, discoverySchema.parse({ q: query.trim() }), 4),
    enabled: query.trim().length > 1,
    placeholderData: keepPreviousData,
  });
  const suggestions = query.trim().length > 1 ? (suggestionResult.data?.items ?? []) : [];
  function submitSearch(): void {
    setFocused(false);
    void navigate({
      to: "/$locale/products",
      params: { locale },
      search: { ...search, q: query, page: 1 },
    });
  }
  function changeLanguage(value: string): void {
    const next = localeSchema.parse(value);
    const path = location.pathname;
    if (path.includes("/products/")) {
      const slug = path.split("/").at(-1);
      if (slug !== undefined) {
        void navigate({ to: "/$locale/products/$slug", params: { locale: next, slug }, search });
        return;
      }
    }
    if (path.endsWith("/products")) {
      void navigate({ to: "/$locale/products", params: { locale: next }, search });
      return;
    }
    if (path.endsWith("/about")) {
      void navigate({ to: "/$locale/about", params: { locale: next } });
      return;
    }
    if (path.endsWith("/business")) {
      void navigate({ to: "/$locale/business", params: { locale: next } });
      return;
    }
    if (path.endsWith("/contact")) {
      void navigate({ to: "/$locale/contact", params: { locale: next } });
      return;
    }
    if (path.endsWith("/privacy")) {
      void navigate({ to: "/$locale/privacy", params: { locale: next } });
      return;
    }
    if (path.endsWith("/terms")) {
      void navigate({ to: "/$locale/terms", params: { locale: next } });
      return;
    }
    if (path.endsWith("/account")) {
      void navigate({ to: "/$locale/account", params: { locale: next } });
      return;
    }
    if (path.endsWith("/cart")) {
      void navigate({ to: "/$locale/cart", params: { locale: next } });
      return;
    }
    if (path.endsWith("/checkout")) {
      void navigate({ to: "/$locale/checkout", params: { locale: next } });
      return;
    }
    if (path.includes("/orders/")) {
      const orderId = path.split("/").at(-1);
      if (orderId !== undefined) {
        void navigate({ to: "/$locale/orders/$orderId", params: { locale: next, orderId } });
        return;
      }
    }
    if (path.endsWith("/auth")) {
      void navigate({ to: "/$locale/auth", params: { locale: next } });
      return;
    }
    void navigate({ to: "/$locale", params: { locale: next }, search });
  }
  return (
    <CartProvider locale={locale}>
      <>
        <header className="cet-header">
          <div className="cet-topline">{text.preview}</div>
          <div className="cet-container cet-main-header">
            <Link to="/$locale" params={{ locale }} className="cet-logo" aria-label="CET">
              CET
              <span className="cet-logo-mark" />
            </Link>
            <div className="cet-search">
              <form
                onSubmit={(event) => {
                  event.preventDefault();
                  submitSearch();
                }}
              >
                <Search size={18} />
                <input
                  aria-label={text.search}
                  placeholder={text.search}
                  value={query}
                  onChange={(event) => {
                    setQuery(event.target.value);
                  }}
                  onFocus={() => {
                    setFocused(true);
                  }}
                  onBlur={() => {
                    window.setTimeout(() => {
                      setFocused(false);
                    }, 150);
                  }}
                />
                <Button variant="ghost" size="icon" type="submit" aria-label={text.search}>
                  <ArrowRight />
                </Button>
              </form>
              {focused && suggestions.length > 0 ? (
                <div className="cet-autocomplete">
                  {suggestions.map((product) => (
                    <Link
                      key={product.id}
                      to="/$locale/products/$slug"
                      params={{ locale, slug: product.slug }}
                      onClick={() => {
                        setFocused(false);
                      }}
                    >
                      <img src={product.image} alt="" />
                      <span>{productTitle(product, locale)}</span>
                      <strong>{formatPrice(product.price, locale)}</strong>
                    </Link>
                  ))}
                </div>
              ) : null}
            </div>
            <div className="cet-header-actions">
              <CartLink locale={locale} />
              <AccountLink locale={locale} />
              <SignOutLink locale={locale} />
              <select
                className="cet-language"
                aria-label="Language"
                value={locale}
                onChange={(event) => {
                  changeLanguage(event.target.value);
                }}
              >
                <option value="ka">ქარ</option>
                <option value="en">ENG</option>
                <option value="ru">РУС</option>
              </select>
            </div>
          </div>
          <nav className="cet-nav">
            <div className="cet-container cet-nav-inner">
              <div className="cet-category-dropdown">
                <Button
                  variant="ghost"
                  className="px-0 text-xs"
                  onClick={() => {
                    setMenuOpen(!menuOpen);
                  }}
                  aria-expanded={menuOpen}
                >
                  <Menu />
                  {text.all}
                  {menuOpen ? <X /> : <ChevronDown />}
                </Button>
                {menuOpen ? (
                  <div className="cet-category-menu">
                    {data.categories.map((category) => (
                      <Link
                        key={category.id}
                        to="/$locale/products"
                        params={{ locale }}
                        search={{ category: category.slug }}
                        onClick={() => {
                          setMenuOpen(false);
                        }}
                      >
                        <CategoryIcon name={category.icon} />
                        {category.names[locale]}
                        <ArrowRight size={14} className="ml-auto" />
                      </Link>
                    ))}
                  </div>
                ) : null}
              </div>
              <Link
                to="/$locale/products"
                params={{ locale }}
                search={{ offers: true }}
                className="cet-offers"
              >
                <Tag size={14} />
                {text.offers}
              </Link>
              <Link to="/$locale/products" params={{ locale }}>
                {text.new}
              </Link>
              <Link to="/$locale/business" params={{ locale }} className="cet-nav-end">
                {text.business}
              </Link>
              <Link to="/$locale/contact" params={{ locale }}>
                {text.contact}
              </Link>
            </div>
          </nav>
        </header>
        <main>{children}</main>
        <footer className="cet-footer">
          <div className="cet-container">
            <div className="cet-footer-grid">
              <div>
                <Link to="/$locale" params={{ locale }} className="cet-logo">
                  CET
                  <span className="cet-logo-mark" />
                </Link>
                <p>{text.footer}</p>
              </div>
              <div>
                <h3>{text.explore}</h3>
                <div className="cet-footer-links">
                  <Link to="/$locale/products" params={{ locale }}>
                    {text.products}
                  </Link>
                  <Link to="/$locale/products" params={{ locale }} search={{ offers: true }}>
                    {text.offers}
                  </Link>
                  <Link to="/$locale/business" params={{ locale }}>
                    {text.business}
                  </Link>
                </div>
              </div>
              <div>
                <h3>{text.service}</h3>
                <div className="cet-footer-links">
                  <Link to="/$locale/auth" params={{ locale }}>
                    {text.account}
                  </Link>
                  <Link to="/$locale/contact" params={{ locale }}>
                    {text.contact}
                  </Link>
                  <Link to="/$locale/about" params={{ locale }}>
                    {text.about}
                  </Link>
                </div>
              </div>
              <div>
                <h3>CET</h3>
                <div className="cet-footer-links">
                  <Link to="/$locale/privacy" params={{ locale }}>
                    {text.privacy}
                  </Link>
                  <Link to="/$locale/terms" params={{ locale }}>
                    {text.terms}
                  </Link>
                </div>
              </div>
            </div>
            <div className="cet-footer-bottom">
              <span>© 2026 CET. {text.rights}</span>
              <span>ქართული · English · Русский</span>
            </div>
          </div>
        </footer>
      </>
    </CartProvider>
  );
}
