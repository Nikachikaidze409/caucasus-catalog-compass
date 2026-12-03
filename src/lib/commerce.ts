import { z } from "zod";

export const cartInputSchema = z
  .array(z.object({ product_id: z.uuid(), quantity: z.number().int().min(1).max(99) }))
  .max(100);
export type CartInput = z.infer<typeof cartInputSchema>;

export const quoteItemSchema = z.object({
  product_id: z.uuid(),
  slug: z.string(),
  sku: z.string(),
  model: z.string(),
  brand: z.string(),
  title: z.string(),
  image: z.string(),
  quantity: z.number().int(),
  available: z.boolean(),
  base_price: z.number(),
  unit_price: z.number(),
  unit_net: z.number(),
  discount: z.number(),
  line_net: z.number(),
  vat_amount: z.number(),
  line_total: z.number(),
});
export const cartQuoteSchema = z.object({
  items: z.array(quoteItemSchema),
  currency: z.literal("GEL"),
  vat_rate: z.number(),
  prices_include_vat: z.boolean(),
  subtotal: z.number(),
  subtotal_net: z.number(),
  discount_total: z.number(),
  delivery_method: z.enum(["delivery", "pickup"]),
  delivery_fee: z.number().nullable(),
  delivery_net: z.number().nullable(),
  net_total: z.number(),
  vat_total: z.number(),
  grand_total: z.number(),
  corporate_pricing: z.boolean(),
});
export type CartQuote = z.infer<typeof cartQuoteSchema>;
export type QuoteItem = z.infer<typeof quoteItemSchema>;

export const orderStatuses = [
  "new",
  "under_review",
  "confirmed",
  "awaiting_payment",
  "paid",
  "preparing",
  "ready_for_pickup",
  "shipped",
  "delivered",
  "completed",
  "cancelled",
] as const;
export const orderStatusSchema = z.enum(orderStatuses);
export type OrderStatus = z.infer<typeof orderStatusSchema>;

export const orderSummarySchema = z.object({
  id: z.uuid(),
  order_number: z.string(),
  status: orderStatusSchema,
  payment_status: z.string(),
  grand_total: z.number(),
  vat_total: z.number(),
  delivery_fee: z.number().nullable(),
  delivery_fee_confirmed: z.boolean(),
  created_at: z.string(),
  item_count: z.number(),
});
export const orderListSchema = z.array(orderSummarySchema);
export type OrderSummary = z.infer<typeof orderSummarySchema>;

const customerSnapshotSchema = z.object({
  first_name: z.string(),
  last_name: z.string(),
  contact_person: z.string(),
  phone: z.string(),
  email: z.string(),
  company_name: z.string(),
  company_id: z.string(),
});
const deliverySnapshotSchema = z.object({
  method: z.enum(["delivery", "pickup"]),
  city: z.string(),
  region: z.string(),
  address: z.string(),
});
export const customerOrderItemSchema = z.object({
  id: z.uuid(),
  product_id: z.uuid().nullable(),
  product_name: z.string(),
  model: z.string(),
  sku: z.string(),
  image_url: z.string(),
  quantity: z.number(),
  base_price: z.number(),
  selling_price: z.number(),
  net_selling_price: z.number(),
  discount_amount: z.number(),
  vat_rate: z.number(),
  vat_amount: z.number(),
  line_total: z.number(),
});
export const customerOrderSchema = z.object({
  order: z.object({
    id: z.uuid(),
    order_number: z.string(),
    status: orderStatusSchema,
    payment_status: z.string(),
    locale: z.enum(["ka", "en", "ru"]),
    customer_type: z.enum(["individual", "company"]),
    customer: customerSnapshotSchema,
    delivery: deliverySnapshotSchema,
    delivery_method: z.enum(["delivery", "pickup"]),
    delivery_fee: z.number().nullable(),
    delivery_fee_confirmed: z.boolean(),
    subtotal: z.number(),
    subtotal_net: z.number(),
    discount_total: z.number(),
    net_total: z.number(),
    vat_rate: z.number(),
    vat_total: z.number(),
    grand_total: z.number(),
    comment: z.string(),
    created_at: z.string(),
    updated_at: z.string(),
  }),
  items: z.array(customerOrderItemSchema),
  events: z.array(
    z.object({
      id: z.uuid(),
      event_type: z.string(),
      from_status: orderStatusSchema.nullable(),
      to_status: orderStatusSchema.nullable(),
      comment: z.string(),
      created_at: z.string(),
    }),
  ),
});
export type CustomerOrder = z.infer<typeof customerOrderSchema>;

export const orderCreatedSchema = z.object({
  id: z.uuid(),
  order_number: z.string(),
  status: orderStatusSchema,
  duplicate: z.boolean(),
});

export const checkoutSchema = z.object({
  contact_person: z.string().trim().min(2).max(200),
  phone: z.string().trim().min(5).max(40),
  email: z.string().trim().max(255).pipe(z.email()),
  company_name: z.string().trim().max(200),
  company_id: z.string().trim().max(100),
  delivery_method: z.enum(["delivery", "pickup"]),
  city: z.string().trim().max(100),
  region: z.string().trim().max(100),
  address: z.string().trim().max(500),
  comment: z.string().trim().max(2000),
  terms_accepted: z.literal(true),
});

export const commerceSettingsSchema = z.object({
  vat_rate: z.number().min(0).max(100),
  prices_include_vat: z.boolean(),
  delivery_prices_include_vat: z.boolean(),
  admin_notification_email: z.email(),
});
export type CommerceSettings = z.infer<typeof commerceSettingsSchema>;

