import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { ReactElement, ReactNode } from "react";
import { ShoppingCart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { cartInputSchema, cartQuoteSchema } from "@/lib/commerce";
import type { CartInput, CartQuote } from "@/lib/commerce";
import { commerceCopy } from "@/lib/commerce-copy";
import type { Locale, Product } from "@/lib/store";
import { canOrderProduct } from "@/lib/store";

const storageKey = "cet-guest-cart-v1";
interface CartContextValue {
  items: CartInput;
  quote: CartQuote | null;
  userId: string | null;
  ready: boolean;
  count: number;
  add: (productId: string, quantity?: number) => Promise<void>;
  addMany: (entries: CartInput) => Promise<void>;
  setQuantity: (productId: string, quantity: number) => Promise<void>;
  remove: (productId: string) => Promise<void>;
  clear: () => Promise<void>;
}
const CartContext = createContext<CartContextValue | null>(null);

function readGuestCart(): CartInput {
  try {
    return cartInputSchema.parse(JSON.parse(window.localStorage.getItem(storageKey) ?? "[]"));
  } catch {
    return [];
  }
}

export function CartProvider({
  locale,
  children,
}: Readonly<{ locale: Locale; children: ReactNode }>): ReactElement {
  const [items, setItems] = useState<CartInput>([]);
  const [quote, setQuote] = useState<CartQuote | null>(null);
  const [userId, setUserId] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let active = true;
    async function hydrate(): Promise<void> {
      const { data } = await supabase.auth.getSession();
      const id = data.session?.user.id ?? null;
      let next = readGuestCart();
      if (id !== null) {
        if (next.length > 0) {
          const { error } = await supabase.rpc("merge_guest_cart", { _items: next });
          if (error === null) {
            window.localStorage.removeItem(storageKey);
          }
        }
        const { data: rows } = await supabase
          .from("cart_items")
          .select("product_id,quantity")
          .order("created_at");
        next = cartInputSchema.parse(rows ?? []);
      }
      if (active) {
        setUserId(id);
        setItems(next);
        setReady(true);
      }
    }
    void hydrate();
    return () => {
      active = false;
    };
  }, []);
  useEffect(() => {
    if (ready && userId === null) {
      window.localStorage.setItem(storageKey, JSON.stringify(items));
    }
  }, [items, ready, userId]);
  useEffect(() => {
    let active = true;
    if (!ready || items.length === 0) {
      setQuote(null);
      return () => {
        active = false;
      };
    }
    async function refresh(): Promise<void> {
      const { data, error } = await supabase.rpc("quote_cart", {
        _items: items,
        _locale: locale,
        _delivery_method: "pickup",
        _city: "",
        _region: "",
      });
      if (active) {
        setQuote(error === null ? cartQuoteSchema.parse(data) : null);
      }
    }
    void refresh();
    return () => {
      active = false;
    };
  }, [items, locale, ready]);
  const setQuantity = useCallback(
    async (productId: string, quantity: number): Promise<void> => {
      const safe = Math.max(0, Math.min(99, Math.trunc(quantity)));
      const next =
        safe === 0
          ? items.filter((item) => item.product_id !== productId)
          : items.map((item) =>
              item.product_id === productId ? { ...item, quantity: safe } : item,
            );
      setItems(next);
      if (userId !== null) {
        if (safe === 0) {
          await supabase
            .from("cart_items")
            .delete()
            .eq("user_id", userId)
            .eq("product_id", productId);
        } else {
          await supabase
            .from("cart_items")
            .upsert({
              user_id: userId,
              product_id: productId,
              quantity: safe,
              updated_at: new Date().toISOString(),
            });
        }
      }
    },
    [items, userId],
  );
  const add = useCallback(
    async (productId: string, quantity = 1): Promise<void> => {
      const current = items.find((item) => item.product_id === productId)?.quantity ?? 0;
      const existing = items.some((item) => item.product_id === productId);
      const nextQuantity = Math.min(99, current + quantity);
      const next = existing
        ? items.map((item) =>
            item.product_id === productId ? { ...item, quantity: nextQuantity } : item,
          )
        : [...items, { product_id: productId, quantity: nextQuantity }];
      setItems(next);
      if (userId !== null) {
        await supabase
          .from("cart_items")
          .upsert({
            user_id: userId,
            product_id: productId,
            quantity: nextQuantity,
            updated_at: new Date().toISOString(),
          });
      }
    },
    [items, userId],
  );
  const addMany = useCallback(
    async (entries: CartInput): Promise<void> => {
      const next = items.map((item) => {
        const addition = entries
          .filter((entry) => entry.product_id === item.product_id)
          .reduce((sum, entry) => sum + entry.quantity, 0);
        return addition === 0
          ? item
          : { ...item, quantity: Math.min(99, item.quantity + addition) };
      });
      for (const entry of entries) {
        if (!next.some((item) => item.product_id === entry.product_id)) {
          next.push({ product_id: entry.product_id, quantity: entry.quantity });
        }
      }
      setItems(next);
      if (userId !== null) {
        await supabase
          .from("cart_items")
          .upsert(
            next.map((item) => ({
              product_id: item.product_id,
              quantity: item.quantity,
              user_id: userId,
              updated_at: new Date().toISOString(),
            })),
          );
      }
    },
    [items, userId],
  );
  const remove = useCallback(
    async (productId: string): Promise<void> => {
      await setQuantity(productId, 0);
    },
    [setQuantity],
  );
  const clear = useCallback(async (): Promise<void> => {
    setItems([]);
    setQuote(null);
    if (userId !== null) {
      await supabase.from("cart_items").delete().eq("user_id", userId);
    }
    window.localStorage.removeItem(storageKey);
  }, [userId]);
  const value = useMemo<CartContextValue>(
    () => ({
      items,
      quote,
      userId,
      ready,
      count: items.reduce((sum, item) => sum + item.quantity, 0),
      add,
      addMany,
      setQuantity,
      remove,
      clear,
    }),
    [items, quote, userId, ready, add, addMany, setQuantity, remove, clear],
  );
  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const value = useContext(CartContext);
  if (value === null) {
    throw new Error("Cart provider is missing");
  }
  return value;
}

export function AddToCartButton({
  product,
  locale,
  withLabel = false,
}: Readonly<{ product: Product; locale: Locale; withLabel?: boolean }>): ReactElement {
  const { add } = useCart();
  const text = commerceCopy[locale];
  const [added, setAdded] = useState(false);
  const enabled = canOrderProduct(product);
  async function handleAdd(): Promise<void> {
    await add(product.id);
    setAdded(true);
    window.setTimeout(() => {
      setAdded(false);
    }, 1200);
  }
  return (
    <Button
      type="button"
      variant="outline"
      size={withLabel ? "default" : "icon"}
      disabled={!enabled}
      aria-label={text.addToCart}
      title={text.addToCart}
      onClick={() => {
        void handleAdd();
      }}
    >
      <ShoppingCart aria-hidden="true" />
      {withLabel ? (added ? text.added : text.addToCart) : null}
      {!withLabel && added ? <span className="sr-only">{text.added}</span> : null}
    </Button>
  );
}
