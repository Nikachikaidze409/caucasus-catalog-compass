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
      enrichment_suggestions: {
        Row: {
          created_at: string
          created_by: string | null
          decided_at: string | null
          decided_by: string | null
          id: string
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
      pricing_proposals: {
        Row: {
          created_at: string
          current_price: number | null
          decided_at: string | null
          decided_by: string | null
          id: string
          manual_override: boolean
          product_id: string
          proposed_price: number
          rule_id: string | null
          status: string
          total_cost: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          current_price?: number | null
          decided_at?: string | null
          decided_by?: string | null
          id?: string
          manual_override?: boolean
          product_id: string
          proposed_price: number
          rule_id?: string | null
          status?: string
          total_cost: number
        }
        Update: {
          created_at?: string
          current_price?: number | null
          decided_at?: string | null
          decided_by?: string | null
          id?: string
          manual_override?: boolean
          product_id?: string
          proposed_price?: number
          rule_id?: string | null
          status?: string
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
        ]
      }
      pricing_rules: {
        Row: {
          active: boolean
          created_at: string
          created_by: string | null
          id: string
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
          id: string
          image_url: string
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
        }
        ComputedFields: never
        Insert: {
          additional_costs?: number
          brand: string
          category_id?: string | null
          corporate_price?: number | null
          created_at?: string
          id?: string
          image_url?: string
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
        }
        Update: {
          additional_costs?: number
          brand?: string
          category_id?: string | null
          corporate_price?: number | null
          created_at?: string
          id?: string
          image_url?: string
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
          account_type: string
          address: string
          company_id: string
          company_name: string
          created_at: string
          first_name: string
          id: string
          last_name: string
          phone: string
        }
        ComputedFields: never
        Insert: {
          account_type?: string
          address?: string
          company_id?: string
          company_name?: string
          created_at?: string
          first_name?: string
          id: string
          last_name?: string
          phone?: string
        }
        Update: {
          account_type?: string
          address?: string
          company_id?: string
          company_name?: string
          created_at?: string
          first_name?: string
          id?: string
          last_name?: string
          phone?: string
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
          supplier_product_id: string | null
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
          supplier_product_id?: string | null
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
          supplier_product_id?: string | null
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
      admin_dashboard_stats: { Args: Record<PropertyKey, never>; Returns: Json }
      calculate_pricing_proposals: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      classify_import_job: { Args: { _job: string }; Returns: Json }
      classify_import_job_base: { Args: { _job: string }; Returns: Json }
      commit_supplier_import: { Args: { _job: string }; Returns: Json }
      decide_pricing_proposals: {
        Args: { _approve: boolean; _ids: string[] }
        Returns: Json
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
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
