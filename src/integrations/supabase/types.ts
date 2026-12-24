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
    PostgrestVersion: "13.0.5"
  }
  public: {
    Tables: {
      ad_events: {
        Row: {
          ad_type: string
          context: string | null
          created_at: string
          event_type: string
          id: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          ad_type?: string
          context?: string | null
          created_at?: string
          event_type: string
          id?: string
          user_id?: string | null
        }
        Update: {
          ad_type?: string
          context?: string | null
          created_at?: string
          event_type?: string
          id?: string
          user_id?: string | null
        }
        Relationships: []
      }
      ad_placements: {
        Row: {
          created_at: string
          display_order: number | null
          id: string
          is_active: boolean
          name: string
          page_location: string
          placement_type: string
          position: string
          script_code: string | null
          updated_at: string
          zone_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          display_order?: number | null
          id?: string
          is_active?: boolean
          name: string
          page_location: string
          placement_type?: string
          position?: string
          script_code?: string | null
          updated_at?: string
          zone_id?: string | null
        }
        Update: {
          created_at?: string
          display_order?: number | null
          id?: string
          is_active?: boolean
          name?: string
          page_location?: string
          placement_type?: string
          position?: string
          script_code?: string | null
          updated_at?: string
          zone_id?: string | null
        }
        Relationships: []
      }
      ad_settings: {
        Row: {
          created_at: string
          description: string | null
          id: string
          is_public: boolean
          setting_key: string
          setting_value: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          is_public?: boolean
          setting_key: string
          setting_value: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          is_public?: boolean
          setting_key?: string
          setting_value?: string
          updated_at?: string
        }
        Relationships: []
      }
      admin_notification_settings: {
        Row: {
          deposit_badge_enabled: boolean
          deposit_sound_enabled: boolean
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          deposit_badge_enabled?: boolean
          deposit_sound_enabled?: boolean
          updated_at?: string
          user_id: string
        }
        Update: {
          deposit_badge_enabled?: boolean
          deposit_sound_enabled?: boolean
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      ai_gift_links: {
        Row: {
          cost_coins: number
          created_at: string
          expires_at: string | null
          id: string
          payload: NonNullable<Json>
          slug: string
          status: string
          user_id: string
          views: number
        }
        ComputedFields: never
        Insert: {
          cost_coins?: number
          created_at?: string
          expires_at?: string | null
          id?: string
          payload?: NonNullable<Json>
          slug: string
          status?: string
          user_id: string
          views?: number
        }
        Update: {
          cost_coins?: number
          created_at?: string
          expires_at?: string | null
          id?: string
          payload?: NonNullable<Json>
          slug?: string
          status?: string
          user_id?: string
          views?: number
        }
        Relationships: []
      }
      ai_invitations: {
        Row: {
          approved_at: string | null
          approved_by: string | null
          created_at: string
          id: string
          invitation_text: string
          paid: boolean
          payment_proof_url: string | null
          price_mmk: number
          selected_style_index: number | null
          status: string
          styles: NonNullable<Json>
          theme: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          approved_at?: string | null
          approved_by?: string | null
          created_at?: string
          id?: string
          invitation_text: string
          paid?: boolean
          payment_proof_url?: string | null
          price_mmk?: number
          selected_style_index?: number | null
          status?: string
          styles?: NonNullable<Json>
          theme?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          approved_at?: string | null
          approved_by?: string | null
          created_at?: string
          id?: string
          invitation_text?: string
          paid?: boolean
          payment_proof_url?: string | null
          price_mmk?: number
          selected_style_index?: number | null
          status?: string
          styles?: NonNullable<Json>
          theme?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      ai_photo_generations: {
        Row: {
          cost_coins: number
          created_at: string
          id: string
          prompt: string
          result_image_url: string | null
          source_image_url: string | null
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          cost_coins?: number
          created_at?: string
          id?: string
          prompt: string
          result_image_url?: string | null
          source_image_url?: string | null
          status?: string
          user_id: string
        }
        Update: {
          cost_coins?: number
          created_at?: string
          id?: string
          prompt?: string
          result_image_url?: string | null
          source_image_url?: string | null
          status?: string
          user_id?: string
        }
        Relationships: []
      }
      ai_styles: {
        Row: {
          created_at: string
          display_order: number
          id: string
          is_active: boolean
          key: string
          label: string
          prompt_suffix: string
          thumbnail_url: string | null
          tier: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          display_order?: number
          id?: string
          is_active?: boolean
          key: string
          label: string
          prompt_suffix?: string
          thumbnail_url?: string | null
          tier?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          display_order?: number
          id?: string
          is_active?: boolean
          key?: string
          label?: string
          prompt_suffix?: string
          thumbnail_url?: string | null
          tier?: string
          updated_at?: string
        }
        Relationships: []
      }
      ai_usage_settings: {
        Row: {
          ai_paused: boolean
          daily_photo_limit: number
          free_daily_limit: number
          gift_cost_coins: number
          id: string
          invitation_price_mmk: number
          photo_cost_coins: number
          premium_daily_limit: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ai_paused?: boolean
          daily_photo_limit?: number
          free_daily_limit?: number
          gift_cost_coins?: number
          id?: string
          invitation_price_mmk?: number
          photo_cost_coins?: number
          premium_daily_limit?: number
          updated_at?: string
        }
        Update: {
          ai_paused?: boolean
          daily_photo_limit?: number
          free_daily_limit?: number
          gift_cost_coins?: number
          id?: string
          invitation_price_mmk?: number
          photo_cost_coins?: number
          premium_daily_limit?: number
          updated_at?: string
        }
        Relationships: []
      }
      auth_error_logs: {
        Row: {
          created_at: string
          error_code: string | null
          error_message: string | null
          id: string
          provider: string
          url: string | null
          user_agent: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          error_code?: string | null
          error_message?: string | null
          id?: string
          provider: string
          url?: string | null
          user_agent?: string | null
        }
        Update: {
          created_at?: string
          error_code?: string | null
          error_message?: string | null
          id?: string
          provider?: string
          url?: string | null
          user_agent?: string | null
        }
        Relationships: []
      }
      background_music: {
        Row: {
          created_at: string
          display_order: number | null
          file_url: string
          id: string
          is_active: boolean
          name: string
          page_location: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          display_order?: number | null
          file_url: string
          id?: string
          is_active?: boolean
          name: string
          page_location?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          display_order?: number | null
          file_url?: string
          id?: string
          is_active?: boolean
          name?: string
          page_location?: string
          updated_at?: string
        }
        Relationships: []
      }
      blocked_users: {
        Row: {
          blocked_id: string
          blocker_id: string
          created_at: string | null
          id: string
        }
        ComputedFields: never
        Insert: {
          blocked_id: string
          blocker_id: string
          created_at?: string | null
          id?: string
        }
        Update: {
          blocked_id?: string
          blocker_id?: string
          created_at?: string | null
          id?: string
        }
        Relationships: []
      }
      cart_items: {
        Row: {
          created_at: string
          id: string
          product_id: number
          quantity: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          product_id: number
          quantity?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          product_id?: number
          quantity?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "cart_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      chat_earning_settings: {
        Row: {
          cooldown_seconds: number
          daily_cap: number
          enabled: boolean
          home_country: string
          id: boolean
          min_message_length: number
          require_vpn: boolean
          reward_per_message: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          cooldown_seconds?: number
          daily_cap?: number
          enabled?: boolean
          home_country?: string
          id?: boolean
          min_message_length?: number
          require_vpn?: boolean
          reward_per_message?: number
          updated_at?: string
        }
        Update: {
          cooldown_seconds?: number
          daily_cap?: number
          enabled?: boolean
          home_country?: string
          id?: boolean
          min_message_length?: number
          require_vpn?: boolean
          reward_per_message?: number
          updated_at?: string
        }
        Relationships: []
      }
      chat_reward_logs: {
        Row: {
          amount: number
          cooldown_remaining: number | null
          country: string | null
          created_at: string
          id: string
          message_preview: string | null
          reason: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount?: number
          cooldown_remaining?: number | null
          country?: string | null
          created_at?: string
          id?: string
          message_preview?: string | null
          reason: string
          user_id: string
        }
        Update: {
          amount?: number
          cooldown_remaining?: number | null
          country?: string | null
          created_at?: string
          id?: string
          message_preview?: string | null
          reason?: string
          user_id?: string
        }
        Relationships: []
      }
      conversations: {
        Row: {
          created_at: string | null
          id: string
          participant1_id: string
          participant2_id: string
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          id?: string
          participant1_id: string
          participant2_id: string
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          id?: string
          participant1_id?: string
          participant2_id?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      daily_missions: {
        Row: {
          bonus_claimed: boolean
          created_at: string
          games_played: number
          games_won: number
          id: string
          mission_date: string
          missions_completed: boolean
          user_id: string
        }
        ComputedFields: never
        Insert: {
          bonus_claimed?: boolean
          created_at?: string
          games_played?: number
          games_won?: number
          id?: string
          mission_date?: string
          missions_completed?: boolean
          user_id: string
        }
        Update: {
          bonus_claimed?: boolean
          created_at?: string
          games_played?: number
          games_won?: number
          id?: string
          mission_date?: string
          missions_completed?: boolean
          user_id?: string
        }
        Relationships: []
      }
      deposit_audit_log: {
        Row: {
          action: string
          actor_id: string | null
          amount: number
          created_at: string
          deposit_id: string
          id: string
          new_status: string | null
          notes: string | null
          previous_status: string | null
          transaction_id: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_id?: string | null
          amount?: number
          created_at?: string
          deposit_id: string
          id?: string
          new_status?: string | null
          notes?: string | null
          previous_status?: string | null
          transaction_id?: string | null
          user_id: string
        }
        Update: {
          action?: string
          actor_id?: string | null
          amount?: number
          created_at?: string
          deposit_id?: string
          id?: string
          new_status?: string | null
          notes?: string | null
          previous_status?: string | null
          transaction_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "deposit_audit_log_deposit_id_fkey"
            columns: ["deposit_id"]
            isOneToOne: false
            referencedRelation: "wallet_deposits"
            referencedColumns: ["id"]
          },
        ]
      }
      digital_categories: {
        Row: {
          created_at: string
          description: string | null
          display_order: number
          icon: string | null
          id: string
          is_active: boolean
          name: string
          slug: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          display_order?: number
          icon?: string | null
          id?: string
          is_active?: boolean
          name: string
          slug: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          display_order?: number
          icon?: string | null
          id?: string
          is_active?: boolean
          name?: string
          slug?: string
          updated_at?: string
        }
        Relationships: []
      }
      digital_product_plans: {
        Row: {
          cost_price: number
          created_at: string
          duration_label: string | null
          id: string
          is_active: boolean
          name: string
          price: number
          product_id: number
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          cost_price?: number
          created_at?: string
          duration_label?: string | null
          id?: string
          is_active?: boolean
          name: string
          price?: number
          product_id: number
          sort_order?: number
          updated_at?: string
        }
        Update: {
          cost_price?: number
          created_at?: string
          duration_label?: string | null
          id?: string
          is_active?: boolean
          name?: string
          price?: number
          product_id?: number
          sort_order?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "digital_product_plans_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      email_send_log: {
        Row: {
          created_at: string
          error_message: string | null
          id: string
          message_id: string | null
          metadata: Json | null
          recipient_email: string
          status: string
          template_name: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          error_message?: string | null
          id?: string
          message_id?: string | null
          metadata?: Json | null
          recipient_email: string
          status: string
          template_name: string
        }
        Update: {
          created_at?: string
          error_message?: string | null
          id?: string
          message_id?: string | null
          metadata?: Json | null
          recipient_email?: string
          status?: string
          template_name?: string
        }
        Relationships: []
      }
      email_send_state: {
        Row: {
          auth_email_ttl_minutes: number
          batch_size: number
          id: number
          retry_after_until: string | null
          send_delay_ms: number
          transactional_email_ttl_minutes: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          auth_email_ttl_minutes?: number
          batch_size?: number
          id?: number
          retry_after_until?: string | null
          send_delay_ms?: number
          transactional_email_ttl_minutes?: number
          updated_at?: string
        }
        Update: {
          auth_email_ttl_minutes?: number
          batch_size?: number
          id?: number
          retry_after_until?: string | null
          send_delay_ms?: number
          transactional_email_ttl_minutes?: number
          updated_at?: string
        }
        Relationships: []
      }
      email_unsubscribe_tokens: {
        Row: {
          created_at: string
          email: string
          id: string
          token: string
          used_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          token: string
          used_at?: string | null
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          token?: string
          used_at?: string | null
        }
        Relationships: []
      }
      favourite_photos: {
        Row: {
          created_at: string | null
          id: string
          photo_id: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          id?: string
          photo_id: number
          user_id: string
        }
        Update: {
          created_at?: string | null
          id?: string
          photo_id?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "favourite_photos_new_photo_id_fkey"
            columns: ["photo_id"]
            isOneToOne: false
            referencedRelation: "photos"
            referencedColumns: ["id"]
          },
        ]
      }
      favourite_products: {
        Row: {
          created_at: string | null
          id: string
          product_id: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          id?: string
          product_id: number
          user_id: string
        }
        Update: {
          created_at?: string | null
          id?: string
          product_id?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "favourite_products_new_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      feature_flags: {
        Row: {
          enabled: boolean
          key: string
          label: string | null
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          enabled?: boolean
          key: string
          label?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          enabled?: boolean
          key?: string
          label?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      friend_requests: {
        Row: {
          created_at: string | null
          id: string
          receiver_id: string
          sender_id: string
          status: string
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          id?: string
          receiver_id: string
          sender_id: string
          status?: string
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          id?: string
          receiver_id?: string
          sender_id?: string
          status?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      game_catalog: {
        Row: {
          card_accent: string
          card_style: string
          category_key: string
          created_at: string
          display_order: number
          id: string
          image_url: string | null
          is_active: boolean
          name: string
          nickname_key: string | null
          price_suffix: string
          requires_server_id: boolean
          short_name: string | null
          show_discount_badge: boolean
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          card_accent?: string
          card_style?: string
          category_key: string
          created_at?: string
          display_order?: number
          id?: string
          image_url?: string | null
          is_active?: boolean
          name: string
          nickname_key?: string | null
          price_suffix?: string
          requires_server_id?: boolean
          short_name?: string | null
          show_discount_badge?: boolean
          updated_at?: string
        }
        Update: {
          card_accent?: string
          card_style?: string
          category_key?: string
          created_at?: string
          display_order?: number
          id?: string
          image_url?: string | null
          is_active?: boolean
          name?: string
          nickname_key?: string | null
          price_suffix?: string
          requires_server_id?: boolean
          short_name?: string | null
          show_discount_badge?: boolean
          updated_at?: string
        }
        Relationships: []
      }
      game_redemptions: {
        Row: {
          cost_points: number
          created_at: string
          id: string
          notes: string | null
          reward_item_id: string | null
          reward_name: string
          reward_type: string
          reward_value: number
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          cost_points: number
          created_at?: string
          id?: string
          notes?: string | null
          reward_item_id?: string | null
          reward_name: string
          reward_type: string
          reward_value?: number
          status?: string
          user_id: string
        }
        Update: {
          cost_points?: number
          created_at?: string
          id?: string
          notes?: string | null
          reward_item_id?: string | null
          reward_name?: string
          reward_type?: string
          reward_value?: number
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "game_redemptions_reward_item_id_fkey"
            columns: ["reward_item_id"]
            isOneToOne: false
            referencedRelation: "game_reward_items"
            referencedColumns: ["id"]
          },
        ]
      }
      game_reward_items: {
        Row: {
          cost_points: number
          created_at: string
          description: string | null
          display_order: number
          emoji: string | null
          id: string
          is_active: boolean
          name: string
          reward_type: string
          reward_value: number
          stock: number | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          cost_points: number
          created_at?: string
          description?: string | null
          display_order?: number
          emoji?: string | null
          id?: string
          is_active?: boolean
          name: string
          reward_type?: string
          reward_value?: number
          stock?: number | null
          updated_at?: string
        }
        Update: {
          cost_points?: number
          created_at?: string
          description?: string | null
          display_order?: number
          emoji?: string | null
          id?: string
          is_active?: boolean
          name?: string
          reward_type?: string
          reward_value?: number
          stock?: number | null
          updated_at?: string
        }
        Relationships: []
      }
      game_scores: {
        Row: {
          created_at: string
          game_name: string
          id: string
          is_win: boolean
          points_earned: number
          score: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          game_name: string
          id?: string
          is_win?: boolean
          points_earned?: number
          score?: number
          user_id: string
        }
        Update: {
          created_at?: string
          game_name?: string
          id?: string
          is_win?: boolean
          points_earned?: number
          score?: number
          user_id?: string
        }
        Relationships: []
      }
      game_settings: {
        Row: {
          base_play_points: number
          cooldown_seconds: number
          daily_limit: number
          high_score_bonus_points: number
          high_score_threshold: number
          id: string
          updated_at: string
          updated_by: string | null
          wallet_exchange_rate: number
          win_bonus_points: number
        }
        ComputedFields: never
        Insert: {
          base_play_points?: number
          cooldown_seconds?: number
          daily_limit?: number
          high_score_bonus_points?: number
          high_score_threshold?: number
          id?: string
          updated_at?: string
          updated_by?: string | null
          wallet_exchange_rate?: number
          win_bonus_points?: number
        }
        Update: {
          base_play_points?: number
          cooldown_seconds?: number
          daily_limit?: number
          high_score_bonus_points?: number
          high_score_threshold?: number
          id?: string
          updated_at?: string
          updated_by?: string | null
          wallet_exchange_rate?: number
          win_bonus_points?: number
        }
        Relationships: []
      }
      game_streaks: {
        Row: {
          current_streak: number
          id: string
          last_played_date: string | null
          longest_streak: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          current_streak?: number
          id?: string
          last_played_date?: string | null
          longest_streak?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          current_streak?: number
          id?: string
          last_played_date?: string | null
          longest_streak?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      internal_tokens: {
        Row: {
          created_at: string
          name: string
          token: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          name: string
          token: string
        }
        Update: {
          created_at?: string
          name?: string
          token?: string
        }
        Relationships: []
      }
      message_reactions: {
        Row: {
          created_at: string | null
          id: string
          message_id: string
          reaction_type: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          id?: string
          message_id: string
          reaction_type?: string
          user_id: string
        }
        Update: {
          created_at?: string | null
          id?: string
          message_id?: string
          reaction_type?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "message_reactions_message_id_fkey"
            columns: ["message_id"]
            isOneToOne: false
            referencedRelation: "messages"
            referencedColumns: ["id"]
          },
        ]
      }
      messages: {
        Row: {
          content: string
          conversation_id: string
          created_at: string | null
          edited_at: string | null
          id: string
          is_deleted: boolean | null
          media_type: string | null
          media_url: string | null
          read_at: string | null
          reply_to_id: string | null
          sender_id: string
          transcription: string | null
        }
        ComputedFields: never
        Insert: {
          content: string
          conversation_id: string
          created_at?: string | null
          edited_at?: string | null
          id?: string
          is_deleted?: boolean | null
          media_type?: string | null
          media_url?: string | null
          read_at?: string | null
          reply_to_id?: string | null
          sender_id: string
          transcription?: string | null
        }
        Update: {
          content?: string
          conversation_id?: string
          created_at?: string | null
          edited_at?: string | null
          id?: string
          is_deleted?: boolean | null
          media_type?: string | null
          media_url?: string | null
          read_at?: string | null
          reply_to_id?: string | null
          sender_id?: string
          transcription?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "messages_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "messages_reply_to_id_fkey"
            columns: ["reply_to_id"]
            isOneToOne: false
            referencedRelation: "messages"
            referencedColumns: ["id"]
          },
        ]
      }
      mini_game_settings: {
        Row: {
          display_order: number
          game_id: string
          is_active: boolean
          points_override: number | null
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          display_order?: number
          game_id: string
          is_active?: boolean
          points_override?: number | null
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          display_order?: number
          game_id?: string
          is_active?: boolean
          points_override?: number | null
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      mlbb_dex_events: {
        Row: {
          ends_at: string | null
          first_seen_at: string
          hero: string | null
          hero_name: string | null
          id: string
          image_url: string | null
          kind: string
          last_seen_at: string
          link: string | null
          name: string
          skin: string | null
          starts_at: string | null
        }
        ComputedFields: never
        Insert: {
          ends_at?: string | null
          first_seen_at?: string
          hero?: string | null
          hero_name?: string | null
          id: string
          image_url?: string | null
          kind: string
          last_seen_at?: string
          link?: string | null
          name: string
          skin?: string | null
          starts_at?: string | null
        }
        Update: {
          ends_at?: string | null
          first_seen_at?: string
          hero?: string | null
          hero_name?: string | null
          id?: string
          image_url?: string | null
          kind?: string
          last_seen_at?: string
          link?: string | null
          name?: string
          skin?: string | null
          starts_at?: string | null
        }
        Relationships: []
      }
      mlbb_dex_skins: {
        Row: {
          first_seen_at: string
          hero: string
          hero_name: string | null
          id: string
          image_url: string | null
          last_seen_at: string
          name: string
          rarity: string | null
          release: string | null
          release_date: string | null
          series: string | null
        }
        ComputedFields: never
        Insert: {
          first_seen_at?: string
          hero: string
          hero_name?: string | null
          id: string
          image_url?: string | null
          last_seen_at?: string
          name: string
          rarity?: string | null
          release?: string | null
          release_date?: string | null
          series?: string | null
        }
        Update: {
          first_seen_at?: string
          hero?: string
          hero_name?: string | null
          id?: string
          image_url?: string | null
          last_seen_at?: string
          name?: string
          rarity?: string | null
          release?: string | null
          release_date?: string | null
          series?: string | null
        }
        Relationships: []
      }
      mlbb_dex_sync_state: {
        Row: {
          events_count: number
          id: boolean
          last_attempt_at: string | null
          last_error: string | null
          last_success_at: string | null
          skins_count: number
          source_license: string | null
          source_name: string | null
          source_url: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          events_count?: number
          id?: boolean
          last_attempt_at?: string | null
          last_error?: string | null
          last_success_at?: string | null
          skins_count?: number
          source_license?: string | null
          source_name?: string | null
          source_url?: string | null
          status?: string
        }
        Update: {
          events_count?: number
          id?: boolean
          last_attempt_at?: string | null
          last_error?: string | null
          last_success_at?: string | null
          skins_count?: number
          source_license?: string | null
          source_name?: string | null
          source_url?: string | null
          status?: string
        }
        Relationships: []
      }
      mlbb_diamond_tiers: {
        Row: {
          cost_price: number
          created_at: string
          display_order: number
          emoji: string | null
          id: string
          is_active: boolean
          label: string
          slug: string
        }
        ComputedFields: never
        Insert: {
          cost_price?: number
          created_at?: string
          display_order?: number
          emoji?: string | null
          id?: string
          is_active?: boolean
          label: string
          slug: string
        }
        Update: {
          cost_price?: number
          created_at?: string
          display_order?: number
          emoji?: string | null
          id?: string
          is_active?: boolean
          label?: string
          slug?: string
        }
        Relationships: []
      }
      mlbb_event_source_items: {
        Row: {
          analyzed_at: string | null
          content_hash: string | null
          events_found: number
          first_seen_at: string
          last_error: string | null
          last_seen_at: string
          published_on: string | null
          source_name: string
          title: string | null
          url: string
        }
        ComputedFields: never
        Insert: {
          analyzed_at?: string | null
          content_hash?: string | null
          events_found?: number
          first_seen_at?: string
          last_error?: string | null
          last_seen_at?: string
          published_on?: string | null
          source_name: string
          title?: string | null
          url: string
        }
        Update: {
          analyzed_at?: string | null
          content_hash?: string | null
          events_found?: number
          first_seen_at?: string
          last_error?: string | null
          last_seen_at?: string
          published_on?: string | null
          source_name?: string
          title?: string | null
          url?: string
        }
        Relationships: []
      }
      mlbb_event_sync_runs: {
        Row: {
          articles_analyzed: number
          articles_checked: number
          errors: NonNullable<Json>
          events_found: number
          finished_at: string | null
          id: string
          inserted: number
          sources: NonNullable<Json>
          started_at: string
          status: string
          trigger: string
          triggered_by: string | null
          unchanged: number
          updated: number
        }
        ComputedFields: never
        Insert: {
          articles_analyzed?: number
          articles_checked?: number
          errors?: NonNullable<Json>
          events_found?: number
          finished_at?: string | null
          id?: string
          inserted?: number
          sources?: NonNullable<Json>
          started_at?: string
          status?: string
          trigger?: string
          triggered_by?: string | null
          unchanged?: number
          updated?: number
        }
        Update: {
          articles_analyzed?: number
          articles_checked?: number
          errors?: NonNullable<Json>
          events_found?: number
          finished_at?: string | null
          id?: string
          inserted?: number
          sources?: NonNullable<Json>
          started_at?: string
          status?: string
          trigger?: string
          triggered_by?: string | null
          unchanged?: number
          updated?: number
        }
        Relationships: []
      }
      mlbb_events: {
        Row: {
          category: string
          created_at: string
          created_by: string | null
          description: string | null
          ends_at: string | null
          evidence: string | null
          id: string
          image_permitted: boolean
          image_url: string | null
          last_synced_at: string | null
          needs_review: boolean
          origin: string
          popup_enabled: boolean
          popup_ends_at: string | null
          popup_starts_at: string | null
          review_status: string
          schedule_changed_at: string | null
          show_topup: boolean
          source_name: string | null
          source_url: string | null
          starts_at: string | null
          title: string
          title_key: string | null
          updated_at: string
          verification: string
        }
        ComputedFields: never
        Insert: {
          category?: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          ends_at?: string | null
          evidence?: string | null
          id?: string
          image_permitted?: boolean
          image_url?: string | null
          last_synced_at?: string | null
          needs_review?: boolean
          origin?: string
          popup_enabled?: boolean
          popup_ends_at?: string | null
          popup_starts_at?: string | null
          review_status?: string
          schedule_changed_at?: string | null
          show_topup?: boolean
          source_name?: string | null
          source_url?: string | null
          starts_at?: string | null
          title: string
          title_key?: never
          updated_at?: string
          verification?: string
        }
        Update: {
          category?: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          ends_at?: string | null
          evidence?: string | null
          id?: string
          image_permitted?: boolean
          image_url?: string | null
          last_synced_at?: string | null
          needs_review?: boolean
          origin?: string
          popup_enabled?: boolean
          popup_ends_at?: string | null
          popup_starts_at?: string | null
          review_status?: string
          schedule_changed_at?: string | null
          show_topup?: boolean
          source_name?: string | null
          source_url?: string | null
          starts_at?: string | null
          title?: string
          title_key?: never
          updated_at?: string
          verification?: string
        }
        Relationships: []
      }
      mmpay_payments: {
        Row: {
          amount: number
          created_at: string
          credited_at: string | null
          currency: string
          environment: string
          id: string
          method: string | null
          order_id: string
          provider_status: string | null
          refund_reported_at: string | null
          review_reason: string | null
          status: string
          transaction_ref_id: string | null
          updated_at: string
          user_id: string
          vendor: string | null
          vendor_qr_ref_id: string | null
          wallet_transaction_id: string | null
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          credited_at?: string | null
          currency?: string
          environment?: string
          id?: string
          method?: string | null
          order_id: string
          provider_status?: string | null
          refund_reported_at?: string | null
          review_reason?: string | null
          status?: string
          transaction_ref_id?: string | null
          updated_at?: string
          user_id: string
          vendor?: string | null
          vendor_qr_ref_id?: string | null
          wallet_transaction_id?: string | null
        }
        Update: {
          amount?: number
          created_at?: string
          credited_at?: string | null
          currency?: string
          environment?: string
          id?: string
          method?: string | null
          order_id?: string
          provider_status?: string | null
          refund_reported_at?: string | null
          review_reason?: string | null
          status?: string
          transaction_ref_id?: string | null
          updated_at?: string
          user_id?: string
          vendor?: string | null
          vendor_qr_ref_id?: string | null
          wallet_transaction_id?: string | null
        }
        Relationships: []
      }
      mmpay_webhook_events: {
        Row: {
          body_sha256: string
          delivery_count: number
          detail: string | null
          id: string
          last_received_at: string
          nonce: string | null
          order_id: string | null
          payload: Json | null
          payment_id: string | null
          provider_status: string | null
          received_at: string
          result: string | null
          signature_mode: string | null
          signature_valid: boolean
          transaction_ref_id: string | null
        }
        ComputedFields: never
        Insert: {
          body_sha256: string
          delivery_count?: number
          detail?: string | null
          id?: string
          last_received_at?: string
          nonce?: string | null
          order_id?: string | null
          payload?: Json | null
          payment_id?: string | null
          provider_status?: string | null
          received_at?: string
          result?: string | null
          signature_mode?: string | null
          signature_valid: boolean
          transaction_ref_id?: string | null
        }
        Update: {
          body_sha256?: string
          delivery_count?: number
          detail?: string | null
          id?: string
          last_received_at?: string
          nonce?: string | null
          order_id?: string | null
          payload?: Json | null
          payment_id?: string | null
          provider_status?: string | null
          received_at?: string
          result?: string | null
          signature_mode?: string | null
          signature_valid?: boolean
          transaction_ref_id?: string | null
        }
        Relationships: []
      }
      mobile_operators: {
        Row: {
          code: string
          created_at: string
          display_order: number | null
          id: string
          is_active: boolean
          logo_url: string | null
          name: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string
          display_order?: number | null
          id?: string
          is_active?: boolean
          logo_url?: string | null
          name: string
          updated_at?: string
        }
        Update: {
          code?: string
          created_at?: string
          display_order?: number | null
          id?: string
          is_active?: boolean
          logo_url?: string | null
          name?: string
          updated_at?: string
        }
        Relationships: []
      }
      notification_reads: {
        Row: {
          id: string
          notification_id: string
          read_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          notification_id: string
          read_at?: string
          user_id: string
        }
        Update: {
          id?: string
          notification_id?: string
          read_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notification_reads_notification_id_fkey"
            columns: ["notification_id"]
            isOneToOne: false
            referencedRelation: "notifications"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          action_text: string | null
          created_at: string
          created_by: string
          id: string
          image_url: string | null
          link_url: string | null
          message: string
          target_type: string
          target_user_id: string | null
          title: string
        }
        ComputedFields: never
        Insert: {
          action_text?: string | null
          created_at?: string
          created_by: string
          id?: string
          image_url?: string | null
          link_url?: string | null
          message: string
          target_type?: string
          target_user_id?: string | null
          title: string
        }
        Update: {
          action_text?: string | null
          created_at?: string
          created_by?: string
          id?: string
          image_url?: string | null
          link_url?: string | null
          message?: string
          target_type?: string
          target_user_id?: string | null
          title?: string
        }
        Relationships: []
      }
      order_approval_audit: {
        Row: {
          changed_by: string | null
          created_at: string
          id: string
          new_status: string
          note: string | null
          order_id: string
          points_awarded: number
          points_type: string | null
          previous_status: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          changed_by?: string | null
          created_at?: string
          id?: string
          new_status: string
          note?: string | null
          order_id: string
          points_awarded?: number
          points_type?: string | null
          previous_status?: string | null
          user_id: string
        }
        Update: {
          changed_by?: string | null
          created_at?: string
          id?: string
          new_status?: string
          note?: string | null
          order_id?: string
          points_awarded?: number
          points_type?: string | null
          previous_status?: string | null
          user_id?: string
        }
        Relationships: []
      }
      orders: {
        Row: {
          auto_fill_completed_at: string | null
          auto_fill_message: string | null
          auto_fill_started_at: string | null
          auto_fill_status: string | null
          auto_topup_eligible: boolean
          created_at: string | null
          delivery_address: string
          fulfillment_provider: string | null
          game_id: string | null
          game_name: string | null
          id: string
          order_type: string | null
          payment_method: string
          payment_proof_url: string | null
          phone_number: string
          plan_id: string | null
          plan_name: string | null
          points_awarded: boolean
          price: number
          product_id: number
          provider_cost: number | null
          provider_currency: string | null
          provider_message: string | null
          provider_order_id: string | null
          provider_sent_at: string | null
          provider_status: string | null
          quantity: number
          server_id: string | null
          smile_package_id: string | null
          status: string
          telegram_message_id: number | null
          telegram_notified_status: string | null
          transaction_id: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          auto_fill_completed_at?: string | null
          auto_fill_message?: string | null
          auto_fill_started_at?: string | null
          auto_fill_status?: string | null
          auto_topup_eligible?: boolean
          created_at?: string | null
          delivery_address?: string
          fulfillment_provider?: string | null
          game_id?: string | null
          game_name?: string | null
          id?: string
          order_type?: string | null
          payment_method?: string
          payment_proof_url?: string | null
          phone_number?: string
          plan_id?: string | null
          plan_name?: string | null
          points_awarded?: boolean
          price: number
          product_id: number
          provider_cost?: number | null
          provider_currency?: string | null
          provider_message?: string | null
          provider_order_id?: string | null
          provider_sent_at?: string | null
          provider_status?: string | null
          quantity?: number
          server_id?: string | null
          smile_package_id?: string | null
          status?: string
          telegram_message_id?: number | null
          telegram_notified_status?: string | null
          transaction_id?: string | null
          user_id: string
        }
        Update: {
          auto_fill_completed_at?: string | null
          auto_fill_message?: string | null
          auto_fill_started_at?: string | null
          auto_fill_status?: string | null
          auto_topup_eligible?: boolean
          created_at?: string | null
          delivery_address?: string
          fulfillment_provider?: string | null
          game_id?: string | null
          game_name?: string | null
          id?: string
          order_type?: string | null
          payment_method?: string
          payment_proof_url?: string | null
          phone_number?: string
          plan_id?: string | null
          plan_name?: string | null
          points_awarded?: boolean
          price?: number
          product_id?: number
          provider_cost?: number | null
          provider_currency?: string | null
          provider_message?: string | null
          provider_order_id?: string | null
          provider_sent_at?: string | null
          provider_status?: string | null
          quantity?: number
          server_id?: string | null
          smile_package_id?: string | null
          status?: string
          telegram_message_id?: number | null
          telegram_notified_status?: string | null
          transaction_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "orders_new_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "digital_product_plans"
            referencedColumns: ["id"]
          },
        ]
      }
      passport_photo_prompts: {
        Row: {
          created_at: string
          description: string | null
          display_order: number
          id: string
          is_active: boolean
          name: string
          prompt: string
          thumbnail_url: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          display_order?: number
          id?: string
          is_active?: boolean
          name: string
          prompt: string
          thumbnail_url?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          display_order?: number
          id?: string
          is_active?: boolean
          name?: string
          prompt?: string
          thumbnail_url?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      payment_methods: {
        Row: {
          account_name: string | null
          account_number: string
          created_at: string
          display_order: number | null
          gradient_color: string | null
          icon_name: string | null
          id: string
          is_active: boolean
          name: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          account_name?: string | null
          account_number: string
          created_at?: string
          display_order?: number | null
          gradient_color?: string | null
          icon_name?: string | null
          id?: string
          is_active?: boolean
          name: string
          updated_at?: string
        }
        Update: {
          account_name?: string | null
          account_number?: string
          created_at?: string
          display_order?: number | null
          gradient_color?: string | null
          icon_name?: string | null
          id?: string
          is_active?: boolean
          name?: string
          updated_at?: string
        }
        Relationships: []
      }
      photo_pins: {
        Row: {
          created_at: string
          photo_id: number
          pin: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          photo_id: number
          pin: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          photo_id?: number
          pin?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "photo_pins_photo_id_fkey"
            columns: ["photo_id"]
            isOneToOne: true
            referencedRelation: "photos"
            referencedColumns: ["id"]
          },
        ]
      }
      photos: {
        Row: {
          category: string | null
          client_name: string
          created_at: string | null
          file_size: number
          file_url: string
          id: number
          preview_image: string | null
          requires_pin: boolean
          shooting_date: string | null
        }
        ComputedFields: never
        Insert: {
          category?: string | null
          client_name: string
          created_at?: string | null
          file_size: number
          file_url: string
          id?: number
          preview_image?: string | null
          requires_pin?: boolean
          shooting_date?: string | null
        }
        Update: {
          category?: string | null
          client_name?: string
          created_at?: string | null
          file_size?: number
          file_url?: string
          id?: number
          preview_image?: string | null
          requires_pin?: boolean
          shooting_date?: string | null
        }
        Relationships: []
      }
      physical_categories: {
        Row: {
          created_at: string
          description: string | null
          display_order: number | null
          id: string
          image_url: string | null
          is_active: boolean
          name: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          display_order?: number | null
          id?: string
          image_url?: string | null
          is_active?: boolean
          name: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          display_order?: number | null
          id?: string
          image_url?: string | null
          is_active?: boolean
          name?: string
          updated_at?: string
        }
        Relationships: []
      }
      point_credit_audit: {
        Row: {
          actor: string
          actor_user_id: string | null
          amount: number
          country: string | null
          created_at: string
          id: string
          ip: unknown
          metadata: NonNullable<Json>
          reason: string | null
          related_entity: string | null
          related_entity_id: string | null
          source: string
          transaction_id: string | null
          user_agent: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          actor?: string
          actor_user_id?: string | null
          amount: number
          country?: string | null
          created_at?: string
          id?: string
          ip?: unknown
          metadata?: NonNullable<Json>
          reason?: string | null
          related_entity?: string | null
          related_entity_id?: string | null
          source: string
          transaction_id?: string | null
          user_agent?: string | null
          user_id: string
        }
        Update: {
          actor?: string
          actor_user_id?: string | null
          amount?: number
          country?: string | null
          created_at?: string
          id?: string
          ip?: unknown
          metadata?: NonNullable<Json>
          reason?: string | null
          related_entity?: string | null
          related_entity_id?: string | null
          source?: string
          transaction_id?: string | null
          user_agent?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "point_credit_audit_transaction_id_fkey"
            columns: ["transaction_id"]
            isOneToOne: false
            referencedRelation: "point_transactions"
            referencedColumns: ["id"]
          },
        ]
      }
      point_transactions: {
        Row: {
          amount: number
          created_at: string | null
          description: string | null
          id: string
          transaction_type: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string | null
          description?: string | null
          id?: string
          transaction_type: string
          user_id: string
        }
        Update: {
          amount?: number
          created_at?: string | null
          description?: string | null
          id?: string
          transaction_type?: string
          user_id?: string
        }
        Relationships: []
      }
      point_withdrawals: {
        Row: {
          created_at: string | null
          id: string
          points_withdrawn: number
          status: string
          user_id: string
          withdrawal_item_id: number | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          id?: string
          points_withdrawn: number
          status?: string
          user_id: string
          withdrawal_item_id?: number | null
        }
        Update: {
          created_at?: string | null
          id?: string
          points_withdrawn?: number
          status?: string
          user_id?: string
          withdrawal_item_id?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "point_withdrawals_new_withdrawal_item_id_fkey"
            columns: ["withdrawal_item_id"]
            isOneToOne: false
            referencedRelation: "withdrawal_items"
            referencedColumns: ["id"]
          },
        ]
      }
      popular_prompts: {
        Row: {
          category: string | null
          created_at: string
          description: string | null
          display_order: number
          id: string
          is_active: boolean
          prompt: string
          thumbnail_url: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          category?: string | null
          created_at?: string
          description?: string | null
          display_order?: number
          id?: string
          is_active?: boolean
          prompt: string
          thumbnail_url: string
          title: string
          updated_at?: string
        }
        Update: {
          category?: string | null
          created_at?: string
          description?: string | null
          display_order?: number
          id?: string
          is_active?: boolean
          prompt?: string
          thumbnail_url?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      premium_memberships: {
        Row: {
          created_at: string
          expires_at: string
          id: string
          is_active: boolean
          points_per_minute: number
          started_at: string
          total_chat_points_earned: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          expires_at: string
          id?: string
          is_active?: boolean
          points_per_minute?: number
          started_at?: string
          total_chat_points_earned?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          expires_at?: string
          id?: string
          is_active?: boolean
          points_per_minute?: number
          started_at?: string
          total_chat_points_earned?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      premium_plans: {
        Row: {
          badge_text: string | null
          created_at: string
          description: string | null
          duration_months: number
          id: string
          is_active: boolean
          name: string
          plan_type: string
          price_mmk: number | null
          price_points: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          badge_text?: string | null
          created_at?: string
          description?: string | null
          duration_months: number
          id?: string
          is_active?: boolean
          name: string
          plan_type?: string
          price_mmk?: number | null
          price_points: number
          updated_at?: string
        }
        Update: {
          badge_text?: string | null
          created_at?: string
          description?: string | null
          duration_months?: number
          id?: string
          is_active?: boolean
          name?: string
          plan_type?: string
          price_mmk?: number | null
          price_points?: number
          updated_at?: string
        }
        Relationships: []
      }
      premium_purchase_requests: {
        Row: {
          approved_at: string | null
          approved_by: string | null
          created_at: string
          id: string
          phone_number: string
          plan_id: string | null
          points_per_minute: number
          rejected_at: string | null
          rejection_reason: string | null
          status: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          approved_at?: string | null
          approved_by?: string | null
          created_at?: string
          id?: string
          phone_number: string
          plan_id?: string | null
          points_per_minute?: number
          rejected_at?: string | null
          rejection_reason?: string | null
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          approved_at?: string | null
          approved_by?: string | null
          created_at?: string
          id?: string
          phone_number?: string
          plan_id?: string | null
          points_per_minute?: number
          rejected_at?: string | null
          rejection_reason?: string | null
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "premium_purchase_requests_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "premium_plans"
            referencedColumns: ["id"]
          },
        ]
      }
      product_reviews: {
        Row: {
          comment: string
          created_at: string
          id: string
          product_id: number
          rating: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          comment: string
          created_at?: string
          id?: string
          product_id: number
          rating: number
          user_id: string
        }
        Update: {
          comment?: string
          created_at?: string
          id?: string
          product_id?: number
          rating?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "product_reviews_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      products: {
        Row: {
          category: string
          cost_price: number
          created_at: string | null
          description: string | null
          diamond_tier: string | null
          event_ends_at: string | null
          event_label: string | null
          id: number
          image_url: string
          is_premium: boolean
          kgameshop_enabled: boolean
          kgameshop_game: string | null
          kgameshop_product_id: string | null
          kgameshop_region: string | null
          name: string
          original_price: number | null
          physical_category_id: string | null
          points_value: number
          price: number
          smile_package_id: string | null
          status: string | null
          stock_quantity: number | null
        }
        ComputedFields: never
        Insert: {
          category?: string
          cost_price?: number
          created_at?: string | null
          description?: string | null
          diamond_tier?: string | null
          event_ends_at?: string | null
          event_label?: string | null
          id?: number
          image_url: string
          is_premium?: boolean
          kgameshop_enabled?: boolean
          kgameshop_game?: string | null
          kgameshop_product_id?: string | null
          kgameshop_region?: string | null
          name: string
          original_price?: number | null
          physical_category_id?: string | null
          points_value?: number
          price: number
          smile_package_id?: string | null
          status?: string | null
          stock_quantity?: number | null
        }
        Update: {
          category?: string
          cost_price?: number
          created_at?: string | null
          description?: string | null
          diamond_tier?: string | null
          event_ends_at?: string | null
          event_label?: string | null
          id?: number
          image_url?: string
          is_premium?: boolean
          kgameshop_enabled?: boolean
          kgameshop_game?: string | null
          kgameshop_product_id?: string | null
          kgameshop_region?: string | null
          name?: string
          original_price?: number | null
          physical_category_id?: string | null
          points_value?: number
          price?: number
          smile_package_id?: string | null
          status?: string | null
          stock_quantity?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "products_physical_category_id_fkey"
            columns: ["physical_category_id"]
            isOneToOne: false
            referencedRelation: "physical_categories"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          account_status: string
          avatar_url: string | null
          ban_reason: string | null
          created_at: string | null
          daily_ai_credits: number
          daily_credits_reset_date: string | null
          email: string | null
          game_points: number
          id: string
          is_active_visible: boolean | null
          language: string | null
          last_seen_at: string | null
          last_seen_privacy: string
          name: string
          phone_number: string | null
          points: number
          premium_ai_credits: number
          referral_code: string | null
          referred_by: string | null
          total_ai_generations: number
          wallet_balance: number | null
        }
        ComputedFields: never
        Insert: {
          account_status?: string
          avatar_url?: string | null
          ban_reason?: string | null
          created_at?: string | null
          daily_ai_credits?: number
          daily_credits_reset_date?: string | null
          email?: string | null
          game_points?: number
          id: string
          is_active_visible?: boolean | null
          language?: string | null
          last_seen_at?: string | null
          last_seen_privacy?: string
          name: string
          phone_number?: string | null
          points?: number
          premium_ai_credits?: number
          referral_code?: string | null
          referred_by?: string | null
          total_ai_generations?: number
          wallet_balance?: number | null
        }
        Update: {
          account_status?: string
          avatar_url?: string | null
          ban_reason?: string | null
          created_at?: string | null
          daily_ai_credits?: number
          daily_credits_reset_date?: string | null
          email?: string | null
          game_points?: number
          id?: string
          is_active_visible?: boolean | null
          language?: string | null
          last_seen_at?: string | null
          last_seen_privacy?: string
          name?: string
          phone_number?: string | null
          points?: number
          premium_ai_credits?: number
          referral_code?: string | null
          referred_by?: string | null
          total_ai_generations?: number
          wallet_balance?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "profiles_referred_by_fkey"
            columns: ["referred_by"]
            isOneToOne: false
            referencedRelation: "game_leaderboard"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "profiles_referred_by_fkey"
            columns: ["referred_by"]
            isOneToOne: false
            referencedRelation: "leaderboard"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "profiles_referred_by_fkey"
            columns: ["referred_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      promotional_banners: {
        Row: {
          badge_text: string | null
          created_at: string
          description: string | null
          display_order: number | null
          gradient_from: string
          gradient_to: string
          gradient_via: string | null
          icon_name: string
          id: string
          is_active: boolean
          link_text: string
          link_url: string
          subtitle: string | null
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          badge_text?: string | null
          created_at?: string
          description?: string | null
          display_order?: number | null
          gradient_from?: string
          gradient_to?: string
          gradient_via?: string | null
          icon_name?: string
          id?: string
          is_active?: boolean
          link_text?: string
          link_url?: string
          subtitle?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          badge_text?: string | null
          created_at?: string
          description?: string | null
          display_order?: number | null
          gradient_from?: string
          gradient_to?: string
          gradient_via?: string | null
          icon_name?: string
          id?: string
          is_active?: boolean
          link_text?: string
          link_url?: string
          subtitle?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      reports: {
        Row: {
          admin_action: string | null
          admin_notes: string | null
          created_at: string | null
          description: string | null
          id: string
          message_id: string | null
          reason: string
          report_type: string
          reported_user_id: string
          reporter_id: string
          resolved_at: string | null
          resolved_by: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          admin_action?: string | null
          admin_notes?: string | null
          created_at?: string | null
          description?: string | null
          id?: string
          message_id?: string | null
          reason: string
          report_type?: string
          reported_user_id: string
          reporter_id: string
          resolved_at?: string | null
          resolved_by?: string | null
          status?: string
        }
        Update: {
          admin_action?: string | null
          admin_notes?: string | null
          created_at?: string | null
          description?: string | null
          id?: string
          message_id?: string | null
          reason?: string
          report_type?: string
          reported_user_id?: string
          reporter_id?: string
          resolved_at?: string | null
          resolved_by?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "reports_message_id_fkey"
            columns: ["message_id"]
            isOneToOne: false
            referencedRelation: "messages"
            referencedColumns: ["id"]
          },
        ]
      }
      resellers: {
        Row: {
          created_at: string
          discount_usd: number
          email: string
          id: string
          updated_at: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          discount_usd?: number
          email: string
          id?: string
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          created_at?: string
          discount_usd?: number
          email?: string
          id?: string
          updated_at?: string
          user_id?: string | null
        }
        Relationships: []
      }
      seasonal_effects_settings: {
        Row: {
          config: NonNullable<Json>
          id: boolean
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          config?: NonNullable<Json>
          id?: boolean
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          config?: NonNullable<Json>
          id?: boolean
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      shop_categories: {
        Row: {
          created_at: string
          description: string | null
          display_order: number | null
          icon: string | null
          id: string
          is_active: boolean
          name: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          display_order?: number | null
          icon?: string | null
          id?: string
          is_active?: boolean
          name: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          display_order?: number | null
          icon?: string | null
          id?: string
          is_active?: boolean
          name?: string
          updated_at?: string
        }
        Relationships: []
      }
      shop_items: {
        Row: {
          category_id: string | null
          created_at: string
          description: string | null
          id: string
          image_url: string | null
          is_active: boolean
          is_premium: boolean | null
          name: string
          price_mmk: number
          price_points: number
          stock_quantity: number | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          category_id?: string | null
          created_at?: string
          description?: string | null
          id?: string
          image_url?: string | null
          is_active?: boolean
          is_premium?: boolean | null
          name: string
          price_mmk?: number
          price_points?: number
          stock_quantity?: number | null
          updated_at?: string
        }
        Update: {
          category_id?: string | null
          created_at?: string
          description?: string | null
          id?: string
          image_url?: string | null
          is_active?: boolean
          is_premium?: boolean | null
          name?: string
          price_mmk?: number
          price_points?: number
          stock_quantity?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "shop_items_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "shop_categories"
            referencedColumns: ["id"]
          },
        ]
      }
      spinner_spins: {
        Row: {
          created_at: string | null
          id: string
          points_won: number
          spin_date: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          id?: string
          points_won: number
          spin_date?: string
          user_id: string
        }
        Update: {
          created_at?: string | null
          id?: string
          points_won?: number
          spin_date?: string
          user_id?: string
        }
        Relationships: []
      }
      support_messages: {
        Row: {
          body: string
          created_at: string
          id: string
          is_read: boolean
          order_id: string | null
          sender_role: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string
          id?: string
          is_read?: boolean
          order_id?: string | null
          sender_role: string
          user_id: string
        }
        Update: {
          body?: string
          created_at?: string
          id?: string
          is_read?: boolean
          order_id?: string | null
          sender_role?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "support_messages_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      suppressed_emails: {
        Row: {
          created_at: string
          email: string
          id: string
          metadata: Json | null
          reason: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          metadata?: Json | null
          reason: string
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          metadata?: Json | null
          reason?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string | null
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string | null
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      wallet_deposits: {
        Row: {
          admin_notes: string | null
          amount: number
          approved_at: string | null
          approved_by: string | null
          created_at: string | null
          id: string
          rejected_at: string | null
          rejected_by: string | null
          screenshot_url: string
          status: string
          telegram_message_id: number | null
          transaction_id: string | null
          updated_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          admin_notes?: string | null
          amount: number
          approved_at?: string | null
          approved_by?: string | null
          created_at?: string | null
          id?: string
          rejected_at?: string | null
          rejected_by?: string | null
          screenshot_url: string
          status?: string
          telegram_message_id?: number | null
          transaction_id?: string | null
          updated_at?: string | null
          user_id: string
        }
        Update: {
          admin_notes?: string | null
          amount?: number
          approved_at?: string | null
          approved_by?: string | null
          created_at?: string | null
          id?: string
          rejected_at?: string | null
          rejected_by?: string | null
          screenshot_url?: string
          status?: string
          telegram_message_id?: number | null
          transaction_id?: string | null
          updated_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      wallet_transactions: {
        Row: {
          amount: number
          balance_after: number
          created_at: string | null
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
          created_at?: string | null
          description?: string | null
          id?: string
          reference_id?: string | null
          transaction_type: string
          user_id: string
        }
        Update: {
          amount?: number
          balance_after?: number
          created_at?: string | null
          description?: string | null
          id?: string
          reference_id?: string | null
          transaction_type?: string
          user_id?: string
        }
        Relationships: []
      }
      withdrawal_items: {
        Row: {
          created_at: string
          description: string | null
          id: number
          image_url: string | null
          is_active: boolean
          name: string
          points_required: number
          updated_at: string
          value_amount: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          id?: number
          image_url?: string | null
          is_active?: boolean
          name: string
          points_required: number
          updated_at?: string
          value_amount: number
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: number
          image_url?: string | null
          is_active?: boolean
          name?: string
          points_required?: number
          updated_at?: string
          value_amount?: number
        }
        Relationships: []
      }
      withdrawal_settings: {
        Row: {
          created_at: string | null
          enabled: boolean
          exchange_rate: number
          id: string
          minimum_points: number
          terms_conditions: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          enabled?: boolean
          exchange_rate?: number
          id?: string
          minimum_points?: number
          terms_conditions?: string | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          enabled?: boolean
          exchange_rate?: number
          id?: string
          minimum_points?: number
          terms_conditions?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
    }
    Views: {
      game_leaderboard: {
        Row: {
          avatar_url: string | null
          game_points: number | null
          id: string | null
          name: string | null
          total_games: number | null
          total_wins: number | null
        }
        ComputedFields: never
        Relationships: []
      }
      leaderboard: {
        Row: {
          created_at: string | null
          id: string | null
          name: string | null
          points: number | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          id?: string | null
          name?: string | null
          points?: number | null
        }
        Update: {
          created_at?: string | null
          id?: string | null
          name?: string | null
          points?: number | null
        }
        Relationships: []
      }
      public_profiles: {
        Row: {
          account_status: string | null
          avatar_url: string | null
          created_at: string | null
          game_points: number | null
          id: string | null
          is_active_visible: boolean | null
          last_seen_at: string | null
          last_seen_privacy: string | null
          name: string | null
          points: number | null
          total_coins: number | null
        }
        ComputedFields: never
        Relationships: []
      }
    }
    Functions: {
      _public_profiles_rows: {
        Args: Record<PropertyKey, never>
        Returns: {
          account_status: string
          avatar_url: string
          created_at: string
          game_points: number
          id: string
          is_active_visible: boolean
          last_seen_at: string
          last_seen_privacy: string
          name: string
          points: number
          total_coins: number
        }[]
      }
      admin_adjust_wallet: {
        Args: { p_amount: number; p_note?: string; p_user_id: string }
        Returns: Json
      }
      admin_grant_coin_bonus: {
        Args: { bonus_amount: number; note?: string; target_user_id: string }
        Returns: undefined
      }
      admin_process_deposit: {
        Args: { p_action: string; p_deposit_id: string; p_notes?: string }
        Returns: Json
      }
      can_access_conversation_topic: {
        Args: { _topic: string }
        Returns: boolean
      }
      chat_earning_public_settings: {
        Args: Record<PropertyKey, never>
        Returns: {
          cooldown_seconds: number
          daily_cap: number
          enabled: boolean
          home_country: string
          min_message_length: number
          require_vpn: boolean
          reward_per_message: number
        }[]
      }
      gallery_photos: {
        Args: Record<PropertyKey, never>
        Returns: {
          category: string
          client_name: string
          created_at: string
          file_size: number
          id: number
          preview_image: string
          requires_pin: boolean
          shooting_date: string
        }[]
      }
      game_points_public_settings: {
        Args: Record<PropertyKey, never>
        Returns: {
          base_play_points: number
          cooldown_seconds: number
          daily_limit: number
          high_score_bonus_points: number
          high_score_threshold: number
          win_bonus_points: number
        }[]
      }
      generate_referral_code: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      get_daily_game_points: { Args: { p_user_id: string }; Returns: number }
      get_daily_points_earned: {
        Args: { exclude_spin?: boolean; user_id_param: string }
        Returns: number
      }
      get_my_referrals: {
        Args: Record<PropertyKey, never>
        Returns: {
          avatar_url: string
          email: string
          id: string
          joined_at: string
          name: string
        }[]
      }
      get_top_referrers: {
        Args: { limit_count?: number }
        Returns: {
          avatar_url: string
          created_at: string
          email: string
          game_points: number
          name: string
          points: number
          referral_count: number
          user_id: string
        }[]
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_premium_active: { Args: { _user_id: string }; Returns: boolean }
      max_game_points_for: { Args: { _game: string }; Returns: number }
      mini_game_public_settings: {
        Args: Record<PropertyKey, never>
        Returns: {
          game_id: string
          is_active: boolean
          points_override: number
        }[]
      }
      mlbb_dex_status: {
        Args: Record<PropertyKey, never>
        Returns: {
          events_count: number
          last_attempt_at: string
          last_success_at: string
          skins_count: number
          source_license: string
          source_name: string
          source_url: string
          status: string
        }[]
      }
      mlbb_events_last_sync: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      mmpay_apply_webhook: {
        Args: {
          p_amount: number
          p_currency: string
          p_environment: string
          p_event_id: string
          p_method?: string
          p_order_id: string
          p_status: string
          p_transaction_ref_id: string
          p_vendor?: string
          p_vendor_qr_ref_id?: string
        }
        Returns: Json
      }
      purchase_kg_reseller: {
        Args: {
          p_discount_mmk: number
          p_game_id: string
          p_player_name: string
          p_product_id: number
          p_server_id: string
          p_user_id: string
        }
        Returns: {
          new_balance: number
          order_id: string
        }[]
      }
      purchase_product_wallet: {
        Args: {
          p_delivery_address?: string
          p_game_id?: string
          p_phone_number?: string
          p_plan_id?: string
          p_plan_name?: string
          p_player_name?: string
          p_product_id: number
          p_quantity?: number
          p_server_id?: string
        }
        Returns: {
          new_balance: number
          order_id: string
        }[]
      }
      search_public_profiles: {
        Args: { limit_count?: number; q: string; sort_by?: string }
        Returns: {
          avatar_url: string
          created_at: string
          id: string
          last_seen_at: string
          name: string
        }[]
      }
      seasonal_effects_config: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      telegram_process_deposit: {
        Args: { p_action: string; p_deposit_id: string; p_notes?: string }
        Returns: Json
      }
    }
    Enums: {
      app_role: "admin" | "user" | "mobile_admin"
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
      app_role: ["admin", "user", "mobile_admin"],
    },
  },
} as const
