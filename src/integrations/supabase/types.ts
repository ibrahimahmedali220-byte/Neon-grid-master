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
      achievements: {
        Row: {
          achievement_id: string
          id: string
          unlocked_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          achievement_id: string
          id?: string
          unlocked_at?: string
          user_id: string
        }
        Update: {
          achievement_id?: string
          id?: string
          unlocked_at?: string
          user_id?: string
        }
        Relationships: []
      }
      blocked_users: {
        Row: {
          blocked_id: string
          blocker_id: string
          created_at: string
          id: string
        }
        ComputedFields: never
        Insert: {
          blocked_id: string
          blocker_id: string
          created_at?: string
          id?: string
        }
        Update: {
          blocked_id?: string
          blocker_id?: string
          created_at?: string
          id?: string
        }
        Relationships: []
      }
      brain_puzzles: {
        Row: {
          answer: string
          category: string
          coins_reward: number
          created_at: string
          difficulty: string
          hint1: string | null
          hint2: string | null
          hint3: string | null
          id: string
          level: number
          options: Json | null
          question: string
          timer_seconds: number | null
        }
        ComputedFields: never
        Insert: {
          answer: string
          category: string
          coins_reward?: number
          created_at?: string
          difficulty?: string
          hint1?: string | null
          hint2?: string | null
          hint3?: string | null
          id?: string
          level: number
          options?: Json | null
          question: string
          timer_seconds?: number | null
        }
        Update: {
          answer?: string
          category?: string
          coins_reward?: number
          created_at?: string
          difficulty?: string
          hint1?: string | null
          hint2?: string | null
          hint3?: string | null
          id?: string
          level?: number
          options?: Json | null
          question?: string
          timer_seconds?: number | null
        }
        Relationships: []
      }
      challenge_matches: {
        Row: {
          board: string[]
          coins_distributed: boolean
          created_at: string
          current_turn: string
          entry_fee: number
          id: string
          player_o_id: string | null
          player_o_name: string | null
          player_o_paid: boolean
          player_x_id: string
          player_x_name: string
          player_x_paid: boolean
          prize: number
          room_code: string
          status: string
          tier: Database["public"]["Enums"]["challenge_tier"]
          updated_at: string
          winner: string | null
        }
        ComputedFields: never
        Insert: {
          board?: string[]
          coins_distributed?: boolean
          created_at?: string
          current_turn?: string
          entry_fee: number
          id?: string
          player_o_id?: string | null
          player_o_name?: string | null
          player_o_paid?: boolean
          player_x_id: string
          player_x_name: string
          player_x_paid?: boolean
          prize: number
          room_code: string
          status?: string
          tier: Database["public"]["Enums"]["challenge_tier"]
          updated_at?: string
          winner?: string | null
        }
        Update: {
          board?: string[]
          coins_distributed?: boolean
          created_at?: string
          current_turn?: string
          entry_fee?: number
          id?: string
          player_o_id?: string | null
          player_o_name?: string | null
          player_o_paid?: boolean
          player_x_id?: string
          player_x_name?: string
          player_x_paid?: boolean
          prize?: number
          room_code?: string
          status?: string
          tier?: Database["public"]["Enums"]["challenge_tier"]
          updated_at?: string
          winner?: string | null
        }
        Relationships: []
      }
      chat_messages: {
        Row: {
          created_at: string
          id: string
          message: string
          player_id: string
          player_name: string
          room_code: string
          room_type: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          message: string
          player_id: string
          player_name: string
          room_code: string
          room_type?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          message?: string
          player_id?: string
          player_name?: string
          room_code?: string
          room_type?: string | null
        }
        Relationships: []
      }
      chat_requests: {
        Row: {
          created_at: string
          from_player_id: string
          from_player_name: string
          id: string
          status: string
          to_player_id: string
          to_player_name: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          from_player_id: string
          from_player_name: string
          id?: string
          status?: string
          to_player_id: string
          to_player_name: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          from_player_id?: string
          from_player_name?: string
          id?: string
          status?: string
          to_player_id?: string
          to_player_name?: string
          updated_at?: string
        }
        Relationships: []
      }
      chat_rooms: {
        Row: {
          created_at: string
          created_by: string | null
          id: string
          name: string
          type: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          id?: string
          name: string
          type?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          id?: string
          name?: string
          type?: string
          updated_at?: string
        }
        Relationships: []
      }
      coin_transactions: {
        Row: {
          amount: number
          balance_after: number
          balance_before: number
          created_at: string
          description: string | null
          id: string
          reference_id: string | null
          transaction_type: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          balance_after: number
          balance_before: number
          created_at?: string
          description?: string | null
          id?: string
          reference_id?: string | null
          transaction_type: string
          user_id: string
        }
        Update: {
          amount?: number
          balance_after?: number
          balance_before?: number
          created_at?: string
          description?: string | null
          id?: string
          reference_id?: string | null
          transaction_type?: string
          user_id?: string
        }
        Relationships: []
      }
      daily_challenges: {
        Row: {
          bonus_coins: number
          challenge_date: string
          created_at: string
          id: string
          puzzle_id: string | null
        }
        ComputedFields: never
        Insert: {
          bonus_coins?: number
          challenge_date?: string
          created_at?: string
          id?: string
          puzzle_id?: string | null
        }
        Update: {
          bonus_coins?: number
          challenge_date?: string
          created_at?: string
          id?: string
          puzzle_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "daily_challenges_puzzle_id_fkey"
            columns: ["puzzle_id"]
            isOneToOne: false
            referencedRelation: "brain_puzzles"
            referencedColumns: ["id"]
          },
        ]
      }
      direct_messages: {
        Row: {
          created_at: string
          id: string
          is_read: boolean
          message: string
          receiver_id: string
          sender_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_read?: boolean
          message: string
          receiver_id: string
          sender_id: string
        }
        Update: {
          created_at?: string
          id?: string
          is_read?: boolean
          message?: string
          receiver_id?: string
          sender_id?: string
        }
        Relationships: []
      }
      friends: {
        Row: {
          created_at: string
          friend_id: string
          id: string
          status: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          friend_id: string
          id?: string
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          friend_id?: string
          id?: string
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      game_matches: {
        Row: {
          board: string[]
          created_at: string
          current_turn: string
          id: string
          player_o_id: string | null
          player_o_name: string | null
          player_x_id: string | null
          player_x_name: string
          room_code: string
          status: string
          updated_at: string
          winner: string | null
        }
        ComputedFields: never
        Insert: {
          board?: string[]
          created_at?: string
          current_turn?: string
          id?: string
          player_o_id?: string | null
          player_o_name?: string | null
          player_x_id?: string | null
          player_x_name?: string
          room_code: string
          status?: string
          updated_at?: string
          winner?: string | null
        }
        Update: {
          board?: string[]
          created_at?: string
          current_turn?: string
          id?: string
          player_o_id?: string | null
          player_o_name?: string | null
          player_x_id?: string | null
          player_x_name?: string
          room_code?: string
          status?: string
          updated_at?: string
          winner?: string | null
        }
        Relationships: []
      }
      matchmaking_queue: {
        Row: {
          created_at: string
          id: string
          matched_room_code: string | null
          player_id: string
          player_name: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          matched_room_code?: string | null
          player_id: string
          player_name: string
          status?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          matched_room_code?: string | null
          player_id?: string
          player_name?: string
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_url: string | null
          bio: string | null
          created_at: string
          id: string
          is_online: boolean
          last_seen: string | null
          player_id: string
          updated_at: string
          user_id: string
          username: string
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          bio?: string | null
          created_at?: string
          id?: string
          is_online?: boolean
          last_seen?: string | null
          player_id: string
          updated_at?: string
          user_id: string
          username: string
        }
        Update: {
          avatar_url?: string | null
          bio?: string | null
          created_at?: string
          id?: string
          is_online?: boolean
          last_seen?: string | null
          player_id?: string
          updated_at?: string
          user_id?: string
          username?: string
        }
        Relationships: []
      }
      puzzle_leaderboard: {
        Row: {
          avatar_url: string | null
          best_streak: number
          created_at: string
          current_streak: number
          highest_level: number
          id: string
          last_played: string | null
          total_coins_earned: number
          total_completed: number
          updated_at: string
          user_id: string
          username: string
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          best_streak?: number
          created_at?: string
          current_streak?: number
          highest_level?: number
          id?: string
          last_played?: string | null
          total_coins_earned?: number
          total_completed?: number
          updated_at?: string
          user_id: string
          username: string
        }
        Update: {
          avatar_url?: string | null
          best_streak?: number
          created_at?: string
          current_streak?: number
          highest_level?: number
          id?: string
          last_played?: string | null
          total_coins_earned?: number
          total_completed?: number
          updated_at?: string
          user_id?: string
          username?: string
        }
        Relationships: []
      }
      user_daily_completions: {
        Row: {
          completed_at: string
          daily_challenge_id: string | null
          id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          completed_at?: string
          daily_challenge_id?: string | null
          id?: string
          user_id: string
        }
        Update: {
          completed_at?: string
          daily_challenge_id?: string | null
          id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_daily_completions_daily_challenge_id_fkey"
            columns: ["daily_challenge_id"]
            isOneToOne: false
            referencedRelation: "daily_challenges"
            referencedColumns: ["id"]
          },
        ]
      }
      user_progress: {
        Row: {
          coins: number
          created_at: string
          current_level: number
          games_played: number
          games_won: number
          id: string
          level_progress: number
          total_coins_earned: number
          total_coins_spent: number
          total_xp: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          coins?: number
          created_at?: string
          current_level?: number
          games_played?: number
          games_won?: number
          id?: string
          level_progress?: number
          total_coins_earned?: number
          total_coins_spent?: number
          total_xp?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          coins?: number
          created_at?: string
          current_level?: number
          games_played?: number
          games_won?: number
          id?: string
          level_progress?: number
          total_coins_earned?: number
          total_coins_spent?: number
          total_xp?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_puzzle_progress: {
        Row: {
          attempts: number
          coins_earned: number
          completed: boolean
          completed_at: string | null
          created_at: string
          hints_used: number
          id: string
          level: number
          puzzle_id: string | null
          skipped: boolean
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          coins_earned?: number
          completed?: boolean
          completed_at?: string | null
          created_at?: string
          hints_used?: number
          id?: string
          level: number
          puzzle_id?: string | null
          skipped?: boolean
          updated_at?: string
          user_id: string
        }
        Update: {
          attempts?: number
          coins_earned?: number
          completed?: boolean
          completed_at?: string | null
          created_at?: string
          hints_used?: number
          id?: string
          level?: number
          puzzle_id?: string | null
          skipped?: boolean
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_puzzle_progress_puzzle_id_fkey"
            columns: ["puzzle_id"]
            isOneToOne: false
            referencedRelation: "brain_puzzles"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      generate_player_id: { Args: Record<PropertyKey, never>; Returns: string }
      join_matchmaking: {
        Args: { p_board_size?: number; p_player_name: string }
        Returns: {
          created_at: string
          id: string
          matched_room_code: string | null
          player_id: string
          player_name: string
          status: string
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "matchmaking_queue"
          isOneToOne: true
          isSetofReturn: false
        }
      }
    }
    Enums: {
      challenge_tier: "bronze" | "silver" | "gold"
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
      challenge_tier: ["bronze", "silver", "gold"],
    },
  },
} as const
