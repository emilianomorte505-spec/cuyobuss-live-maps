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
      clientes: {
        Row: {
          created_at: string
          documento: string | null
          email: string | null
          id: string
          llave: string
          monto: number
          mp_pago_id: string | null
          nombre: string | null
          origen: string
          pagado_en: string
          updated_at: string
          vence: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          documento?: string | null
          email?: string | null
          id?: string
          llave: string
          monto?: number
          mp_pago_id?: string | null
          nombre?: string | null
          origen?: string
          pagado_en?: string
          updated_at?: string
          vence: string
        }
        Update: {
          created_at?: string
          documento?: string | null
          email?: string | null
          id?: string
          llave?: string
          monto?: number
          mp_pago_id?: string | null
          nombre?: string | null
          origen?: string
          pagado_en?: string
          updated_at?: string
          vence?: string
        }
        Relationships: []
      }
      horarios_import: {
        Row: {
          dom: string[] | null
          linea: string | null
          lv: string[] | null
          parada_nombre: string | null
          parada_slug: string | null
          sab: string[] | null
        }
        ComputedFields: never
        Insert: {
          dom?: string[] | null
          linea?: string | null
          lv?: string[] | null
          parada_nombre?: string | null
          parada_slug?: string | null
          sab?: string[] | null
        }
        Update: {
          dom?: string[] | null
          linea?: string | null
          lv?: string[] | null
          parada_nombre?: string | null
          parada_slug?: string | null
          sab?: string[] | null
        }
        Relationships: []
      }
      horarios_parada: {
        Row: {
          created_at: string
          dom: string[]
          id: string
          linea: string
          lv: string[]
          parada_nombre: string
          parada_slug: string
          sab: string[]
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          dom?: string[]
          id?: string
          linea: string
          lv?: string[]
          parada_nombre: string
          parada_slug: string
          sab?: string[]
        }
        Update: {
          created_at?: string
          dom?: string[]
          id?: string
          linea?: string
          lv?: string[]
          parada_nombre?: string
          parada_slug?: string
          sab?: string[]
        }
        Relationships: []
      }
      pagos: {
        Row: {
          created_at: string
          estado: string
          id: string
          intento: number
          llave: string
          moneda: string
          monto: number
          mp_pago_id: string | null
          preferencia_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          estado?: string
          id?: string
          intento?: number
          llave: string
          moneda?: string
          monto: number
          mp_pago_id?: string | null
          preferencia_id?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          estado?: string
          id?: string
          intento?: number
          llave?: string
          moneda?: string
          monto?: number
          mp_pago_id?: string | null
          preferencia_id?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      paradas: {
        Row: {
          code: string
          created_at: string
          lat: number
          lineas: NonNullable<Json>
          lng: number
          nombre: string
          planilla: string | null
          sentido: string
          zona: string
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string
          lat: number
          lineas?: NonNullable<Json>
          lng: number
          nombre: string
          planilla?: string | null
          sentido?: string
          zona?: string
        }
        Update: {
          code?: string
          created_at?: string
          lat?: number
          lineas?: NonNullable<Json>
          lng?: number
          nombre?: string
          planilla?: string | null
          sentido?: string
          zona?: string
        }
        Relationships: []
      }
      pases_jubilado: {
        Row: {
          activo: boolean
          created_at: string
          documento: string
          id: string
          tipo_documento: string
          updated_at: string
          usuario_id: string
          vence: string
        }
        ComputedFields: never
        Insert: {
          activo?: boolean
          created_at?: string
          documento: string
          id?: string
          tipo_documento?: string
          updated_at?: string
          usuario_id: string
          vence?: string
        }
        Update: {
          activo?: boolean
          created_at?: string
          documento?: string
          id?: string
          tipo_documento?: string
          updated_at?: string
          usuario_id?: string
          vence?: string
        }
        Relationships: []
      }
      perfiles: {
        Row: {
          created_at: string
          email: string | null
          id: string
          nombre: string | null
          suscripcion_activa: boolean
          suscripcion_hasta: string | null
          ultimo_acceso: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email?: string | null
          id: string
          nombre?: string | null
          suscripcion_activa?: boolean
          suscripcion_hasta?: string | null
          ultimo_acceso?: string
        }
        Update: {
          created_at?: string
          email?: string | null
          id?: string
          nombre?: string | null
          suscripcion_activa?: boolean
          suscripcion_hasta?: string | null
          ultimo_acceso?: string
        }
        Relationships: []
      }
      pruebas_cortesia: {
        Row: {
          huella: string
          inicio: string
          llave: string
        }
        ComputedFields: never
        Insert: {
          huella: string
          inicio?: string
          llave: string
        }
        Update: {
          huella?: string
          inicio?: string
          llave?: string
        }
        Relationships: []
      }
      reportes_viaje: {
        Row: {
          created_at: string
          desvio_minutos: number
          hora_programada: string | null
          id: string
          linea: string
          parada_slug: string | null
          stop_code: string
          usuario_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          desvio_minutos?: number
          hora_programada?: string | null
          id?: string
          linea: string
          parada_slug?: string | null
          stop_code: string
          usuario_id: string
        }
        Update: {
          created_at?: string
          desvio_minutos?: number
          hora_programada?: string | null
          id?: string
          linea?: string
          parada_slug?: string | null
          stop_code?: string
          usuario_id?: string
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
          role: Database["public"]["Enums"]["app_role"]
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
      confirmar_pago_aprobado: {
        Args: {
          p_email?: string
          p_monto: number
          p_mp_payment_id: string
          p_nombre?: string
          p_pago_id: string
        }
        Returns: boolean
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      registrar_reporte: {
        Args: {
          _desvio_minutos: number
          _espera_min?: number
          _hora_programada: string
          _linea: string
          _parada_slug: string
          _stop_code: string
          _usuario_id: string
        }
        Returns: boolean
      }
    }
    Enums: {
      app_role: "admin" | "user"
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
      app_role: ["admin", "user"],
    },
  },
} as const
