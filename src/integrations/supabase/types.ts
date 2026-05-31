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
    PostgrestVersion: "14.1"
  }
  public: {
    Tables: {
      coupons: {
        Row: {
          active: boolean
          code: string
          created_at: string
          current_uses: number
          discount_amount: number | null
          discount_percent: number | null
          expires_at: string | null
          id: string
          max_uses: number | null
          min_order: number | null
        }
        Insert: {
          active?: boolean
          code: string
          created_at?: string
          current_uses?: number
          discount_amount?: number | null
          discount_percent?: number | null
          expires_at?: string | null
          id?: string
          max_uses?: number | null
          min_order?: number | null
        }
        Update: {
          active?: boolean
          code?: string
          created_at?: string
          current_uses?: number
          discount_amount?: number | null
          discount_percent?: number | null
          expires_at?: string | null
          id?: string
          max_uses?: number | null
          min_order?: number | null
        }
        Relationships: []
      }
      delivery_zones: {
        Row: {
          active: boolean
          cep_prefix: string
          id: string
          minimum_order: number
          zone_name: string
        }
        Insert: {
          active?: boolean
          cep_prefix: string
          id?: string
          minimum_order?: number
          zone_name: string
        }
        Update: {
          active?: boolean
          cep_prefix?: string
          id?: string
          minimum_order?: number
          zone_name?: string
        }
        Relationships: []
      }
      order_items: {
        Row: {
          id: string
          order_id: string
          product_id: string
          name: string
          price: number
          quantity: number
        }
        Insert: {
          id?: string
          order_id: string
          product_id: string
          name: string
          price: number
          quantity?: number
        }
        Update: {
          id?: string
          order_id?: string
          product_id?: string
          name?: string
          price?: number
          quantity?: number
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
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      orders: {
        Row: {
          cep: string | null
          coupon_code: string | null
          created_at: string
          customer_address: string
          customer_cep: string
          customer_name: string
          customer_phone: string
          delivery_address: string | null
          delivery_date: string | null
          delivery_zone: string | null
          discount: number | null
          id: string
          payment_status: string | null
          status: Database["public"]["Enums"]["order_status"]
          stripe_session_id: string | null
          total: number
          user_id: string | null
        }
        Insert: {
          cep?: string | null
          coupon_code?: string | null
          created_at?: string
          customer_address: string
          customer_cep: string
          customer_name: string
          customer_phone: string
          delivery_address?: string | null
          delivery_date?: string | null
          delivery_zone?: string | null
          discount?: number | null
          id?: string
          payment_status?: string | null
          status?: Database["public"]["Enums"]["order_status"]
          stripe_session_id?: string | null
          total?: number
          user_id?: string | null
        }
        Update: {
          cep?: string | null
          coupon_code?: string | null
          created_at?: string
          customer_address?: string
          customer_cep?: string
          customer_name?: string
          customer_phone?: string
          delivery_address?: string | null
          delivery_date?: string | null
          delivery_zone?: string | null
          discount?: number | null
          id?: string
          payment_status?: string | null
          status?: Database["public"]["Enums"]["order_status"]
          stripe_session_id?: string | null
          total?: number
          user_id?: string | null
        }
        Relationships: []
      }
      producer_item_images: {
        Row: {
          created_at: string
          display_order: number
          id: string
          image_url: string
          item_id: string
        }
        Insert: {
          created_at?: string
          display_order?: number
          id?: string
          image_url: string
          item_id: string
        }
        Update: {
          created_at?: string
          display_order?: number
          id?: string
          image_url?: string
          item_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "producer_item_images_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "producer_items"
            referencedColumns: ["id"]
          },
        ]
      }
      producer_items: {
        Row: {
          category: string
          created_at: string
          id: string
          image_url: string | null
          in_season: boolean
          name: string
          producer_id: string
          review_notes: string | null
          reviewed_at: string | null
          status: string
          submitted_at: string | null
          unit: string
          weight_grams: number | null
        }
        Insert: {
          category?: string
          created_at?: string
          id?: string
          image_url?: string | null
          in_season?: boolean
          name: string
          producer_id: string
          review_notes?: string | null
          reviewed_at?: string | null
          status?: string
          submitted_at?: string | null
          unit?: string
          weight_grams?: number | null
        }
        Update: {
          category?: string
          created_at?: string
          id?: string
          image_url?: string | null
          in_season?: boolean
          name?: string
          producer_id?: string
          review_notes?: string | null
          reviewed_at?: string | null
          status?: string
          submitted_at?: string | null
          unit?: string
          weight_grams?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "producer_items_producer_id_fkey"
            columns: ["producer_id"]
            isOneToOne: false
            referencedRelation: "producers"
            referencedColumns: ["id"]
          },
        ]
      }
      producers: {
        Row: {
          created_at: string
          featured_product: string | null
          featured_this_week: boolean
          id: string
          image_url: string | null
          latitude: number | null
          location: string
          longitude: number | null
          main_products: string[] | null
          name: string
          origin_seal: string | null
          rating: number | null
          story: string | null
          sustainable_practices: string[] | null
          user_id: string | null
          years_active: number | null
        }
        Insert: {
          created_at?: string
          featured_product?: string | null
          featured_this_week?: boolean
          id?: string
          image_url?: string | null
          latitude?: number | null
          location: string
          longitude?: number | null
          main_products?: string[] | null
          name: string
          origin_seal?: string | null
          rating?: number | null
          story?: string | null
          sustainable_practices?: string[] | null
          user_id?: string | null
          years_active?: number | null
        }
        Update: {
          created_at?: string
          featured_product?: string | null
          featured_this_week?: boolean
          id?: string
          image_url?: string | null
          latitude?: number | null
          location?: string
          longitude?: number | null
          main_products?: string[] | null
          name?: string
          origin_seal?: string | null
          rating?: number | null
          story?: string | null
          sustainable_practices?: string[] | null
          user_id?: string | null
          years_active?: number | null
        }
        Relationships: []
      }
      products: {
        Row: {
          created_at: string
          description: string | null
          id: string
          image_url: string | null
          is_featured: boolean
          name: string
          price: number
          producer_id: string
          sku_type: Database["public"]["Enums"]["sku_type"]
        }
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          image_url?: string | null
          is_featured?: boolean
          name: string
          price: number
          producer_id: string
          sku_type: Database["public"]["Enums"]["sku_type"]
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          image_url?: string | null
          is_featured?: boolean
          name?: string
          price?: number
          producer_id?: string
          sku_type?: Database["public"]["Enums"]["sku_type"]
        }
        Relationships: [
          {
            foreignKeyName: "products_producer_id_fkey"
            columns: ["producer_id"]
            isOneToOne: false
            referencedRelation: "producers"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          address: string | null
          avatar_url: string | null
          cep: string | null
          created_at: string
          full_name: string | null
          id: string
          phone: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          address?: string | null
          avatar_url?: string | null
          cep?: string | null
          created_at?: string
          full_name?: string | null
          id?: string
          phone?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          address?: string | null
          avatar_url?: string | null
          cep?: string | null
          created_at?: string
          full_name?: string | null
          id?: string
          phone?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      reviews: {
        Row: {
          comment: string | null
          created_at: string
          id: string
          product_id: string
          rating: number
          user_id: string
        }
        Insert: {
          comment?: string | null
          created_at?: string
          id?: string
          product_id: string
          rating: number
          user_id: string
        }
        Update: {
          comment?: string | null
          created_at?: string
          id?: string
          product_id?: string
          rating?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "reviews_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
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
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      order_has_producer_products: {
        Args: { _order_id: string; _user_id: string }
        Returns: boolean
      }
      order_item_belongs_to_producer: {
        Args: { _product_id: string; _user_id: string }
        Returns: boolean
      }
    }
    Enums: {
      app_role: "admin" | "user" | "producer"
      order_status:
        | "pending"
        | "confirmed"
        | "preparing"
        | "delivering"
        | "delivered"
        | "cancelled"
      sku_type: "cesta_pequena" | "cesta_media" | "mix_curado"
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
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
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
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
      app_role: ["admin", "user", "producer"],
      order_status: [
        "pending",
        "confirmed",
        "preparing",
        "delivering",
        "delivered",
        "cancelled",
      ],
      sku_type: ["cesta_pequena", "cesta_media", "mix_curado"],
    },
  },
} as const