export const deliveryRuleSchema = z.object({
  id: z.uuid(),
  name: z.string(),
  active: z.boolean(),
  customer_type: z.enum(["all", "individual", "company"]),
  city: z.string(),
  region: z.string(),
  category_id: z.uuid().nullable(),
  include_subcategories: z.boolean(),
  min_weight_kg: z.number().nullable(),
  max_weight_kg: z.number().nullable(),
  max_length_cm: z.number().nullable(),
  max_width_cm: z.number().nullable(),
  max_height_cm: z.number().nullable(),
  min_order_value: z.number().nullable(),
  max_order_value: z.number().nullable(),
  free_above: z.number().nullable(),
  fee: z.number(),
  priority: z.number(),
  created_at: z.string(),
  updated_at: z.string(),
});
export type DeliveryRule = z.infer<typeof deliveryRuleSchema>;

export const adminOrderListSchema = z.object({
  total: z.number(),
  items: z.array(
    z.object({
      id: z.uuid(),
      order_number: z.string(),
      status: orderStatusSchema,
      payment_status: z.string(),
      customer_type: z.enum(["individual", "company"]),
      customer_snapshot: customerSnapshotSchema,
      delivery_snapshot: deliverySnapshotSchema,
      delivery_method: z.enum(["delivery", "pickup"]),
      delivery_fee: z.number().nullable(),
      delivery_fee_confirmed: z.boolean(),
      subtotal: z.number(),
      subtotal_net: z.number(),
      discount_total: z.number(),
      net_total: z.number(),
      vat_rate: z.number(),
      vat_total: z.number(),
      grand_total: z.number(),
      paid_total: z.number(),
      expected_gross_profit: z.number().nullable(),
      created_at: z.string(),
      updated_at: z.string(),
      item_count: z.number(),
    }),
  ),
});
export type AdminOrderList = z.infer<typeof adminOrderListSchema>;
export const adminOrderDetailSchema = z.object({
  order: adminOrderListSchema.shape.items.element.extend({
    tax_exempt: z.boolean(),
    customer_comment: z.string(),
    idempotency_key: z.uuid(),
    paid_at: z.string().nullable(),
    confirmed_at: z.string().nullable(),
    completed_at: z.string().nullable(),
    cancelled_at: z.string().nullable(),
  }),
  items: z.array(
    customerOrderItemSchema.extend({
      purchase_cost: z.number().nullable(),
      expected_gross_profit: z.number().nullable(),
    }),
  ),
  events: z.array(
    z.object({
      id: z.uuid(),
      event_type: z.string(),
      from_status: orderStatusSchema.nullable(),
      to_status: orderStatusSchema.nullable(),
      comment: z.string(),
      metadata: z.unknown(),
      visible_to_customer: z.boolean(),
      created_at: z.string(),
    }),
  ),
  comments: z.array(z.object({ id: z.uuid(), comment: z.string(), created_at: z.string() })),
  payments: z.array(
    z.object({
      id: z.uuid(),
      amount: z.number(),
      method: z.string(),
      reference: z.string(),
      note: z.string(),
      created_at: z.string(),
    }),
  ),
});

export const adminCustomerListSchema = z.object({
  total: z.number(),
  items: z.array(
    z.object({
      id: z.uuid(),
      first_name: z.string(),
      last_name: z.string(),
      phone: z.string(),
      account_type: z.enum(["individual", "company"]),
      company_name: z.string(),
      company_id: z.string(),
      address: z.string(),
      corporate_approved: z.boolean(),
      account_status: z.enum(["active", "suspended"]),
      commercial_conditions: z.string(),
      internal_notes: z.string(),
      created_at: z.string(),
      updated_at: z.string(),
      email: z.string().nullable(),
      order_count: z.number(),
      total_order_value: z.number(),
      outstanding_orders: z.number(),
    }),
  ),
});
export type AdminCustomer = z.infer<typeof adminCustomerListSchema>["items"][number];

export const salesDashboardSchema = z.object({
  total_orders: z.number(),
  new_orders: z.number(),
  confirmed_orders: z.number(),
  completed_orders: z.number(),
  cancelled_orders: z.number(),
  submitted_order_value: z.number(),
  confirmed_sales_value: z.number(),
  received_payments: z.number(),
  recognized_revenue_net: z.number(),
  average_order_value: z.number(),
  expected_gross_profit: z.number(),
  expected_gross_margin: z.number(),
  retail_orders: z.number(),
  corporate_orders: z.number(),
  best_selling: z.array(
    z.object({
      product_name: z.string(),
      model: z.string(),
      quantity: z.number(),
      value: z.number(),
    }),
  ),
});
export type SalesDashboard = z.infer<typeof salesDashboardSchema>;

export function netFromGross(gross: number, vatRate = 18): number {
  return Math.round(((gross * 100) / (100 + vatRate)) * 100) / 100;
}
export function vatFromGross(gross: number, vatRate = 18): number {
  return Math.round((gross - netFromGross(gross, vatRate)) * 100) / 100;
}
export function grossFromNet(net: number, vatRate = 18): number {
  return Math.round(net * (1 + vatRate / 100) * 100) / 100;
}

export function emptyDeliveryRule(): Omit<DeliveryRule, "id" | "created_at" | "updated_at"> {
  return {
    name: "",
    active: true,
    customer_type: "all",
    city: "",
    region: "",
    category_id: null,
    include_subcategories: true,
    min_weight_kg: null,
    max_weight_kg: null,
    max_length_cm: null,
    max_width_cm: null,
    max_height_cm: null,
    min_order_value: null,
    max_order_value: null,
    free_above: null,
    fee: 0,
    priority: 0,
  };
}
