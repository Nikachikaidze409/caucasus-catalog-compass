export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      activity_logs: {
        Row: {
          action: string
          actor: string | null
          created_at: string
          details: NonNullable<Json>
          entity: string
          entity_id: string | null
          id: string
        }
        ComputedFields: never
        Insert: {
          action: string
          actor?: string | null
          created_at?: string
          details?: NonNullable<Json>
          entity: string
          entity_id?: string | null
          id?: string
        }
        Update: {
          action?: string
          actor?: string | null
          created_at?: string
          details?: NonNullable<Json>
          entity?: string
          entity_id?: string | null
          id?: string
        }
        Relationships: []
      }
      admin_invitations: {
        Row: {
          accepted_at: string | null
          created_at: string
          email: string
        }
        ComputedFields: never
        Insert: {
          accepted_at?: string | null
          created_at?: string
          email: string
        }
        Update: {
          accepted_at?: string | null
          created_at?: string
          email?: string
        }
        Relationships: []
      }
      admin_preferences: {
        Row: {
          locale: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          locale?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          locale?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      ai_job_item_results: {
        Row: {
          created_at: string
          input_tokens: number
          item_id: string
          locale: string
          output_tokens: number
          value: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          input_tokens?: number
          item_id: string
          locale?: string
          output_tokens?: number
          value?: NonNullable<Json>
        }
        Update: {
          created_at?: string
          input_tokens?: number
          item_id?: string
          locale?: string
          output_tokens?: number
          value?: NonNullable<Json>
        }
        Relationships: [
          {
            foreignKeyName: "ai_job_item_results_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "ai_job_items"
            referencedColumns: ["id"]
          },
        ]
      }
      ai_job_items: {
        Row: {
          attempts: number
          completed_at: string | null
          created_at: string
          error: string | null
          id: string
          input_tokens: number
          job_id: string
          output_tokens: number
          product_id: string
          result: NonNullable<Json>
          started_at: string | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          completed_at?: string | null
          created_at?: string
          error?: string | null
          id?: string
          input_tokens?: number
          job_id: string
          output_tokens?: number
          product_id: string
          result?: NonNullable<Json>
          started_at?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          attempts?: number
          completed_at?: string | null
          created_at?: string
          error?: string | null
          id?: string
          input_tokens?: number
          job_id?: string
          output_tokens?: number
          product_id?: string
          result?: NonNullable<Json>
          started_at?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "ai_job_items_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "ai_jobs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ai_job_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      ai_jobs: {
        Row: {
          actual_credits: number
          actual_input_tokens: number
          actual_output_tokens: number
          approved_at: string
          approved_by: string
          cancel_requested: boolean
          created_at: string
          created_by: string
          estimated_credits: number
          estimated_input_tokens: number
          estimated_output_tokens: number
          finished_at: string | null
          id: string
          kind: string
          lease_expires_at: string | null
          lease_token: string | null
          pause_reason: string | null
          resume_at: string | null
          selected_count: number
          started_at: string | null
          status: string
          target_locales: NonNullable<Json>
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          actual_credits?: number
          actual_input_tokens?: number
          actual_output_tokens?: number
          approved_at?: string
          approved_by?: string
          cancel_requested?: boolean
          created_at?: string
          created_by?: string
          estimated_credits?: number
          estimated_input_tokens?: number
          estimated_output_tokens?: number
          finished_at?: string | null
          id?: string
          kind: string
          lease_expires_at?: string | null
          lease_token?: string | null
          pause_reason?: string | null
          resume_at?: string | null
          selected_count: number
          started_at?: string | null
          status?: string
          target_locales?: NonNullable<Json>
          updated_at?: string
        }
        Update: {
          actual_credits?: number
          actual_input_tokens?: number
          actual_output_tokens?: number
          approved_at?: string
          approved_by?: string
          cancel_requested?: boolean
          created_at?: string
          created_by?: string
          estimated_credits?: number
          estimated_input_tokens?: number
          estimated_output_tokens?: number
          finished_at?: string | null
          id?: string
          kind?: string
          lease_expires_at?: string | null
          lease_token?: string | null
          pause_reason?: string | null
          resume_at?: string | null
          selected_count?: number
          started_at?: string | null
          status?: string
          target_locales?: NonNullable<Json>
          updated_at?: string
        }
        Relationships: []
      }
      brands: {
        Row: {
          id: string
          name: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          name: string
        }
        Update: {
          id?: string
          name?: string
        }
        Relationships: []
      }
      cart_items: {
        Row: {
          created_at: string
          product_id: string
          quantity: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          product_id: string
          quantity: number
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          product_id?: string
          quantity?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "cart_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "store_products"
            referencedColumns: ["id"]
          },
        ]
      }
      categories: {
        Row: {
          active: boolean
          icon: string
          id: string
          names: NonNullable<Json>
          parent_id: string | null
          position: number
          slug: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          icon?: string
          id?: string
          names: NonNullable<Json>
          parent_id?: string | null
          position?: number
          slug: string
        }
        Update: {
          active?: boolean
          icon?: string
          id?: string
          names?: NonNullable<Json>
          parent_id?: string | null
          position?: number
          slug?: string
        }
        Relationships: [
          {
            foreignKeyName: "categories_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
        ]
      }
      customer_addresses: {
        Row: {
          address: string
          city: string
          contact_person: string
          created_at: string
          id: string
          is_default: boolean
          label: string
          phone: string
          region: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          address: string
          city?: string
          contact_person?: string
          created_at?: string
          id?: string
          is_default?: boolean
          label?: string
          phone?: string
          region?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          address?: string
          city?: string
          contact_person?: string
          created_at?: string
          id?: string
          is_default?: boolean
          label?: string
          phone?: string
          region?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      delivery_rules: {
        Row: {
          active: boolean
          category_id: string | null
          city: string
          created_at: string
          customer_type: string
          fee: number
          free_above: number | null
          id: string
          include_subcategories: boolean
          max_height_cm: number | null
          max_length_cm: number | null
          max_order_value: number | null
          max_weight_kg: number | null
          max_width_cm: number | null
          min_order_value: number | null
          min_weight_kg: number | null
          name: string
          priority: number
          region: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          category_id?: string | null
          city?: string
          created_at?: string
          customer_type?: string
          fee: number
          free_above?: number | null
          id?: string
          include_subcategories?: boolean
          max_height_cm?: number | null
          max_length_cm?: number | null
          max_order_value?: number | null
          max_weight_kg?: number | null
          max_width_cm?: number | null
          min_order_value?: number | null
          min_weight_kg?: number | null
          name: string
          priority?: number
          region?: string
          updated_at?: string
        }
        Update: {
          active?: boolean
          category_id?: string | null
          city?: string
          created_at?: string
          customer_type?: string
          fee?: number
          free_above?: number | null
          id?: string
          include_subcategories?: boolean
          max_height_cm?: number | null
          max_length_cm?: number | null
          max_order_value?: number | null
          max_weight_kg?: number | null
          max_width_cm?: number | null
          min_order_value?: number | null
          min_weight_kg?: number | null
          name?: string
          priority?: number
          region?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "delivery_rules_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
        ]
      }
      enrichment_suggestions: {
        Row: {
          created_at: string
          created_by: string | null
          decided_at: string | null
          decided_by: string | null
          id: string
          job_id: string | null
          kind: string
          locale: string
          needs_review: boolean
          product_id: string
          sources: NonNullable<Json>
          status: string
          value: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          decided_at?: string | null
          decided_by?: string | null
          id?: string
          job_id?: string | null
          kind: string
          locale?: string
          needs_review?: boolean
          product_id: string
          sources?: NonNullable<Json>
          status?: string
          value: NonNullable<Json>
        }
        Update: {
          created_at?: string
          created_by?: string | null
          decided_at?: string | null
          decided_by?: string | null
          id?: string
          job_id?: string | null
          kind?: string
          locale?: string
          needs_review?: boolean
          product_id?: string
          sources?: NonNullable<Json>
          status?: string
          value?: NonNullable<Json>
        }
        Relationships: [
          {
            foreignKeyName: "enrichment_suggestions_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "ai_jobs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "enrichment_suggestions_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      field_ownership: {
        Row: {
          field: string
          id: string
          locked: boolean
          owner: string
          product_id: string
          source: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          field: string
          id?: string
          locked?: boolean
          owner?: string
          product_id: string
          source?: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          field?: string
          id?: string
          locked?: boolean
          owner?: string
          product_id?: string
          source?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "field_ownership_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      order_comments: {
        Row: {
          author: string | null
          comment: string
          created_at: string
          id: string
          order_id: string
        }
        ComputedFields: never
        Insert: {
          author?: string | null
          comment: string
          created_at?: string
          id?: string
          order_id: string
        }
        Update: {
          author?: string | null
          comment?: string
          created_at?: string
          id?: string
          order_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "order_comments_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      order_events: {
        Row: {
          actor: string | null
          comment: string
          created_at: string
          event_type: string
          from_status: string | null
          id: string
          metadata: NonNullable<Json>
          order_id: string
          to_status: string | null
          visible_to_customer: boolean
        }
        ComputedFields: never
        Insert: {
          actor?: string | null
          comment?: string
          created_at?: string
          event_type: string
          from_status?: string | null
          id?: string
          metadata?: NonNullable<Json>
          order_id: string
          to_status?: string | null
          visible_to_customer?: boolean
        }
        Update: {
          actor?: string | null
          comment?: string
          created_at?: string
          event_type?: string
          from_status?: string | null
          id?: string
          metadata?: NonNullable<Json>
          order_id?: string
          to_status?: string | null
          visible_to_customer?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "order_events_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      order_items: {
        Row: {
          base_price: number
          discount_amount: number
          expected_gross_profit: number | null
          id: string
          image_url: string
          line_total: number
          model: string
          net_selling_price: number
          order_id: string
          product_id: string | null
          product_name: string
          purchase_cost: number | null
          quantity: number
          selling_price: number
          sku: string
          vat_amount: number
          vat_rate: number
        }
        ComputedFields: never
        Insert: {
          base_price: number
          discount_amount: number
          expected_gross_profit?: number | null
          id?: string
          image_url?: string
          line_total: number
          model: string
          net_selling_price: number
          order_id: string
          product_id?: string | null
          product_name: string
          purchase_cost?: number | null
          quantity: number
          selling_price: number
          sku: string
          vat_amount: number
          vat_rate: number
        }
        Update: {
          base_price?: number
          discount_amount?: number
          expected_gross_profit?: number | null
          id?: string
          image_url?: string
          line_total?: number
          model?: string
          net_selling_price?: number
          order_id?: string
          product_id?: string | null
          product_name?: string
          purchase_cost?: number | null
          quantity?: number
          selling_price?: number
          sku?: string
          vat_amount?: number
          vat_rate?: number
        }
        Relationships: [
          {
            foreignKeyName: "order_items_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "store_products"
            referencedColumns: ["id"]
          },
        ]
      }
      order_payments: {
        Row: {
          amount: number
          created_at: string
          id: string
          method: string
          note: string
          order_id: string
          recorded_by: string | null
          reference: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          id?: string
          method?: string
          note?: string
          order_id: string
          recorded_by?: string | null
          reference?: string
        }
        Update: {
          amount?: number
          created_at?: string
          id?: string
          method?: string
          note?: string
          order_id?: string
          recorded_by?: string | null
          reference?: string
        }
        Relationships: [
          {
            foreignKeyName: "order_payments_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      orders: {
        Row: {
          cancelled_at: string | null
          completed_at: string | null
          confirmed_at: string | null
          created_at: string
          currency: string
          customer_comment: string
          customer_snapshot: NonNullable<Json>
          customer_type: string
          delivery_fee: number | null
          delivery_fee_confirmed: boolean
          delivery_method: string
          delivery_net: number | null
          delivery_rule_id: string | null
          delivery_snapshot: NonNullable<Json>
          discount_total: number
          expected_gross_profit: number | null
          grand_total: number
          id: string
          idempotency_key: string
          internal_purchase_cost: number | null
          locale: string
          net_total: number
          order_number: string
          paid_at: string | null
          paid_total: number
          payment_status: string
          prices_include_vat: boolean
          status: string
          subtotal: number
          subtotal_net: number
          tax_exempt: boolean
          updated_at: string
          user_id: string
          vat_rate: number
          vat_total: number
        }
        ComputedFields: never
        Insert: {
          cancelled_at?: string | null
          completed_at?: string | null
          confirmed_at?: string | null
          created_at?: string
          currency?: string
          customer_comment?: string
          customer_snapshot: NonNullable<Json>
          customer_type: string
          delivery_fee?: number | null
          delivery_fee_confirmed?: boolean
          delivery_method: string
          delivery_net?: number | null
          delivery_rule_id?: string | null
          delivery_snapshot: NonNullable<Json>
          discount_total: number
          expected_gross_profit?: number | null
          grand_total: number
          id?: string
          idempotency_key: string
          internal_purchase_cost?: number | null
          locale: string
          net_total: number
          order_number: string
          paid_at?: string | null
          paid_total?: number
          payment_status?: string
          prices_include_vat: boolean
          status?: string
          subtotal: number
          subtotal_net: number
          tax_exempt?: boolean
          updated_at?: string
          user_id: string
          vat_rate: number
          vat_total: number
        }
        Update: {
          cancelled_at?: string | null
          completed_at?: string | null
          confirmed_at?: string | null
          created_at?: string
          currency?: string
          customer_comment?: string
          customer_snapshot?: NonNullable<Json>
          customer_type?: string
          delivery_fee?: number | null
          delivery_fee_confirmed?: boolean
          delivery_method?: string
          delivery_net?: number | null
          delivery_rule_id?: string | null
          delivery_snapshot?: NonNullable<Json>
          discount_total?: number
          expected_gross_profit?: number | null
          grand_total?: number
          id?: string
          idempotency_key?: string
          internal_purchase_cost?: number | null
          locale?: string
          net_total?: number
          order_number?: string
          paid_at?: string | null
          paid_total?: number
          payment_status?: string
          prices_include_vat?: boolean
          status?: string
          subtotal?: number
          subtotal_net?: number
          tax_exempt?: boolean
          updated_at?: string
          user_id?: string
          vat_rate?: number
          vat_total?: number
        }
        Relationships: [
          {
            foreignKeyName: "orders_delivery_rule_id_fkey"
            columns: ["delivery_rule_id"]
            isOneToOne: false
            referencedRelation: "delivery_rules"
            referencedColumns: ["id"]
          },
        ]
      }
      pricing_proposals: {
        Row: {
          cost_snapshot: NonNullable<Json>
          created_at: string
          current_price: number | null
          decided_at: string | null
          decided_by: string | null
          id: string
          manual_override: boolean
          product_id: string
          product_updated_at: string | null
          proposed_price: number
          rule_id: string | null
          rule_snapshot: NonNullable<Json>
          rule_updated_at: string | null
          status: string
          supplier_product_id: string | null
          supplier_product_updated_at: string | null
          total_cost: number
        }
        ComputedFields: never
        Insert: {
          cost_snapshot?: NonNullable<Json>
          created_at?: string
          current_price?: number | null
          decided_at?: string | null
          decided_by?: string | null
          id?: string
          manual_override?: boolean
          product_id: string
          product_updated_at?: string | null
          proposed_price: number
          rule_id?: string | null
          rule_snapshot?: NonNullable<Json>
          rule_updated_at?: string | null
          status?: string
          supplier_product_id?: string | null
          supplier_product_updated_at?: string | null
          total_cost: number
        }
        Update: {
          cost_snapshot?: NonNullable<Json>
          created_at?: string
          current_price?: number | null
          decided_at?: string | null
          decided_by?: string | null
          id?: string
          manual_override?: boolean
          product_id?: string
          product_updated_at?: string | null
          proposed_price?: number
          rule_id?: string | null
          rule_snapshot?: NonNullable<Json>
          rule_updated_at?: string | null
          status?: string
          supplier_product_id?: string | null
          supplier_product_updated_at?: string | null
          total_cost?: number
        }
        Relationships: [
          {
            foreignKeyName: "pricing_proposals_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pricing_proposals_rule_id_fkey"
            columns: ["rule_id"]
            isOneToOne: false
            referencedRelation: "pricing_rules"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pricing_proposals_supplier_product_id_fkey"
            columns: ["supplier_product_id"]
            isOneToOne: false
            referencedRelation: "supplier_products"
            referencedColumns: ["id"]
          },
        ]
      }
      pricing_rules: {
        Row: {
          active: boolean
          created_at: string
          created_by: string | null
          id: string
          include_subcategories: boolean
          max_cost: number | null
          method: string
          min_cost: number | null
          name: string
          priority: number
          rounding: string
          scope: string
          scope_value: string
          updated_at: string
          value: number
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          created_at?: string
          created_by?: string | null
          id?: string
          include_subcategories?: boolean
          max_cost?: number | null
          method: string
          min_cost?: number | null
          name: string
          priority?: number
          rounding?: string
          scope?: string
          scope_value?: string
          updated_at?: string
          value: number
        }
        Update: {
          active?: boolean
          created_at?: string
          created_by?: string | null
          id?: string
          include_subcategories?: boolean
          max_cost?: number | null
          method?: string
          min_cost?: number | null
          name?: string
          priority?: number
          rounding?: string
          scope?: string
          scope_value?: string
          updated_at?: string
          value?: number
        }
        Relationships: []
      }
      product_images: {
        Row: {
          active: boolean
          created_at: string
          created_by: string | null
          height: number | null
          id: string
          is_primary: boolean
          position: number
          product_id: string
          source: string
          source_url: string
          storage_path: string
          thumb_path: string
          width: number | null
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          created_at?: string
          created_by?: string | null
          height?: number | null
          id?: string
          is_primary?: boolean
          position?: number
          product_id: string
          source?: string
          source_url?: string
          storage_path: string
          thumb_path: string
          width?: number | null
        }
        Update: {
          active?: boolean
          created_at?: string
          created_by?: string | null
          height?: number | null
          id?: string
          is_primary?: boolean
          position?: number
          product_id?: string
          source?: string
          source_url?: string
          storage_path?: string
          thumb_path?: string
          width?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "product_images_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      product_translations: {
        Row: {
          approved: boolean
          description: string
          id: string
          locale: string
          product_id: string
          title: string
        }
        ComputedFields: never
        Insert: {
          approved?: boolean
          description?: string
          id?: string
          locale: string
          product_id: string
          title: string
        }
        Update: {
          approved?: boolean
          description?: string
          id?: string
          locale?: string
          product_id?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "product_translations_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "store_products"
            referencedColumns: ["id"]
          },
        ]
      }
      products: {
        Row: {
          additional_costs: number
          brand: string
          category_id: string | null
          corporate_price: number | null
          created_at: string
          height_cm: number | null
          id: string
          image_url: string
          length_cm: number | null
          match_key: string
          model: string
          preferred_supplier_id: string | null
          promo_price: number | null
          retail_price: number | null
          specs: string
          status: string
          store_product_id: string | null
          title: string
          translations: NonNullable<Json>
          updated_at: string
          weight_kg: number | null
          width_cm: number | null
        }
        ComputedFields: never
        Insert: {
          additional_costs?: number
          brand: string
          category_id?: string | null
          corporate_price?: number | null
          created_at?: string
          height_cm?: number | null
          id?: string
          image_url?: string
          length_cm?: number | null
          match_key: string
          model: string
          preferred_supplier_id?: string | null
          promo_price?: number | null
          retail_price?: number | null
          specs?: string
          status?: string
          store_product_id?: string | null
          title: string
          translations?: NonNullable<Json>
          updated_at?: string
          weight_kg?: number | null
          width_cm?: number | null
        }
        Update: {
          additional_costs?: number
          brand?: string
          category_id?: string | null
          corporate_price?: number | null
          created_at?: string
          height_cm?: number | null
          id?: string
          image_url?: string
          length_cm?: number | null
          match_key?: string
          model?: string
          preferred_supplier_id?: string | null
          promo_price?: number | null
          retail_price?: number | null
          specs?: string
          status?: string
          store_product_id?: string | null
          title?: string
          translations?: NonNullable<Json>
          updated_at?: string
          weight_kg?: number | null
          width_cm?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "products_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "products_preferred_supplier_id_fkey"
            columns: ["preferred_supplier_id"]
            isOneToOne: false
            referencedRelation: "suppliers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "products_store_product_id_fkey"
            columns: ["store_product_id"]
            isOneToOne: true
            referencedRelation: "store_products"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          account_status: string
          account_type: string
          address: string
          commercial_conditions: string
          company_id: string
          company_name: string
          corporate_approved: boolean
          created_at: string
          first_name: string
          id: string
          internal_notes: string
          last_name: string
          phone: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          account_status?: string
          account_type?: string
          address?: string
          commercial_conditions?: string
          company_id?: string
          company_name?: string
          corporate_approved?: boolean
          created_at?: string
          first_name?: string
          id: string
          internal_notes?: string
          last_name?: string
          phone?: string
          updated_at?: string
        }
        Update: {
          account_status?: string
          account_type?: string
          address?: string
          commercial_conditions?: string
          company_id?: string
          company_name?: string
          corporate_approved?: boolean
          created_at?: string
          first_name?: string
          id?: string
          internal_notes?: string
          last_name?: string
          phone?: string
          updated_at?: string
        }
        Relationships: []
      }
      store_products: {
        Row: {
          available: boolean
          brand_id: string
          category_id: string
          created_at: string
          featured: boolean
          gallery: NonNullable<Json>
          id: string
          image_url: string
          is_preview: boolean
          model: string
          previous_price: number | null
          price: number
          sku: string
          slug: string
          specs: string
          status: string
        }
        ComputedFields: never
        Insert: {
          available?: boolean
          brand_id: string
          category_id: string
          created_at?: string
          featured?: boolean
          gallery?: NonNullable<Json>
          id?: string
          image_url: string
          is_preview?: boolean
          model: string
          previous_price?: number | null
          price: number
          sku: string
          slug: string
          specs?: string
          status?: string
        }
        Update: {
          available?: boolean
          brand_id?: string
          category_id?: string
          created_at?: string
          featured?: boolean
          gallery?: NonNullable<Json>
          id?: string
          image_url?: string
          is_preview?: boolean
          model?: string
          previous_price?: number | null
          price?: number
          sku?: string
          slug?: string
          specs?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "store_products_brand_id_fkey"
            columns: ["brand_id"]
            isOneToOne: false
            referencedRelation: "brands"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "store_products_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
        ]
      }
      supplier_import_history: {
        Row: {
          action: string
          after: Json | null
          before: Json | null
          created_at: string
          id: string
          job_id: string
          master_product_id: string | null
          rolled_back_at: string | null
          supplier_product_id: string | null
          supplier_updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          after?: Json | null
          before?: Json | null
          created_at?: string
          id?: string
          job_id: string
          master_product_id?: string | null
          rolled_back_at?: string | null
          supplier_product_id?: string | null
          supplier_updated_at?: string | null
        }
        Update: {
          action?: string
          after?: Json | null
          before?: Json | null
          created_at?: string
          id?: string
          job_id?: string
          master_product_id?: string | null
          rolled_back_at?: string | null
          supplier_product_id?: string | null
          supplier_updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "supplier_import_history_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "supplier_import_jobs"
            referencedColumns: ["id"]
          },
        ]
      }
      supplier_import_jobs: {
        Row: {
          committed_at: string | null
          committed_by: string | null
          created_at: string
          created_by: string | null
          filename: string
          id: string
          idempotency_key: string
          sheets_count: number
          staged_rows: number
          staging_expires_at: string | null
          staging_token: string | null
          status: string
          summary: NonNullable<Json>
          supplier_id: string
          template_id: string | null
          total_rows: number
        }
        ComputedFields: never
        Insert: {
          committed_at?: string | null
          committed_by?: string | null
          created_at?: string
          created_by?: string | null
          filename: string
          id?: string
          idempotency_key: string
          sheets_count?: number
          staged_rows?: number
          staging_expires_at?: string | null
          staging_token?: string | null
          status?: string
          summary?: NonNullable<Json>
          supplier_id: string
          template_id?: string | null
          total_rows?: number
        }
        Update: {
          committed_at?: string | null
          committed_by?: string | null
          created_at?: string
          created_by?: string | null
          filename?: string
          id?: string
          idempotency_key?: string
          sheets_count?: number
          staged_rows?: number
          staging_expires_at?: string | null
          staging_token?: string | null
          status?: string
          summary?: NonNullable<Json>
          supplier_id?: string
          template_id?: string | null
          total_rows?: number
        }
        Relationships: [
          {
            foreignKeyName: "supplier_import_jobs_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "suppliers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "supplier_import_jobs_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "supplier_import_templates"
            referencedColumns: ["id"]
          },
        ]
      }
      supplier_import_row_corrections: {
        Row: {
          after: NonNullable<Json>
          before: NonNullable<Json>
          created_at: string
          created_by: string | null
          errors: NonNullable<Json>
          id: string
          job_id: string
          row_id: string
          row_number: number | null
          sheet: string
        }
        ComputedFields: never
        Insert: {
          after: NonNullable<Json>
          before: NonNullable<Json>
          created_at?: string
          created_by?: string | null
          errors?: NonNullable<Json>
          id?: string
          job_id: string
          row_id: string
          row_number?: number | null
          sheet: string
        }
        Update: {
          after?: NonNullable<Json>
          before?: NonNullable<Json>
          created_at?: string
          created_by?: string | null
          errors?: NonNullable<Json>
          id?: string
          job_id?: string
          row_id?: string
          row_number?: number | null
          sheet?: string
        }
        Relationships: [
          {
            foreignKeyName: "supplier_import_row_corrections_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "supplier_import_jobs"
            referencedColumns: ["id"]
          },
        ]
      }
      supplier_import_rows: {
        Row: {
          baseline_updated_at: string | null
          classification: string
          created_at: string
          decision: string
          errors: NonNullable<Json>
          existing: Json | null
          hyperlinks: NonNullable<Json>
          id: string
          incoming: NonNullable<Json>
          job_id: string
          master_product_id: string | null
          match_key: string
          proposed: NonNullable<Json>
          raw: NonNullable<Json>
          row_number: number | null
          sheet: string
          stage_key: string
          supplier_product_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          baseline_updated_at?: string | null
          classification?: string
          created_at?: string
          decision?: string
          errors?: NonNullable<Json>
          existing?: Json | null
          hyperlinks?: NonNullable<Json>
          id?: string
          incoming?: NonNullable<Json>
          job_id: string
          master_product_id?: string | null
          match_key?: string
          proposed?: NonNullable<Json>
          raw?: NonNullable<Json>
          row_number?: number | null
          sheet?: string
          stage_key?: string
          supplier_product_id?: string | null
          updated_at?: string
        }
        Update: {
          baseline_updated_at?: string | null
          classification?: string
          created_at?: string
          decision?: string
          errors?: NonNullable<Json>
          existing?: Json | null
          hyperlinks?: NonNullable<Json>
          id?: string
          incoming?: NonNullable<Json>
          job_id?: string
          master_product_id?: string | null
          match_key?: string
          proposed?: NonNullable<Json>
          raw?: NonNullable<Json>
          row_number?: number | null
          sheet?: string
          stage_key?: string
          supplier_product_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "supplier_import_rows_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "supplier_import_jobs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "supplier_import_rows_master_product_id_fkey"
            columns: ["master_product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "supplier_import_rows_supplier_product_id_fkey"
            columns: ["supplier_product_id"]
            isOneToOne: false
            referencedRelation: "supplier_products"
            referencedColumns: ["id"]
          },
        ]
      }
      supplier_import_templates: {
        Row: {
          created_at: string
          created_by: string | null
          header_signature: string
          id: string
          mapping: NonNullable<Json>
          supplier_id: string
          version: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          header_signature?: string
          id?: string
          mapping: NonNullable<Json>
          supplier_id: string
          version: number
        }
        Update: {
          created_at?: string
          created_by?: string | null
          header_signature?: string
          id?: string
          mapping?: NonNullable<Json>
          supplier_id?: string
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "supplier_import_templates_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "suppliers"
            referencedColumns: ["id"]
          },
        ]
      }
      supplier_products: {
        Row: {
          barcode: string
          brand: string
          category: string
          created_at: string
          currency: string
          external_id: string
          id: string
          last_job_id: string | null
          master_product_id: string | null
          match_key: string
          missing_since: string | null
          model: string
          name: string
          promo_price: number | null
          purchase_price: number | null
          raw: NonNullable<Json>
          sku: string
          source_row: number | null
          source_sheet: string
          source_url: string
          specs: string
          stock: string
          supplier_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          barcode?: string
          brand?: string
          category?: string
          created_at?: string
          currency?: string
          external_id?: string
          id?: string
          last_job_id?: string | null
          master_product_id?: string | null
          match_key: string
          missing_since?: string | null
          model?: string
          name?: string
          promo_price?: number | null
          purchase_price?: number | null
          raw?: NonNullable<Json>
          sku?: string
          source_row?: number | null
          source_sheet?: string
          source_url?: string
          specs?: string
          stock?: string
          supplier_id: string
          updated_at?: string
        }
        Update: {
          barcode?: string
          brand?: string
          category?: string
          created_at?: string
          currency?: string
          external_id?: string
          id?: string
          last_job_id?: string | null
          master_product_id?: string | null
          match_key?: string
          missing_since?: string | null
          model?: string
          name?: string
          promo_price?: number | null
          purchase_price?: number | null
          raw?: NonNullable<Json>
          sku?: string
          source_row?: number | null
          source_sheet?: string
          source_url?: string
          specs?: string
          stock?: string
          supplier_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "supplier_products_last_job_id_fkey"
            columns: ["last_job_id"]
            isOneToOne: false
            referencedRelation: "supplier_import_jobs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "supplier_products_master_product_id_fkey"
            columns: ["master_product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "supplier_products_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "suppliers"
            referencedColumns: ["id"]
          },
        ]
      }
      suppliers: {
        Row: {
          active: boolean
          commercial_name: string
          contact_person: string
          created_at: string
          default_currency: string
          delivery_terms: string
          email: string
          id: string
          identification_number: string
          import_method: string
          last_import_at: string | null
          legal_name: string
          notes: string
          payment_terms: string
          phone: string
          updated_at: string
          website: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          commercial_name?: string
          contact_person?: string
          created_at?: string
          default_currency?: string
          delivery_terms?: string
          email?: string
          id?: string
          identification_number?: string
          import_method?: string
          last_import_at?: string | null
          legal_name: string
          notes?: string
          payment_terms?: string
          phone?: string
          updated_at?: string
          website?: string
        }
        Update: {
          active?: boolean
          commercial_name?: string
          contact_person?: string
          created_at?: string
          default_currency?: string
          delivery_terms?: string
          email?: string
          id?: string
          identification_number?: string
          import_method?: string
          last_import_at?: string | null
          legal_name?: string
          notes?: string
          payment_terms?: string
          phone?: string
          updated_at?: string
          website?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      website_settings: {
        Row: {
          key: string
          public: boolean
          value: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          key: string
          public?: boolean
          value: NonNullable<Json>
        }
        Update: {
          key?: string
          public?: boolean
          value?: NonNullable<Json>
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      admin_customers: {
        Args: { _page: number; _q: string; _status: string; _type: string }
        Returns: Json
      }
      admin_dashboard_stats: { Args: Record<PropertyKey, never>; Returns: Json }
      admin_order: { Args: { _order: string }; Returns: Json }
      admin_orders: {
        Args: {
          _from?: string
          _page?: number
          _page_size?: number
          _q?: string
          _status?: string
          _to?: string
          _type?: string
        }
        Returns: Json
      }
      admin_record_payment: {
        Args: {
          _amount: number
          _expected_updated_at: string
          _method: string
          _note: string
          _order: string
          _reference: string
        }
        Returns: Json
      }
      admin_update_customer: {
        Args: { _customer: string; _data: Json; _expected_updated_at: string }
        Returns: Json
      }
      admin_update_order: {
        Args: {
          _comment?: string
          _delivery_fee?: number
          _expected_updated_at: string
          _order: string
          _status: string
          _tax_exempt?: boolean
        }
        Returns: Json
      }
      ai_job_totals: { Args: { _job: string }; Returns: undefined }
      apply_ai_translation: {
        Args: {
          _description: string
          _locale: string
          _product: string
          _title: string
        }
        Returns: Json
      }
      approve_enrichment_image: {
        Args: {
          _height: number
          _source_url: string
          _storage_path: string
          _suggestion: string
          _thumb_path: string
          _width: number
        }
        Returns: Json
      }
      begin_import_staging: {
        Args: { _job: string; _sheets: number; _token: string; _total: number }
        Returns: Json
      }
      calculate_delivery_fee: {
        Args: {
          _city: string
          _items: Json
          _method: string
          _region: string
          _subtotal: number
        }
        Returns: number
      }
      calculate_pricing_proposals: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      claim_ai_job_batch: {
        Args: { _limit?: number; _worker: string }
        Returns: Json
      }
      classify_import_job: { Args: { _job: string }; Returns: Json }
      classify_import_job_base: { Args: { _job: string }; Returns: Json }
      commit_supplier_import: { Args: { _job: string }; Returns: Json }
      complete_ai_enrichment_item: {
        Args: {
          _input_tokens: number
          _item: string
          _output_tokens: number
          _result: Json
          _worker: string
        }
        Returns: Json
      }
      complete_ai_job_item: {
        Args: { _item: string; _result?: Json; _worker: string }
        Returns: Json
      }
      control_ai_job: { Args: { _action: string; _job: string }; Returns: Json }
      correct_import_row: {
        Args: { _expected_updated_at: string; _proposed: Json; _row: string }
        Returns: Json
      }
      create_ai_job: {
        Args: {
          _estimated_credits: number
          _estimated_input: number
          _estimated_output: number
          _kind: string
          _product_ids: string[]
          _target_locales: Json
        }
        Returns: Json
      }
      create_order: { Args: { _payload: Json }; Returns: Json }
      decide_enrichment_suggestion: {
        Args: { _approve: boolean; _suggestion: string }
        Returns: Json
      }
      decide_import_rows: {
        Args: {
          _decision: string
          _filter?: string
          _ids: string[]
          _job: string
        }
        Returns: Json
      }
      decide_pricing_proposals: {
        Args: { _approve: boolean; _ids: string[] }
        Returns: Json
      }
      delete_supplier_import: { Args: { _job: string }; Returns: undefined }
      fail_ai_job_item: {
        Args: { _error: string; _item: string; _worker: string }
        Returns: Json
      }
      gross_selling_price: { Args: { _amount: number }; Returns: number }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      merge_guest_cart: { Args: { _items: Json }; Returns: Json }
      my_order: { Args: { _order: string }; Returns: Json }
      my_orders: { Args: Record<PropertyKey, never>; Returns: Json }
      pause_ai_job: {
        Args: {
          _job: string
          _reason: string
          _resume_at?: string
          _worker: string
        }
        Returns: Json
      }
      pricing_profitability_summary: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      product_image_url: { Args: { _id: string }; Returns: string }
      publish_master_product: { Args: { _product: string }; Returns: string }
      published_image_paths: {
        Args: { _image: string }
        Returns: {
          storage_path: string
          thumb_path: string
        }[]
      }
      quote_cart: {
        Args: {
          _city?: string
          _delivery_method?: string
          _items: Json
          _locale: string
          _region?: string
        }
        Returns: Json
      }
      record_ai_translation: {
        Args: {
          _description: string
          _input_tokens: number
          _item: string
          _locale: string
          _output_tokens: number
          _title: string
          _worker: string
        }
        Returns: Json
      }
      reorder_product_images: {
        Args: { _ids: string[]; _product: string }
        Returns: undefined
      }
      require_admin: { Args: Record<PropertyKey, never>; Returns: undefined }
      rollback_supplier_import: { Args: { _job: string }; Returns: Json }
      rule_price: {
        Args: {
          _cost: number
          _method: string
          _rounding: string
          _value: number
        }
        Returns: number
      }
      sales_dashboard: { Args: { _from: string; _to: string }; Returns: Json }
      save_commerce_settings: { Args: { _settings: Json }; Returns: Json }
      save_delivery_rule: {
        Args: { _expected_updated_at?: string; _rule?: Json; _rule_id?: string }
        Returns: Json
      }
      save_pricing_rule: {
        Args: {
          _active: boolean
          _expected_updated_at: string
          _include_subcategories: boolean
          _max_cost: number
          _method: string
          _min_cost: number
          _name: string
          _priority: number
          _rounding: string
          _rule_id: string
          _scope: string
          _scope_value: string
          _value: number
        }
        Returns: Json
      }
      save_pricing_rule_v2: {
        Args: { _expected_updated_at: string; _rule: Json; _rule_id: string }
        Returns: Json
      }
      save_product: {
        Args: { _data: Json; _expected_updated_at: string; _product: string }
        Returns: Json
      }
      save_product_translations: {
        Args: {
          _expected_updated_at: string
          _lock?: boolean
          _product: string
          _translations: Json
        }
        Returns: Json
      }
      search_catalog: {
        Args: {
          _available: boolean
          _brands: string[]
          _category: string
          _locale: string
          _max: number
          _min: number
          _offers: boolean
          _page: number
          _page_size: number
          _q: string
          _sort: string
          _spec: string
        }
        Returns: Json
      }
      set_primary_product_image: {
        Args: { _image: string }
        Returns: undefined
      }
      stage_import_rows: {
        Args: { _job: string; _rows: Json; _token: string }
        Returns: Json
      }
      sync_product_primary_image: {
        Args: { _product: string }
        Returns: undefined
      }
      unpublish_master_product: {
        Args: { _product: string }
        Returns: undefined
      }
    }
    Enums: {
      app_role: "admin" | "moderator" | "user"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin", "moderator", "user"],
    },
  },
} as const
