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
    PostgrestVersion: "14.17"
  }
  public: {
    Tables: {
      ai_service_state: {
        Row: {
          id: string
          paused: boolean
          reason: string | null
          updated_at: string
        }
        Insert: {
          id: string
          paused?: boolean
          reason?: string | null
          updated_at?: string
        }
        Update: {
          id?: string
          paused?: boolean
          reason?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      audit_logs: {
        Row: {
          action: string
          created_at: string
          entity_id: string | null
          entity_type: string
          id: string
          new_data: Json | null
          old_data: Json | null
          shipment_id: string | null
          user_id: string | null
        }
        Insert: {
          action: string
          created_at?: string
          entity_id?: string | null
          entity_type: string
          id?: string
          new_data?: Json | null
          old_data?: Json | null
          shipment_id?: string | null
          user_id?: string | null
        }
        Update: {
          action?: string
          created_at?: string
          entity_id?: string | null
          entity_type?: string
          id?: string
          new_data?: Json | null
          old_data?: Json | null
          shipment_id?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "audit_logs_shipment_id_fkey"
            columns: ["shipment_id"]
            isOneToOne: false
            referencedRelation: "shipments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "audit_logs_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      customers: {
        Row: {
          address: string | null
          contact_email: string | null
          contact_phone: string | null
          created_at: string
          id: string
          name: string
          npwp: string | null
          updated_at: string
        }
        Insert: {
          address?: string | null
          contact_email?: string | null
          contact_phone?: string | null
          created_at?: string
          id?: string
          name: string
          npwp?: string | null
          updated_at?: string
        }
        Update: {
          address?: string | null
          contact_email?: string | null
          contact_phone?: string | null
          created_at?: string
          id?: string
          name?: string
          npwp?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      customs_responses: {
        Row: {
          created_by: string | null
          id: string
          is_override: boolean
          message: string | null
          received_at: string
          response_code: string
          response_payload: Json
          route: Database["public"]["Enums"]["customs_route"] | null
          shipment_id: string
        }
        Insert: {
          created_by?: string | null
          id?: string
          is_override?: boolean
          message?: string | null
          received_at?: string
          response_code: string
          response_payload?: Json
          route?: Database["public"]["Enums"]["customs_route"] | null
          shipment_id: string
        }
        Update: {
          created_by?: string | null
          id?: string
          is_override?: boolean
          message?: string | null
          received_at?: string
          response_code?: string
          response_payload?: Json
          route?: Database["public"]["Enums"]["customs_route"] | null
          shipment_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "customs_responses_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "customs_responses_shipment_id_fkey"
            columns: ["shipment_id"]
            isOneToOne: false
            referencedRelation: "shipments"
            referencedColumns: ["id"]
          },
        ]
      }
      delivery_orders: {
        Row: {
          created_at: string
          do_number: string | null
          expiry_date: string | null
          id: string
          notes: string | null
          pickup_location: string | null
          release_date: string | null
          shipment_id: string
          shipping_line: string | null
          status: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          do_number?: string | null
          expiry_date?: string | null
          id?: string
          notes?: string | null
          pickup_location?: string | null
          release_date?: string | null
          shipment_id: string
          shipping_line?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          do_number?: string | null
          expiry_date?: string | null
          id?: string
          notes?: string | null
          pickup_location?: string | null
          release_date?: string | null
          shipment_id?: string
          shipping_line?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "delivery_orders_shipment_id_fkey"
            columns: ["shipment_id"]
            isOneToOne: true
            referencedRelation: "shipments"
            referencedColumns: ["id"]
          },
        ]
      }
      document_requests: {
        Row: {
          created_at: string
          document_type: string
          id: string
          message: string
          requested_by: string | null
          resolved_at: string | null
          shipment_id: string
          status: string
        }
        Insert: {
          created_at?: string
          document_type: string
          id?: string
          message: string
          requested_by?: string | null
          resolved_at?: string | null
          shipment_id: string
          status?: string
        }
        Update: {
          created_at?: string
          document_type?: string
          id?: string
          message?: string
          requested_by?: string | null
          resolved_at?: string | null
          shipment_id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "document_requests_requested_by_fkey"
            columns: ["requested_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "document_requests_shipment_id_fkey"
            columns: ["shipment_id"]
            isOneToOne: false
            referencedRelation: "shipments"
            referencedColumns: ["id"]
          },
        ]
      }
      exceptions: {
        Row: {
          assigned_to: string | null
          created_at: string
          description: string | null
          due_at: string | null
          exception_type: string
          id: string
          resolution_notes: string | null
          resolved_at: string | null
          severity: Database["public"]["Enums"]["severity_level"]
          shipment_id: string
          status: string
          title: string
          updated_at: string
        }
        Insert: {
          assigned_to?: string | null
          created_at?: string
          description?: string | null
          due_at?: string | null
          exception_type: string
          id?: string
          resolution_notes?: string | null
          resolved_at?: string | null
          severity?: Database["public"]["Enums"]["severity_level"]
          shipment_id: string
          status?: string
          title: string
          updated_at?: string
        }
        Update: {
          assigned_to?: string | null
          created_at?: string
          description?: string | null
          due_at?: string | null
          exception_type?: string
          id?: string
          resolution_notes?: string | null
          resolved_at?: string | null
          severity?: Database["public"]["Enums"]["severity_level"]
          shipment_id?: string
          status?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "exceptions_assigned_to_fkey"
            columns: ["assigned_to"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "exceptions_shipment_id_fkey"
            columns: ["shipment_id"]
            isOneToOne: false
            referencedRelation: "shipments"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          created_at: string
          id: string
          is_read: boolean
          message: string
          notification_type: string
          shipment_id: string | null
          title: string
          user_id: string | null
        }
        Insert: {
          created_at?: string
          id?: string
          is_read?: boolean
          message: string
          notification_type?: string
          shipment_id?: string | null
          title: string
          user_id?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          is_read?: boolean
          message?: string
          notification_type?: string
          shipment_id?: string | null
          title?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "notifications_shipment_id_fkey"
            columns: ["shipment_id"]
            isOneToOne: false
            referencedRelation: "shipments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notifications_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      payments: {
        Row: {
          amount: number
          created_at: string
          currency: string
          due_date: string | null
          id: string
          paid_at: string | null
          payment_type: string
          reference_no: string | null
          shipment_id: string
          status: string
          updated_at: string
        }
        Insert: {
          amount?: number
          created_at?: string
          currency?: string
          due_date?: string | null
          id?: string
          paid_at?: string | null
          payment_type: string
          reference_no?: string | null
          shipment_id: string
          status?: string
          updated_at?: string
        }
        Update: {
          amount?: number
          created_at?: string
          currency?: string
          due_date?: string | null
          id?: string
          paid_at?: string | null
          payment_type?: string
          reference_no?: string | null
          shipment_id?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "payments_shipment_id_fkey"
            columns: ["shipment_id"]
            isOneToOne: false
            referencedRelation: "shipments"
            referencedColumns: ["id"]
          },
        ]
      }
      pib_submissions: {
        Row: {
          created_at: string
          customs_value: number | null
          hs_codes: string[] | null
          id: string
          pib_number: string | null
          shipment_id: string
          status: string
          submitted_at: string | null
          submitted_by: string | null
          updated_at: string
          version: number
        }
        Insert: {
          created_at?: string
          customs_value?: number | null
          hs_codes?: string[] | null
          id?: string
          pib_number?: string | null
          shipment_id: string
          status?: string
          submitted_at?: string | null
          submitted_by?: string | null
          updated_at?: string
          version?: number
        }
        Update: {
          created_at?: string
          customs_value?: number | null
          hs_codes?: string[] | null
          id?: string
          pib_number?: string | null
          shipment_id?: string
          status?: string
          submitted_at?: string | null
          submitted_by?: string | null
          updated_at?: string
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "pib_submissions_shipment_id_fkey"
            columns: ["shipment_id"]
            isOneToOne: false
            referencedRelation: "shipments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pib_submissions_submitted_by_fkey"
            columns: ["submitted_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          customer_id: string | null
          full_name: string
          id: string
          job_title: string | null
          phone: string | null
          updated_at: string
        }
        Insert: {
          avatar_url?: string | null
          created_at?: string
          customer_id?: string | null
          full_name?: string
          id: string
          job_title?: string | null
          phone?: string | null
          updated_at?: string
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          customer_id?: string | null
          full_name?: string
          id?: string
          job_title?: string | null
          phone?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "profiles_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
        ]
      }
      shipment_documents: {
        Row: {
          document_type: string
          file_name: string
          id: string
          notes: string | null
          shipment_id: string
          status: string
          storage_path: string | null
          uploaded_at: string
          uploaded_by: string | null
          verified_at: string | null
          verified_by: string | null
        }
        Insert: {
          document_type: string
          file_name: string
          id?: string
          notes?: string | null
          shipment_id: string
          status?: string
          storage_path?: string | null
          uploaded_at?: string
          uploaded_by?: string | null
          verified_at?: string | null
          verified_by?: string | null
        }
        Update: {
          document_type?: string
          file_name?: string
          id?: string
          notes?: string | null
          shipment_id?: string
          status?: string
          storage_path?: string | null
          uploaded_at?: string
          uploaded_by?: string | null
          verified_at?: string | null
          verified_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "shipment_documents_shipment_id_fkey"
            columns: ["shipment_id"]
            isOneToOne: false
            referencedRelation: "shipments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "shipment_documents_uploaded_by_fkey"
            columns: ["uploaded_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "shipment_documents_verified_by_fkey"
            columns: ["verified_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      shipment_timelines: {
        Row: {
          checkpoint: string
          created_by: string | null
          description: string | null
          id: string
          occurred_at: string
          shipment_id: string
          status: string
          title: string
        }
        Insert: {
          checkpoint: string
          created_by?: string | null
          description?: string | null
          id?: string
          occurred_at?: string
          shipment_id: string
          status?: string
          title: string
        }
        Update: {
          checkpoint?: string
          created_by?: string | null
          description?: string | null
          id?: string
          occurred_at?: string
          shipment_id?: string
          status?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "shipment_timelines_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "shipment_timelines_shipment_id_fkey"
            columns: ["shipment_id"]
            isOneToOne: false
            referencedRelation: "shipments"
            referencedColumns: ["id"]
          },
        ]
      }
      shipment_workflow: {
        Row: {
          ai_result: Json | null
          ai_status: string
          aju_number: string | null
          checked_at: string | null
          draft_document_id: string | null
          shipment_id: string
          stage: string
          updated_at: string
        }
        Insert: {
          ai_result?: Json | null
          ai_status?: string
          aju_number?: string | null
          checked_at?: string | null
          draft_document_id?: string | null
          shipment_id: string
          stage?: string
          updated_at?: string
        }
        Update: {
          ai_result?: Json | null
          ai_status?: string
          aju_number?: string | null
          checked_at?: string | null
          draft_document_id?: string | null
          shipment_id?: string
          stage?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "shipment_workflow_draft_document_id_fkey"
            columns: ["draft_document_id"]
            isOneToOne: false
            referencedRelation: "shipment_documents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "shipment_workflow_shipment_id_fkey"
            columns: ["shipment_id"]
            isOneToOne: true
            referencedRelation: "shipments"
            referencedColumns: ["id"]
          },
        ]
      }
      shipments: {
        Row: {
          assigned_cs: string | null
          assigned_pib: string | null
          bl_awb_no: string | null
          container_no: string | null
          created_at: string
          created_by: string | null
          currency: string
          customer_id: string
          customs_route: Database["public"]["Enums"]["customs_route"]
          customs_value: number
          destination: string
          eta: string | null
          free_time_end: string | null
          goods_description: string | null
          hs_code: string | null
          id: string
          lot_no: string | null
          origin: string
          port_of_discharge: string | null
          port_of_loading: string | null
          progress: number
          shipment_no: string
          status: Database["public"]["Enums"]["shipment_status"]
          transport_mode: string
          updated_at: string
          vessel: string | null
          voyage: string | null
        }
        Insert: {
          assigned_cs?: string | null
          assigned_pib?: string | null
          bl_awb_no?: string | null
          container_no?: string | null
          created_at?: string
          created_by?: string | null
          currency?: string
          customer_id: string
          customs_route?: Database["public"]["Enums"]["customs_route"]
          customs_value?: number
          destination: string
          eta?: string | null
          free_time_end?: string | null
          goods_description?: string | null
          hs_code?: string | null
          id?: string
          lot_no?: string | null
          origin: string
          port_of_discharge?: string | null
          port_of_loading?: string | null
          progress?: number
          shipment_no: string
          status?: Database["public"]["Enums"]["shipment_status"]
          transport_mode?: string
          updated_at?: string
          vessel?: string | null
          voyage?: string | null
        }
        Update: {
          assigned_cs?: string | null
          assigned_pib?: string | null
          bl_awb_no?: string | null
          container_no?: string | null
          created_at?: string
          created_by?: string | null
          currency?: string
          customer_id?: string
          customs_route?: Database["public"]["Enums"]["customs_route"]
          customs_value?: number
          destination?: string
          eta?: string | null
          free_time_end?: string | null
          goods_description?: string | null
          hs_code?: string | null
          id?: string
          lot_no?: string | null
          origin?: string
          port_of_discharge?: string | null
          port_of_loading?: string | null
          progress?: number
          shipment_no?: string
          status?: Database["public"]["Enums"]["shipment_status"]
          transport_mode?: string
          updated_at?: string
          vessel?: string | null
          voyage?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "shipments_assigned_cs_fkey"
            columns: ["assigned_cs"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "shipments_assigned_pib_fkey"
            columns: ["assigned_pib"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "shipments_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "shipments_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
        ]
      }
      sla_monitoring: {
        Row: {
          breach_minutes: number
          completed_at: string | null
          created_at: string
          id: string
          shipment_id: string
          stage: string
          status: string
          target_at: string
          updated_at: string
        }
        Insert: {
          breach_minutes?: number
          completed_at?: string | null
          created_at?: string
          id?: string
          shipment_id: string
          stage: string
          status?: string
          target_at: string
          updated_at?: string
        }
        Update: {
          breach_minutes?: number
          completed_at?: string | null
          created_at?: string
          id?: string
          shipment_id?: string
          stage?: string
          status?: string
          target_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "sla_monitoring_shipment_id_fkey"
            columns: ["shipment_id"]
            isOneToOne: false
            referencedRelation: "shipments"
            referencedColumns: ["id"]
          },
        ]
      }
      truck_schedules: {
        Row: {
          created_at: string
          delivered_at: string | null
          delivery_order_id: string | null
          driver_name: string | null
          driver_phone: string | null
          gate_in_at: string | null
          gate_out_at: string | null
          id: string
          scheduled_at: string | null
          shipment_id: string
          status: string
          truck_plate: string | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          delivered_at?: string | null
          delivery_order_id?: string | null
          driver_name?: string | null
          driver_phone?: string | null
          gate_in_at?: string | null
          gate_out_at?: string | null
          id?: string
          scheduled_at?: string | null
          shipment_id: string
          status?: string
          truck_plate?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          delivered_at?: string | null
          delivery_order_id?: string | null
          driver_name?: string | null
          driver_phone?: string | null
          gate_in_at?: string | null
          gate_out_at?: string | null
          id?: string
          scheduled_at?: string | null
          shipment_id?: string
          status?: string
          truck_plate?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "truck_schedules_delivery_order_id_fkey"
            columns: ["delivery_order_id"]
            isOneToOne: false
            referencedRelation: "delivery_orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "truck_schedules_shipment_id_fkey"
            columns: ["shipment_id"]
            isOneToOne: false
            referencedRelation: "shipments"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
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
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      register_shipment_document: {
        Args: {
          p_actor: string
          p_aju?: string
          p_batch: string
          p_group: string
          p_name: string
          p_path: string
          p_shipment: string
        }
        Returns: {
          document_type: string
          file_name: string
          id: string
          notes: string | null
          shipment_id: string
          status: string
          storage_path: string | null
          uploaded_at: string
          uploaded_by: string | null
          verified_at: string | null
          verified_by: string | null
        }
        SetofOptions: {
          from: "*"
          to: "shipment_documents"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      set_shipment_status: {
        Args: {
          p_actor: string
          p_shipment: string
          p_status: Database["public"]["Enums"]["shipment_status"]
        }
        Returns: {
          assigned_cs: string | null
          assigned_pib: string | null
          bl_awb_no: string | null
          container_no: string | null
          created_at: string
          created_by: string | null
          currency: string
          customer_id: string
          customs_route: Database["public"]["Enums"]["customs_route"]
          customs_value: number
          destination: string
          eta: string | null
          free_time_end: string | null
          goods_description: string | null
          hs_code: string | null
          id: string
          lot_no: string | null
          origin: string
          port_of_discharge: string | null
          port_of_loading: string | null
          progress: number
          shipment_no: string
          status: Database["public"]["Enums"]["shipment_status"]
          transport_mode: string
          updated_at: string
          vessel: string | null
          voyage: string | null
        }
        SetofOptions: {
          from: "*"
          to: "shipments"
          isOneToOne: true
          isSetofReturn: false
        }
      }
    }
    Enums: {
      app_role: "customer" | "cs" | "pib" | "customs" | "operations" | "admin"
      customs_route: "pending" | "jalur_hijau" | "jalur_merah"
      severity_level: "low" | "medium" | "high" | "critical"
      shipment_status:
        | "draft"
        | "submitted"
        | "need_revision"
        | "document_complete"
        | "pib_preparation"
        | "pib_submitted"
        | "customs_processing"
        | "sppb_issued"
        | "do_released"
        | "pickup"
        | "delivered"
        | "closed"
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
      app_role: ["customer", "cs", "pib", "customs", "operations", "admin"],
      customs_route: ["pending", "jalur_hijau", "jalur_merah"],
      severity_level: ["low", "medium", "high", "critical"],
      shipment_status: [
        "draft",
        "submitted",
        "need_revision",
        "document_complete",
        "pib_preparation",
        "pib_submitted",
        "customs_processing",
        "sppb_issued",
        "do_released",
        "pickup",
        "delivered",
        "closed",
      ],
    },
  },
} as const
