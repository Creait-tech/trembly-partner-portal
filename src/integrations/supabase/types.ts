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
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      accommodation_categories: {
        Row: {
          active: boolean
          code: string
          created_at: string
          description: string | null
          id: string
          name: string
          sort_order: number
          standard_positions: number
          suggested_price_cents: number
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          code: string
          created_at?: string
          description?: string | null
          id?: string
          name: string
          sort_order?: number
          standard_positions?: number
          suggested_price_cents?: number
        }
        Update: {
          active?: boolean
          code?: string
          created_at?: string
          description?: string | null
          id?: string
          name?: string
          sort_order?: number
          standard_positions?: number
          suggested_price_cents?: number
        }
        Relationships: []
      }
      accommodation_units: {
        Row: {
          accessibility_info: string | null
          active: boolean
          bathroom: string | null
          bed_type: string | null
          cabin_number: string | null
          category_id: string | null
          created_at: string
          host_reserved: boolean
          id: string
          maintenance_status: string
          occupancy_limit: number
          privacy_level: string | null
          room_label: string | null
        }
        ComputedFields: never
        Insert: {
          accessibility_info?: string | null
          active?: boolean
          bathroom?: string | null
          bed_type?: string | null
          cabin_number?: string | null
          category_id?: string | null
          created_at?: string
          host_reserved?: boolean
          id?: string
          maintenance_status?: string
          occupancy_limit?: number
          privacy_level?: string | null
          room_label?: string | null
        }
        Update: {
          accessibility_info?: string | null
          active?: boolean
          bathroom?: string | null
          bed_type?: string | null
          cabin_number?: string | null
          category_id?: string | null
          created_at?: string
          host_reserved?: boolean
          id?: string
          maintenance_status?: string
          occupancy_limit?: number
          privacy_level?: string | null
          room_label?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "accommodation_units_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "accommodation_categories"
            referencedColumns: ["id"]
          },
        ]
      }
      audit_history: {
        Row: {
          action: string
          created_at: string
          details: Json | null
          entity_id: string | null
          entity_type: string | null
          event_id: string | null
          id: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          created_at?: string
          details?: Json | null
          entity_id?: string | null
          entity_type?: string | null
          event_id?: string | null
          id?: string
          user_id?: string | null
        }
        Update: {
          action?: string
          created_at?: string
          details?: Json | null
          entity_id?: string | null
          entity_type?: string | null
          event_id?: string | null
          id?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "audit_history_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "retreat_events"
            referencedColumns: ["id"]
          },
        ]
      }
      avatar_responses: {
        Row: {
          answer: string | null
          event_id: string | null
          id: string
          question_id: string
          status: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          answer?: string | null
          event_id?: string | null
          id?: string
          question_id: string
          status?: string
          updated_at?: string
          user_id?: string
        }
        Update: {
          answer?: string | null
          event_id?: string | null
          id?: string
          question_id?: string
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      catering_packages: {
        Row: {
          active: boolean
          code: string
          created_at: string
          description: string | null
          id: string
          name: string
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          code: string
          created_at?: string
          description?: string | null
          id?: string
          name: string
          sort_order?: number
        }
        Update: {
          active?: boolean
          code?: string
          created_at?: string
          description?: string | null
          id?: string
          name?: string
          sort_order?: number
        }
        Relationships: []
      }
      equipment_inventory: {
        Row: {
          category: string | null
          condition: string
          created_at: string
          id: string
          maintenance_requirements: string | null
          name: string
          quantity_available: number
          quantity_owned: number
          storage_location: string | null
        }
        ComputedFields: never
        Insert: {
          category?: string | null
          condition?: string
          created_at?: string
          id?: string
          maintenance_requirements?: string | null
          name: string
          quantity_available?: number
          quantity_owned?: number
          storage_location?: string | null
        }
        Update: {
          category?: string | null
          condition?: string
          created_at?: string
          id?: string
          maintenance_requirements?: string | null
          name?: string
          quantity_available?: number
          quantity_owned?: number
          storage_location?: string | null
        }
        Relationships: []
      }
      event_financial_line_items: {
        Row: {
          amount_cents: number
          amount_max_cents: number | null
          amount_min_cents: number | null
          category: string
          created_at: string
          event_id: string
          id: string
          is_estimate: boolean
          is_unpriced: boolean
          label: string
          selection_id: string | null
        }
        ComputedFields: never
        Insert: {
          amount_cents?: number
          amount_max_cents?: number | null
          amount_min_cents?: number | null
          category: string
          created_at?: string
          event_id: string
          id?: string
          is_estimate?: boolean
          is_unpriced?: boolean
          label: string
          selection_id?: string | null
        }
        Update: {
          amount_cents?: number
          amount_max_cents?: number | null
          amount_min_cents?: number | null
          category?: string
          created_at?: string
          event_id?: string
          id?: string
          is_estimate?: boolean
          is_unpriced?: boolean
          label?: string
          selection_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "event_financial_line_items_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "retreat_events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_financial_line_items_selection_id_fkey"
            columns: ["selection_id"]
            isOneToOne: false
            referencedRelation: "event_service_selections"
            referencedColumns: ["id"]
          },
        ]
      }
      event_memberships: {
        Row: {
          created_at: string
          event_id: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          event_id: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          event_id?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "event_memberships_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "retreat_events"
            referencedColumns: ["id"]
          },
        ]
      }
      event_service_selections: {
        Row: {
          approval_status: Database["public"]["Enums"]["approval_status"]
          confirmed_price_cents: number | null
          created_at: string
          estimated_price_cents: number | null
          event_id: string
          follow_up: Json | null
          hours: number | null
          id: string
          participants: number | null
          pricing_method: Database["public"]["Enums"]["pricing_method"]
          quantity: number
          service_id: string
          sessions: number | null
        }
        ComputedFields: never
        Insert: {
          approval_status?: Database["public"]["Enums"]["approval_status"]
          confirmed_price_cents?: number | null
          created_at?: string
          estimated_price_cents?: number | null
          event_id: string
          follow_up?: Json | null
          hours?: number | null
          id?: string
          participants?: number | null
          pricing_method: Database["public"]["Enums"]["pricing_method"]
          quantity?: number
          service_id: string
          sessions?: number | null
        }
        Update: {
          approval_status?: Database["public"]["Enums"]["approval_status"]
          confirmed_price_cents?: number | null
          created_at?: string
          estimated_price_cents?: number | null
          event_id?: string
          follow_up?: Json | null
          hours?: number | null
          id?: string
          participants?: number | null
          pricing_method?: Database["public"]["Enums"]["pricing_method"]
          quantity?: number
          service_id?: string
          sessions?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "event_service_selections_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "retreat_events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_service_selections_service_id_fkey"
            columns: ["service_id"]
            isOneToOne: false
            referencedRelation: "services"
            referencedColumns: ["id"]
          },
        ]
      }
      event_tasks: {
        Row: {
          actual_deadline: string | null
          assigned_user_id: string | null
          created_at: string
          dependencies: string | null
          description: string | null
          event_id: string
          evidence: string | null
          id: string
          name: string
          not_applicable_reason: string | null
          responsible_role: Database["public"]["Enums"]["app_role"]
          stage: Database["public"]["Enums"]["app_stage"] | null
          status: Database["public"]["Enums"]["task_status"]
          suggested_deadline: string | null
          template_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          actual_deadline?: string | null
          assigned_user_id?: string | null
          created_at?: string
          dependencies?: string | null
          description?: string | null
          event_id: string
          evidence?: string | null
          id?: string
          name: string
          not_applicable_reason?: string | null
          responsible_role?: Database["public"]["Enums"]["app_role"]
          stage?: Database["public"]["Enums"]["app_stage"] | null
          status?: Database["public"]["Enums"]["task_status"]
          suggested_deadline?: string | null
          template_id?: string | null
          updated_at?: string
        }
        Update: {
          actual_deadline?: string | null
          assigned_user_id?: string | null
          created_at?: string
          dependencies?: string | null
          description?: string | null
          event_id?: string
          evidence?: string | null
          id?: string
          name?: string
          not_applicable_reason?: string | null
          responsible_role?: Database["public"]["Enums"]["app_role"]
          stage?: Database["public"]["Enums"]["app_stage"] | null
          status?: Database["public"]["Enums"]["task_status"]
          suggested_deadline?: string | null
          template_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "event_tasks_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "retreat_events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_tasks_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "task_templates"
            referencedColumns: ["id"]
          },
        ]
      }
      meal_rates: {
        Row: {
          catering_package_id: string | null
          created_at: string
          delivery_charge_cents: number | null
          id: string
          meal_type: string
          min_charge_cents: number | null
          rate_cents: number
          service_fee_percent: number | null
          staffing_charge_cents: number | null
        }
        ComputedFields: never
        Insert: {
          catering_package_id?: string | null
          created_at?: string
          delivery_charge_cents?: number | null
          id?: string
          meal_type: string
          min_charge_cents?: number | null
          rate_cents: number
          service_fee_percent?: number | null
          staffing_charge_cents?: number | null
        }
        Update: {
          catering_package_id?: string | null
          created_at?: string
          delivery_charge_cents?: number | null
          id?: string
          meal_type?: string
          min_charge_cents?: number | null
          rate_cents?: number
          service_fee_percent?: number | null
          staffing_charge_cents?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "meal_rates_catering_package_id_fkey"
            columns: ["catering_package_id"]
            isOneToOne: false
            referencedRelation: "catering_packages"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          body: string | null
          created_at: string
          event_id: string | null
          id: string
          read: boolean
          title: string
          type: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          body?: string | null
          created_at?: string
          event_id?: string | null
          id?: string
          read?: boolean
          title: string
          type: string
          user_id: string
        }
        Update: {
          body?: string | null
          created_at?: string
          event_id?: string | null
          id?: string
          read?: boolean
          title?: string
          type?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "retreat_events"
            referencedColumns: ["id"]
          },
        ]
      }
      package_inclusions: {
        Row: {
          id: string
          inclusion_type: Database["public"]["Enums"]["service_inclusion"]
          package_id: string
          required: boolean
          service_id: string | null
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          id?: string
          inclusion_type?: Database["public"]["Enums"]["service_inclusion"]
          package_id: string
          required?: boolean
          service_id?: string | null
          sort_order?: number
        }
        Update: {
          id?: string
          inclusion_type?: Database["public"]["Enums"]["service_inclusion"]
          package_id?: string
          required?: boolean
          service_id?: string | null
          sort_order?: number
        }
        Relationships: [
          {
            foreignKeyName: "package_inclusions_package_id_fkey"
            columns: ["package_id"]
            isOneToOne: false
            referencedRelation: "packages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "package_inclusions_service_id_fkey"
            columns: ["service_id"]
            isOneToOne: false
            referencedRelation: "services"
            referencedColumns: ["id"]
          },
        ]
      }
      packages: {
        Row: {
          active: boolean
          avatar_required: boolean
          base_price_cents: number
          code: string
          created_at: string
          description: string | null
          first_screen: string | null
          id: string
          is_ticketed: boolean
          minimum_duration_nights: number
          name: string
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          avatar_required?: boolean
          base_price_cents?: number
          code: string
          created_at?: string
          description?: string | null
          first_screen?: string | null
          id?: string
          is_ticketed?: boolean
          minimum_duration_nights?: number
          name: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          active?: boolean
          avatar_required?: boolean
          base_price_cents?: number
          code?: string
          created_at?: string
          description?: string | null
          first_screen?: string | null
          id?: string
          is_ticketed?: boolean
          minimum_duration_nights?: number
          name?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      policies: {
        Row: {
          area: string
          created_at: string
          id: string
          name: string
          status: Database["public"]["Enums"]["policy_status"]
          terms: string | null
        }
        ComputedFields: never
        Insert: {
          area: string
          created_at?: string
          id?: string
          name: string
          status?: Database["public"]["Enums"]["policy_status"]
          terms?: string | null
        }
        Update: {
          area?: string
          created_at?: string
          id?: string
          name?: string
          status?: Database["public"]["Enums"]["policy_status"]
          terms?: string | null
        }
        Relationships: []
      }
      profitability_scenarios: {
        Row: {
          approval_status: Database["public"]["Enums"]["approval_status"]
          break_even_guests: number | null
          created_at: string
          desired_profit_cents: number | null
          duration_nights: number | null
          event_id: string
          expected_attendance: number | null
          fixed_costs_cents: number
          id: string
          is_official: boolean
          mode: string
          name: string
          processing_fee_percent: number
          profit_margin_percent: number | null
          projected_profit_cents: number | null
          projected_revenue_cents: number | null
          ticket_config: Json | null
          variable_costs_cents: number
        }
        ComputedFields: never
        Insert: {
          approval_status?: Database["public"]["Enums"]["approval_status"]
          break_even_guests?: number | null
          created_at?: string
          desired_profit_cents?: number | null
          duration_nights?: number | null
          event_id: string
          expected_attendance?: number | null
          fixed_costs_cents?: number
          id?: string
          is_official?: boolean
          mode?: string
          name: string
          processing_fee_percent?: number
          profit_margin_percent?: number | null
          projected_profit_cents?: number | null
          projected_revenue_cents?: number | null
          ticket_config?: Json | null
          variable_costs_cents?: number
        }
        Update: {
          approval_status?: Database["public"]["Enums"]["approval_status"]
          break_even_guests?: number | null
          created_at?: string
          desired_profit_cents?: number | null
          duration_nights?: number | null
          event_id?: string
          expected_attendance?: number | null
          fixed_costs_cents?: number
          id?: string
          is_official?: boolean
          mode?: string
          name?: string
          processing_fee_percent?: number
          profit_margin_percent?: number | null
          projected_profit_cents?: number | null
          projected_revenue_cents?: number | null
          ticket_config?: Json | null
          variable_costs_cents?: number
        }
        Relationships: [
          {
            foreignKeyName: "profitability_scenarios_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "retreat_events"
            referencedColumns: ["id"]
          },
        ]
      }
      question_items: {
        Row: {
          answer_type: string
          example: string | null
          guidance: string | null
          id: string
          question_code: string
          question_text: string
          questionnaire_id: string
          required: boolean
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          answer_type?: string
          example?: string | null
          guidance?: string | null
          id?: string
          question_code: string
          question_text: string
          questionnaire_id: string
          required?: boolean
          sort_order?: number
        }
        Update: {
          answer_type?: string
          example?: string | null
          guidance?: string | null
          id?: string
          question_code?: string
          question_text?: string
          questionnaire_id?: string
          required?: boolean
          sort_order?: number
        }
        Relationships: [
          {
            foreignKeyName: "question_items_questionnaire_id_fkey"
            columns: ["questionnaire_id"]
            isOneToOne: false
            referencedRelation: "questionnaire_templates"
            referencedColumns: ["id"]
          },
        ]
      }
      questionnaire_templates: {
        Row: {
          active: boolean
          code: string
          created_at: string
          description: string | null
          id: string
          name: string
          package_id: string | null
          question_count: number
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          code: string
          created_at?: string
          description?: string | null
          id?: string
          name: string
          package_id?: string | null
          question_count?: number
        }
        Update: {
          active?: boolean
          code?: string
          created_at?: string
          description?: string | null
          id?: string
          name?: string
          package_id?: string | null
          question_count?: number
        }
        Relationships: [
          {
            foreignKeyName: "questionnaire_templates_package_id_fkey"
            columns: ["package_id"]
            isOneToOne: false
            referencedRelation: "packages"
            referencedColumns: ["id"]
          },
        ]
      }
      resources: {
        Row: {
          created_at: string
          description: string | null
          id: string
          package_id: string | null
          published: boolean
          sort_order: number
          stage: Database["public"]["Enums"]["app_stage"] | null
          title: string
          type: string
          url: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          package_id?: string | null
          published?: boolean
          sort_order?: number
          stage?: Database["public"]["Enums"]["app_stage"] | null
          title: string
          type: string
          url?: string | null
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          package_id?: string | null
          published?: boolean
          sort_order?: number
          stage?: Database["public"]["Enums"]["app_stage"] | null
          title?: string
          type?: string
          url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "resources_package_id_fkey"
            columns: ["package_id"]
            isOneToOne: false
            referencedRelation: "packages"
            referencedColumns: ["id"]
          },
        ]
      }
      retreat_events: {
        Row: {
          approved_discount_percent: number
          arrival_date: string | null
          contract_signed_date: string | null
          contracted_fee_cents: number | null
          created_at: string
          current_stage: Database["public"]["Enums"]["app_stage"]
          departure_date: string | null
          event_id: string | null
          host_count: number
          id: string
          name: string
          nonpaying_participants: number
          notes: string | null
          package_id: string | null
          paying_guest_count: number
          planning_progress: number
          property_config: string | null
          staff_count: number
          status: Database["public"]["Enums"]["event_status"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          approved_discount_percent?: number
          arrival_date?: string | null
          contract_signed_date?: string | null
          contracted_fee_cents?: number | null
          created_at?: string
          current_stage?: Database["public"]["Enums"]["app_stage"]
          departure_date?: string | null
          event_id?: string | null
          host_count?: number
          id?: string
          name: string
          nonpaying_participants?: number
          notes?: string | null
          package_id?: string | null
          paying_guest_count?: number
          planning_progress?: number
          property_config?: string | null
          staff_count?: number
          status?: Database["public"]["Enums"]["event_status"]
          updated_at?: string
        }
        Update: {
          approved_discount_percent?: number
          arrival_date?: string | null
          contract_signed_date?: string | null
          contracted_fee_cents?: number | null
          created_at?: string
          current_stage?: Database["public"]["Enums"]["app_stage"]
          departure_date?: string | null
          event_id?: string | null
          host_count?: number
          id?: string
          name?: string
          nonpaying_participants?: number
          notes?: string | null
          package_id?: string | null
          paying_guest_count?: number
          planning_progress?: number
          property_config?: string | null
          staff_count?: number
          status?: Database["public"]["Enums"]["event_status"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "retreat_events_package_id_fkey"
            columns: ["package_id"]
            isOneToOne: false
            referencedRelation: "packages"
            referencedColumns: ["id"]
          },
        ]
      }
      service_categories: {
        Row: {
          created_at: string
          id: string
          name: string
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          name: string
          sort_order?: number
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          sort_order?: number
        }
        Relationships: []
      }
      service_pricing: {
        Row: {
          created_at: string
          effective_from: string
          effective_to: string | null
          id: string
          internal_cost_cents: number | null
          min_charge_cents: number | null
          package_id: string | null
          pricing_method: Database["public"]["Enums"]["pricing_method"]
          selling_price_cents: number | null
          service_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          effective_from?: string
          effective_to?: string | null
          id?: string
          internal_cost_cents?: number | null
          min_charge_cents?: number | null
          package_id?: string | null
          pricing_method: Database["public"]["Enums"]["pricing_method"]
          selling_price_cents?: number | null
          service_id: string
        }
        Update: {
          created_at?: string
          effective_from?: string
          effective_to?: string | null
          id?: string
          internal_cost_cents?: number | null
          min_charge_cents?: number | null
          package_id?: string | null
          pricing_method?: Database["public"]["Enums"]["pricing_method"]
          selling_price_cents?: number | null
          service_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "service_pricing_package_id_fkey"
            columns: ["package_id"]
            isOneToOne: false
            referencedRelation: "packages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "service_pricing_service_id_fkey"
            columns: ["service_id"]
            isOneToOne: false
            referencedRelation: "services"
            referencedColumns: ["id"]
          },
        ]
      }
      services: {
        Row: {
          active: boolean
          applicable_taxes: Json | null
          cancellation_conditions: string | null
          category_id: string | null
          created_at: string
          equipment_requirements: Json | null
          estimated_price_cents: number | null
          estimated_price_max_cents: number | null
          estimated_price_min_cents: number | null
          id: string
          image_url: string | null
          internal_cost_cents: number | null
          internal_description: string | null
          max_participants: number | null
          min_charge_cents: number | null
          min_participants: number | null
          name: string
          price_display: Database["public"]["Enums"]["price_display"]
          pricing_method: Database["public"]["Enums"]["pricing_method"]
          public_description: string | null
          quantity_restrictions: Json | null
          required_approval_steps: string | null
          required_vendor_qualifications: string | null
          session_duration_minutes: number | null
          sort_order: number
          staffing_requirements: string | null
          updated_at: string
          weather_contingency: string | null
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          applicable_taxes?: Json | null
          cancellation_conditions?: string | null
          category_id?: string | null
          created_at?: string
          equipment_requirements?: Json | null
          estimated_price_cents?: number | null
          estimated_price_max_cents?: number | null
          estimated_price_min_cents?: number | null
          id?: string
          image_url?: string | null
          internal_cost_cents?: number | null
          internal_description?: string | null
          max_participants?: number | null
          min_charge_cents?: number | null
          min_participants?: number | null
          name: string
          price_display?: Database["public"]["Enums"]["price_display"]
          pricing_method?: Database["public"]["Enums"]["pricing_method"]
          public_description?: string | null
          quantity_restrictions?: Json | null
          required_approval_steps?: string | null
          required_vendor_qualifications?: string | null
          session_duration_minutes?: number | null
          sort_order?: number
          staffing_requirements?: string | null
          updated_at?: string
          weather_contingency?: string | null
        }
        Update: {
          active?: boolean
          applicable_taxes?: Json | null
          cancellation_conditions?: string | null
          category_id?: string | null
          created_at?: string
          equipment_requirements?: Json | null
          estimated_price_cents?: number | null
          estimated_price_max_cents?: number | null
          estimated_price_min_cents?: number | null
          id?: string
          image_url?: string | null
          internal_cost_cents?: number | null
          internal_description?: string | null
          max_participants?: number | null
          min_charge_cents?: number | null
          min_participants?: number | null
          name?: string
          price_display?: Database["public"]["Enums"]["price_display"]
          pricing_method?: Database["public"]["Enums"]["pricing_method"]
          public_description?: string | null
          quantity_restrictions?: Json | null
          required_approval_steps?: string | null
          required_vendor_qualifications?: string | null
          session_duration_minutes?: number | null
          sort_order?: number
          staffing_requirements?: string | null
          updated_at?: string
          weather_contingency?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "services_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "service_categories"
            referencedColumns: ["id"]
          },
        ]
      }
      task_templates: {
        Row: {
          action: string
          active: boolean
          applicability: string | null
          created_at: string
          done_when: string | null
          id: string
          journey_stage: string | null
          phase: string | null
          prerequisites: string | null
          responsible_role: Database["public"]["Enums"]["app_role"] | null
          route: string | null
          sort_key: number
          stage: Database["public"]["Enums"]["app_stage"] | null
          template_code: string
        }
        ComputedFields: never
        Insert: {
          action: string
          active?: boolean
          applicability?: string | null
          created_at?: string
          done_when?: string | null
          id?: string
          journey_stage?: string | null
          phase?: string | null
          prerequisites?: string | null
          responsible_role?: Database["public"]["Enums"]["app_role"] | null
          route?: string | null
          sort_key?: number
          stage?: Database["public"]["Enums"]["app_stage"] | null
          template_code: string
        }
        Update: {
          action?: string
          active?: boolean
          applicability?: string | null
          created_at?: string
          done_when?: string | null
          id?: string
          journey_stage?: string | null
          phase?: string | null
          prerequisites?: string | null
          responsible_role?: Database["public"]["Enums"]["app_role"] | null
          route?: string | null
          sort_key?: number
          stage?: Database["public"]["Enums"]["app_stage"] | null
          template_code?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      vendor_credentials: {
        Row: {
          created_at: string
          credential_type: string
          document_url: string | null
          expiration_date: string | null
          id: string
          vendor_id: string
          verified: boolean
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          credential_type: string
          document_url?: string | null
          expiration_date?: string | null
          id?: string
          vendor_id: string
          verified?: boolean
        }
        Update: {
          created_at?: string
          credential_type?: string
          document_url?: string | null
          expiration_date?: string | null
          id?: string
          vendor_id?: string
          verified?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "vendor_credentials_vendor_id_fkey"
            columns: ["vendor_id"]
            isOneToOne: false
            referencedRelation: "vendors"
            referencedColumns: ["id"]
          },
        ]
      }
      vendors: {
        Row: {
          active: boolean
          approval_status: Database["public"]["Enums"]["vendor_approval"]
          business_name: string | null
          contact_email: string | null
          contact_name: string | null
          contact_phone: string | null
          created_at: string
          display_name: string
          id: string
          performance_notes: string | null
          service_area: string | null
          service_categories: string[] | null
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          approval_status?: Database["public"]["Enums"]["vendor_approval"]
          business_name?: string | null
          contact_email?: string | null
          contact_name?: string | null
          contact_phone?: string | null
          created_at?: string
          display_name: string
          id?: string
          performance_notes?: string | null
          service_area?: string | null
          service_categories?: string[] | null
        }
        Update: {
          active?: boolean
          approval_status?: Database["public"]["Enums"]["vendor_approval"]
          business_name?: string | null
          contact_email?: string | null
          contact_name?: string | null
          contact_phone?: string | null
          created_at?: string
          display_name?: string
          id?: string
          performance_notes?: string | null
          service_area?: string | null
          service_categories?: string[] | null
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      grant_demo_admin: { Args: Record<PropertyKey, never>; Returns: undefined }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
    }
    Enums: {
      app_role:
        | "host"
        | "coordinator"
        | "admin"
        | "finance"
        | "property_ops"
        | "guest_services"
      app_stage:
        | "getting_started"
        | "design"
        | "pricing_experiences"
        | "launch_enrollment"
        | "prepare"
        | "closeout"
      approval_status:
        | "draft"
        | "submitted"
        | "pending"
        | "approved"
        | "rejected"
        | "escalated"
      event_status:
        | "draft"
        | "active"
        | "contracted"
        | "planning"
        | "open"
        | "closed"
        | "archived"
      policy_status: "draft" | "approved"
      price_display: "fixed" | "starting" | "range" | "quote_required"
      pricing_method:
        | "flat"
        | "per_person"
        | "per_session"
        | "per_hour"
        | "per_day"
        | "per_night"
        | "per_meal"
        | "per_vehicle"
        | "per_trip"
        | "per_item"
        | "per_equipment_unit"
        | "tiered"
        | "min_charge"
        | "custom_quote"
      service_inclusion:
        | "included"
        | "optional"
        | "excluded"
        | "separately_charged"
      task_status:
        | "not_started"
        | "in_progress"
        | "waiting"
        | "blocked"
        | "done"
        | "not_applicable"
      vendor_approval:
        | "pending"
        | "needs_info"
        | "approved"
        | "declined"
        | "expired"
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
      app_role: [
        "host",
        "coordinator",
        "admin",
        "finance",
        "property_ops",
        "guest_services",
      ],
      app_stage: [
        "getting_started",
        "design",
        "pricing_experiences",
        "launch_enrollment",
        "prepare",
        "closeout",
      ],
      approval_status: [
        "draft",
        "submitted",
        "pending",
        "approved",
        "rejected",
        "escalated",
      ],
      event_status: [
        "draft",
        "active",
        "contracted",
        "planning",
        "open",
        "closed",
        "archived",
      ],
      policy_status: ["draft", "approved"],
      price_display: ["fixed", "starting", "range", "quote_required"],
      pricing_method: [
        "flat",
        "per_person",
        "per_session",
        "per_hour",
        "per_day",
        "per_night",
        "per_meal",
        "per_vehicle",
        "per_trip",
        "per_item",
        "per_equipment_unit",
        "tiered",
        "min_charge",
        "custom_quote",
      ],
      service_inclusion: [
        "included",
        "optional",
        "excluded",
        "separately_charged",
      ],
      task_status: [
        "not_started",
        "in_progress",
        "waiting",
        "blocked",
        "done",
        "not_applicable",
      ],
      vendor_approval: [
        "pending",
        "needs_info",
        "approved",
        "declined",
        "expired",
      ],
    },
  },
} as const
