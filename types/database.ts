export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: '14.1'
  }
  graphql_public: {
    Tables: {
      [_ in never]: never
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      graphql: {
        Args: {
          extensions?: Json
          operationName?: string
          query?: string
          variables?: Json
        }
        Returns: Json
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
  pgmq_public: {
    Tables: {
      [_ in never]: never
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      archive: {
        Args: { message_id: number; queue_name: string }
        Returns: boolean
      }
      delete: {
        Args: { message_id: number; queue_name: string }
        Returns: boolean
      }
      pop: {
        Args: { queue_name: string }
        Returns: unknown[]
        SetofOptions: {
          from: '*'
          to: 'message_record'
          isOneToOne: false
          isSetofReturn: true
        }
      }
      read: {
        Args: { n: number; queue_name: string; sleep_seconds: number }
        Returns: unknown[]
        SetofOptions: {
          from: '*'
          to: 'message_record'
          isOneToOne: false
          isSetofReturn: true
        }
      }
      send: {
        Args: { message: Json; queue_name: string; sleep_seconds?: number }
        Returns: number[]
      }
      send_batch: {
        Args: { messages: Json[]; queue_name: string; sleep_seconds?: number }
        Returns: number[]
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
  public: {
    Tables: {
      follows: {
        Row: {
          created_at: string
          followee_id: string
          follower_id: string
        }
        Insert: {
          created_at?: string
          followee_id: string
          follower_id: string
        }
        Update: {
          created_at?: string
          followee_id?: string
          follower_id?: string
        }
        Relationships: [
          {
            foreignKeyName: 'follows_followee_id_fkey'
            columns: ['followee_id']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'follows_follower_id_fkey'
            columns: ['follower_id']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
        ]
      }
      meal_plan_fill_jobs: {
        Row: {
          created_at: string
          custom_instructions: string
          errors: Json[]
          id: string
          include_sides: boolean
          meal_types: string[]
          profile_id: string
          quick_preferences: string[]
          result: Json | null
          status: string
          status_message: string
          updated_at: string
          week_start: string
        }
        Insert: {
          created_at?: string
          custom_instructions?: string
          errors?: Json[]
          id?: string
          include_sides?: boolean
          meal_types?: string[]
          profile_id: string
          quick_preferences?: string[]
          result?: Json | null
          status?: string
          status_message?: string
          updated_at?: string
          week_start: string
        }
        Update: {
          created_at?: string
          custom_instructions?: string
          errors?: Json[]
          id?: string
          include_sides?: boolean
          meal_types?: string[]
          profile_id?: string
          quick_preferences?: string[]
          result?: Json | null
          status?: string
          status_message?: string
          updated_at?: string
          week_start?: string
        }
        Relationships: [
          {
            foreignKeyName: 'meal_plan_fill_jobs_profile_id_fkey'
            columns: ['profile_id']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
        ]
      }
      meal_plan_items: {
        Row: {
          created_at: string
          id: string
          meal_date: string
          meal_plan_id: string
          meal_type: string
          recipe_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          meal_date: string
          meal_plan_id: string
          meal_type?: string
          recipe_id: string
        }
        Update: {
          created_at?: string
          id?: string
          meal_date?: string
          meal_plan_id?: string
          meal_type?: string
          recipe_id?: string
        }
        Relationships: [
          {
            foreignKeyName: 'meal_plan_items_meal_plan_id_fkey'
            columns: ['meal_plan_id']
            isOneToOne: false
            referencedRelation: 'meal_plans'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'meal_plan_items_recipe_id_fkey'
            columns: ['recipe_id']
            isOneToOne: false
            referencedRelation: 'recipes'
            referencedColumns: ['id']
          },
        ]
      }
      meal_plans: {
        Row: {
          created_at: string
          id: string
          profile_id: string
          updated_at: string
          week_start: string
        }
        Insert: {
          created_at?: string
          id?: string
          profile_id: string
          updated_at?: string
          week_start: string
        }
        Update: {
          created_at?: string
          id?: string
          profile_id?: string
          updated_at?: string
          week_start?: string
        }
        Relationships: [
          {
            foreignKeyName: 'meal_plans_profile_id_fkey'
            columns: ['profile_id']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
        ]
      }
      profiles: {
        Row: {
          add_flow_onboarding_completed_at: string | null
          avatar_path: string | null
          created_at: string
          display_name: string | null
          id: string
          updated_at: string
        }
        Insert: {
          add_flow_onboarding_completed_at?: string | null
          avatar_path?: string | null
          created_at?: string
          display_name?: string | null
          id: string
          updated_at?: string
        }
        Update: {
          add_flow_onboarding_completed_at?: string | null
          avatar_path?: string | null
          created_at?: string
          display_name?: string | null
          id?: string
          updated_at?: string
        }
        Relationships: []
      }
      recipe_book_import_jobs: {
        Row: {
          created_at: string
          created_recipe_ids: string[]
          current_page: number | null
          errors: Json[]
          extract_images: boolean
          extracted_recipes: Json
          file_name: string
          file_path: string
          id: string
          profile_id: string
          recipes_found: number | null
          status: string
          status_message: string
          total_pages: number | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          created_recipe_ids?: string[]
          current_page?: number | null
          errors?: Json[]
          extract_images?: boolean
          extracted_recipes?: Json
          file_name?: string
          file_path: string
          id?: string
          profile_id: string
          recipes_found?: number | null
          status?: string
          status_message?: string
          total_pages?: number | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_recipe_ids?: string[]
          current_page?: number | null
          errors?: Json[]
          extract_images?: boolean
          extracted_recipes?: Json
          file_name?: string
          file_path?: string
          id?: string
          profile_id?: string
          recipes_found?: number | null
          status?: string
          status_message?: string
          total_pages?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'recipe_book_import_jobs_profile_id_fkey'
            columns: ['profile_id']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
        ]
      }
      recipe_categories: {
        Row: {
          created_at: string
          id: string
          image_path: string | null
          name: string
          slug: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          id?: string
          image_path?: string | null
          name: string
          slug: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          image_path?: string | null
          name?: string
          slug?: string
          updated_at?: string
        }
        Relationships: []
      }
      recipe_favorites: {
        Row: {
          created_at: string
          id: string
          profile_id: string
          recipe_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          profile_id: string
          recipe_id: string
        }
        Update: {
          created_at?: string
          id?: string
          profile_id?: string
          recipe_id?: string
        }
        Relationships: [
          {
            foreignKeyName: 'recipe_favorites_profile_id_fkey'
            columns: ['profile_id']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'recipe_favorites_recipe_id_fkey'
            columns: ['recipe_id']
            isOneToOne: false
            referencedRelation: 'recipes'
            referencedColumns: ['id']
          },
        ]
      }
      recipe_import_images: {
        Row: {
          created_at: string
          id: string
          job_id: string
          path: string
        }
        Insert: {
          created_at?: string
          id?: string
          job_id: string
          path: string
        }
        Update: {
          created_at?: string
          id?: string
          job_id?: string
          path?: string
        }
        Relationships: [
          {
            foreignKeyName: 'recipe_import_images_job_id_fkey'
            columns: ['job_id']
            isOneToOne: false
            referencedRelation: 'recipe_import_jobs'
            referencedColumns: ['id']
          },
        ]
      }
      recipe_import_jobs: {
        Row: {
          consolidated_recipe: Json | null
          created_at: string
          errors: Json[]
          id: string
          image_analysis: Json
          import_flags: string[]
          profile_id: string
          recipe_id: string | null
          source_text: string | null
          source_url: string | null
          status: string
          status_message: string
          updated_at: string
        }
        Insert: {
          consolidated_recipe?: Json | null
          created_at?: string
          errors?: Json[]
          id?: string
          image_analysis?: Json
          import_flags?: string[]
          profile_id: string
          recipe_id?: string | null
          source_text?: string | null
          source_url?: string | null
          status?: string
          status_message?: string
          updated_at?: string
        }
        Update: {
          consolidated_recipe?: Json | null
          created_at?: string
          errors?: Json[]
          id?: string
          image_analysis?: Json
          import_flags?: string[]
          profile_id?: string
          recipe_id?: string | null
          source_text?: string | null
          source_url?: string | null
          status?: string
          status_message?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'recipe_import_jobs_profile_id_fkey'
            columns: ['profile_id']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'recipe_import_jobs_recipe_id_fkey'
            columns: ['recipe_id']
            isOneToOne: false
            referencedRelation: 'recipes'
            referencedColumns: ['id']
          },
        ]
      }
      recipe_ingredients: {
        Row: {
          body: string
          created_at: string
          id: string
          position: number
          recipe_id: string
        }
        Insert: {
          body: string
          created_at?: string
          id?: string
          position: number
          recipe_id: string
        }
        Update: {
          body?: string
          created_at?: string
          id?: string
          position?: number
          recipe_id?: string
        }
        Relationships: [
          {
            foreignKeyName: 'recipe_ingredients_recipe_id_fkey'
            columns: ['recipe_id']
            isOneToOne: false
            referencedRelation: 'recipes'
            referencedColumns: ['id']
          },
        ]
      }
      recipe_share_snapshots: {
        Row: {
          created_at: string
          recipe_id: string
          share_slug: string
          snapshot: Json
        }
        Insert: {
          created_at?: string
          recipe_id: string
          share_slug: string
          snapshot: Json
        }
        Update: {
          created_at?: string
          recipe_id?: string
          share_slug?: string
          snapshot?: Json
        }
        Relationships: [
          {
            foreignKeyName: 'recipe_share_snapshots_recipe_id_fkey'
            columns: ['recipe_id']
            isOneToOne: true
            referencedRelation: 'recipes'
            referencedColumns: ['id']
          },
        ]
      }
      recipe_steps: {
        Row: {
          body: string
          created_at: string
          id: string
          position: number
          recipe_id: string
        }
        Insert: {
          body: string
          created_at?: string
          id?: string
          position: number
          recipe_id: string
        }
        Update: {
          body?: string
          created_at?: string
          id?: string
          position?: number
          recipe_id?: string
        }
        Relationships: [
          {
            foreignKeyName: 'recipe_steps_recipe_id_fkey'
            columns: ['recipe_id']
            isOneToOne: false
            referencedRelation: 'recipes'
            referencedColumns: ['id']
          },
        ]
      }
      recipe_tags: {
        Row: {
          created_at: string
          id: string
          label: string
          recipe_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          label: string
          recipe_id: string
        }
        Update: {
          created_at?: string
          id?: string
          label?: string
          recipe_id?: string
        }
        Relationships: [
          {
            foreignKeyName: 'recipe_tags_recipe_id_fkey'
            columns: ['recipe_id']
            isOneToOne: false
            referencedRelation: 'recipes'
            referencedColumns: ['id']
          },
        ]
      }
      recipes: {
        Row: {
          category_id: string | null
          cook_time: string | null
          created_at: string
          deleted_at: string | null
          description: string | null
          hero_image_status: string
          id: string
          image_path: string | null
          owner_id: string
          servings: string | null
          title: string
          updated_at: string
        }
        Insert: {
          category_id?: string | null
          cook_time?: string | null
          created_at?: string
          deleted_at?: string | null
          description?: string | null
          hero_image_status?: string
          id?: string
          image_path?: string | null
          owner_id: string
          servings?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          category_id?: string | null
          cook_time?: string | null
          created_at?: string
          deleted_at?: string | null
          description?: string | null
          hero_image_status?: string
          id?: string
          image_path?: string | null
          owner_id?: string
          servings?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'recipes_category_id_fkey'
            columns: ['category_id']
            isOneToOne: false
            referencedRelation: 'recipe_categories'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'recipes_owner_id_fkey'
            columns: ['owner_id']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
        ]
      }
      shopping_list_validation_jobs: {
        Row: {
          created_at: string
          errors: Json[]
          id: string
          input_list: Json
          profile_id: string
          result: Json | null
          status: string
          status_message: string
          updated_at: string
          week_start: string
        }
        Insert: {
          created_at?: string
          errors?: Json[]
          id?: string
          input_list: Json
          profile_id: string
          result?: Json | null
          status?: string
          status_message?: string
          updated_at?: string
          week_start: string
        }
        Update: {
          created_at?: string
          errors?: Json[]
          id?: string
          input_list?: Json
          profile_id?: string
          result?: Json | null
          status?: string
          status_message?: string
          updated_at?: string
          week_start?: string
        }
        Relationships: [
          {
            foreignKeyName: 'shopping_list_validation_jobs_profile_id_fkey'
            columns: ['profile_id']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
        ]
      }
      signup_emails: {
        Row: {
          created_at: string
          email: string
          id: string
          ip_hash: string | null
          referrer: string | null
          source: string
          user_agent: string | null
        }
        Insert: {
          created_at?: string
          email: string
          id?: string
          ip_hash?: string | null
          referrer?: string | null
          source?: string
          user_agent?: string | null
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          ip_hash?: string | null
          referrer?: string | null
          source?: string
          user_agent?: string | null
        }
        Relationships: []
      }
      usage_actions: {
        Row: {
          action_type: string | null
          consume_count: number
          created_at: string
          id: string
          limit_count: number
          metadata: Json
          metric: string
          period_start: string | null
          plan: string
          profile_id: string
          reference_id: string | null
          reference_type: string | null
          remaining_count: number
          used_after: number
          used_before: number
          window_name: string
        }
        Insert: {
          action_type?: string | null
          consume_count: number
          created_at?: string
          id?: string
          limit_count: number
          metadata?: Json
          metric: string
          period_start?: string | null
          plan: string
          profile_id: string
          reference_id?: string | null
          reference_type?: string | null
          remaining_count: number
          used_after: number
          used_before: number
          window_name: string
        }
        Update: {
          action_type?: string | null
          consume_count?: number
          created_at?: string
          id?: string
          limit_count?: number
          metadata?: Json
          metric?: string
          period_start?: string | null
          plan?: string
          profile_id?: string
          reference_id?: string | null
          reference_type?: string | null
          remaining_count?: number
          used_after?: number
          used_before?: number
          window_name?: string
        }
        Relationships: [
          {
            foreignKeyName: 'usage_actions_profile_id_fkey'
            columns: ['profile_id']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
        ]
      }
      usage_counters: {
        Row: {
          created_at: string
          id: string
          metric: string
          period_start: string | null
          profile_id: string
          updated_at: string
          used_count: number
          window_name: string
        }
        Insert: {
          created_at?: string
          id?: string
          metric: string
          period_start?: string | null
          profile_id: string
          updated_at?: string
          used_count?: number
          window_name: string
        }
        Update: {
          created_at?: string
          id?: string
          metric?: string
          period_start?: string | null
          profile_id?: string
          updated_at?: string
          used_count?: number
          window_name?: string
        }
        Relationships: [
          {
            foreignKeyName: 'usage_counters_profile_id_fkey'
            columns: ['profile_id']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
        ]
      }
      usage_limits: {
        Row: {
          created_at: string
          limit_count: number
          metric: string
          plan: string
          updated_at: string
          window_name: string
        }
        Insert: {
          created_at?: string
          limit_count: number
          metric: string
          plan: string
          updated_at?: string
          window_name: string
        }
        Update: {
          created_at?: string
          limit_count?: number
          metric?: string
          plan?: string
          updated_at?: string
          window_name?: string
        }
        Relationships: []
      }
      user_subscriptions: {
        Row: {
          created_at: string
          current_period_end: string | null
          current_period_start: string | null
          id: string
          latest_transaction_id: string | null
          original_transaction_id: string | null
          product_id: string
          profile_id: string
          provider: string
          status: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          current_period_end?: string | null
          current_period_start?: string | null
          id?: string
          latest_transaction_id?: string | null
          original_transaction_id?: string | null
          product_id: string
          profile_id: string
          provider: string
          status: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          current_period_end?: string | null
          current_period_start?: string | null
          id?: string
          latest_transaction_id?: string | null
          original_transaction_id?: string | null
          product_id?: string
          profile_id?: string
          provider?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'user_subscriptions_profile_id_fkey'
            columns: ['profile_id']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      admin_grant_lifetime_pro: {
        Args: { target_profile_id: string }
        Returns: Json
      }
      admin_list_lifetime_pro: {
        Args: never
        Returns: {
          created_at: string
          current_period_end: string
          current_period_start: string
          product_id: string
          profile_id: string
          provider: string
          status: string
          updated_at: string
        }[]
      }
      admin_revoke_lifetime_pro: {
        Args: { target_profile_id: string }
        Returns: Json
      }
      consume_usage: { Args: { options: Json }; Returns: Json }
      create_recipe_book_import_job:
        | {
            Args: { file_name?: string; file_path: string; profile_id: string }
            Returns: string
          }
        | {
            Args: {
              extract_images?: boolean
              file_name?: string
              file_path: string
              profile_id: string
            }
            Returns: string
          }
      create_recipe_import_job: {
        Args: {
          image_paths: string[]
          profile_id: string
          source_text?: string
          source_url?: string
        }
        Returns: string
      }
      create_recipe_share_snapshot: {
        Args: { recipe_id: string }
        Returns: string
      }
      follow_user: { Args: { target_user_id: string }; Returns: undefined }
      get_current_plan: { Args: { target_profile_id: string }; Returns: string }
      get_my_plan: { Args: never; Returns: string }
      get_my_usage_summary: {
        Args: never
        Returns: {
          limit_count: number
          metric: string
          period_start: string
          plan: string
          remaining_count: number
          used_count: number
          window_name: string
        }[]
      }
      get_recipe_share_snapshot: { Args: { share_slug: string }; Returns: Json }
      get_usage_limit: {
        Args: { metric_name: string; plan_name: string }
        Returns: {
          limit_count: number
          window_name: string
        }[]
      }
      sync_revenuecat_subscription: { Args: { options: Json }; Returns: Json }
      unfollow_user: { Args: { target_user_id: string }; Returns: undefined }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
  storage: {
    Tables: {
      buckets: {
        Row: {
          allowed_mime_types: string[] | null
          avif_autodetection: boolean | null
          created_at: string | null
          file_size_limit: number | null
          id: string
          name: string
          owner: string | null
          owner_id: string | null
          public: boolean | null
          type: Database['storage']['Enums']['buckettype']
          updated_at: string | null
        }
        Insert: {
          allowed_mime_types?: string[] | null
          avif_autodetection?: boolean | null
          created_at?: string | null
          file_size_limit?: number | null
          id: string
          name: string
          owner?: string | null
          owner_id?: string | null
          public?: boolean | null
          type?: Database['storage']['Enums']['buckettype']
          updated_at?: string | null
        }
        Update: {
          allowed_mime_types?: string[] | null
          avif_autodetection?: boolean | null
          created_at?: string | null
          file_size_limit?: number | null
          id?: string
          name?: string
          owner?: string | null
          owner_id?: string | null
          public?: boolean | null
          type?: Database['storage']['Enums']['buckettype']
          updated_at?: string | null
        }
        Relationships: []
      }
      buckets_analytics: {
        Row: {
          created_at: string
          deleted_at: string | null
          format: string
          id: string
          name: string
          type: Database['storage']['Enums']['buckettype']
          updated_at: string
        }
        Insert: {
          created_at?: string
          deleted_at?: string | null
          format?: string
          id?: string
          name: string
          type?: Database['storage']['Enums']['buckettype']
          updated_at?: string
        }
        Update: {
          created_at?: string
          deleted_at?: string | null
          format?: string
          id?: string
          name?: string
          type?: Database['storage']['Enums']['buckettype']
          updated_at?: string
        }
        Relationships: []
      }
      buckets_vectors: {
        Row: {
          created_at: string
          id: string
          type: Database['storage']['Enums']['buckettype']
          updated_at: string
        }
        Insert: {
          created_at?: string
          id: string
          type?: Database['storage']['Enums']['buckettype']
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          type?: Database['storage']['Enums']['buckettype']
          updated_at?: string
        }
        Relationships: []
      }
      migrations: {
        Row: {
          executed_at: string | null
          hash: string
          id: number
          name: string
        }
        Insert: {
          executed_at?: string | null
          hash: string
          id: number
          name: string
        }
        Update: {
          executed_at?: string | null
          hash?: string
          id?: number
          name?: string
        }
        Relationships: []
      }
      objects: {
        Row: {
          bucket_id: string | null
          created_at: string | null
          id: string
          last_accessed_at: string | null
          level: number | null
          metadata: Json | null
          name: string | null
          owner: string | null
          owner_id: string | null
          path_tokens: string[] | null
          updated_at: string | null
          user_metadata: Json | null
          version: string | null
        }
        Insert: {
          bucket_id?: string | null
          created_at?: string | null
          id?: string
          last_accessed_at?: string | null
          level?: number | null
          metadata?: Json | null
          name?: string | null
          owner?: string | null
          owner_id?: string | null
          path_tokens?: string[] | null
          updated_at?: string | null
          user_metadata?: Json | null
          version?: string | null
        }
        Update: {
          bucket_id?: string | null
          created_at?: string | null
          id?: string
          last_accessed_at?: string | null
          level?: number | null
          metadata?: Json | null
          name?: string | null
          owner?: string | null
          owner_id?: string | null
          path_tokens?: string[] | null
          updated_at?: string | null
          user_metadata?: Json | null
          version?: string | null
        }
        Relationships: [
          {
            foreignKeyName: 'objects_bucketId_fkey'
            columns: ['bucket_id']
            isOneToOne: false
            referencedRelation: 'buckets'
            referencedColumns: ['id']
          },
        ]
      }
      prefixes: {
        Row: {
          bucket_id: string
          created_at: string | null
          level: number
          name: string
          updated_at: string | null
        }
        Insert: {
          bucket_id: string
          created_at?: string | null
          level?: number
          name: string
          updated_at?: string | null
        }
        Update: {
          bucket_id?: string
          created_at?: string | null
          level?: number
          name?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: 'prefixes_bucketId_fkey'
            columns: ['bucket_id']
            isOneToOne: false
            referencedRelation: 'buckets'
            referencedColumns: ['id']
          },
        ]
      }
      s3_multipart_uploads: {
        Row: {
          bucket_id: string
          created_at: string
          id: string
          in_progress_size: number
          key: string
          owner_id: string | null
          upload_signature: string
          user_metadata: Json | null
          version: string
        }
        Insert: {
          bucket_id: string
          created_at?: string
          id: string
          in_progress_size?: number
          key: string
          owner_id?: string | null
          upload_signature: string
          user_metadata?: Json | null
          version: string
        }
        Update: {
          bucket_id?: string
          created_at?: string
          id?: string
          in_progress_size?: number
          key?: string
          owner_id?: string | null
          upload_signature?: string
          user_metadata?: Json | null
          version?: string
        }
        Relationships: [
          {
            foreignKeyName: 's3_multipart_uploads_bucket_id_fkey'
            columns: ['bucket_id']
            isOneToOne: false
            referencedRelation: 'buckets'
            referencedColumns: ['id']
          },
        ]
      }
      s3_multipart_uploads_parts: {
        Row: {
          bucket_id: string
          created_at: string
          etag: string
          id: string
          key: string
          owner_id: string | null
          part_number: number
          size: number
          upload_id: string
          version: string
        }
        Insert: {
          bucket_id: string
          created_at?: string
          etag: string
          id?: string
          key: string
          owner_id?: string | null
          part_number: number
          size?: number
          upload_id: string
          version: string
        }
        Update: {
          bucket_id?: string
          created_at?: string
          etag?: string
          id?: string
          key?: string
          owner_id?: string | null
          part_number?: number
          size?: number
          upload_id?: string
          version?: string
        }
        Relationships: [
          {
            foreignKeyName: 's3_multipart_uploads_parts_bucket_id_fkey'
            columns: ['bucket_id']
            isOneToOne: false
            referencedRelation: 'buckets'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 's3_multipart_uploads_parts_upload_id_fkey'
            columns: ['upload_id']
            isOneToOne: false
            referencedRelation: 's3_multipart_uploads'
            referencedColumns: ['id']
          },
        ]
      }
      vector_indexes: {
        Row: {
          bucket_id: string
          created_at: string
          data_type: string
          dimension: number
          distance_metric: string
          id: string
          metadata_configuration: Json | null
          name: string
          updated_at: string
        }
        Insert: {
          bucket_id: string
          created_at?: string
          data_type: string
          dimension: number
          distance_metric: string
          id?: string
          metadata_configuration?: Json | null
          name: string
          updated_at?: string
        }
        Update: {
          bucket_id?: string
          created_at?: string
          data_type?: string
          dimension?: number
          distance_metric?: string
          id?: string
          metadata_configuration?: Json | null
          name?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'vector_indexes_bucket_id_fkey'
            columns: ['bucket_id']
            isOneToOne: false
            referencedRelation: 'buckets_vectors'
            referencedColumns: ['id']
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      add_prefixes: {
        Args: { _bucket_id: string; _name: string }
        Returns: undefined
      }
      can_insert_object: {
        Args: { bucketid: string; metadata: Json; name: string; owner: string }
        Returns: undefined
      }
      delete_leaf_prefixes: {
        Args: { bucket_ids: string[]; names: string[] }
        Returns: undefined
      }
      delete_prefix: {
        Args: { _bucket_id: string; _name: string }
        Returns: boolean
      }
      extension: { Args: { name: string }; Returns: string }
      filename: { Args: { name: string }; Returns: string }
      foldername: { Args: { name: string }; Returns: string[] }
      get_level: { Args: { name: string }; Returns: number }
      get_prefix: { Args: { name: string }; Returns: string }
      get_prefixes: { Args: { name: string }; Returns: string[] }
      get_size_by_bucket: {
        Args: never
        Returns: {
          bucket_id: string
          size: number
        }[]
      }
      list_multipart_uploads_with_delimiter: {
        Args: {
          bucket_id: string
          delimiter_param: string
          max_keys?: number
          next_key_token?: string
          next_upload_token?: string
          prefix_param: string
        }
        Returns: {
          created_at: string
          id: string
          key: string
        }[]
      }
      list_objects_with_delimiter: {
        Args: {
          bucket_id: string
          delimiter_param: string
          max_keys?: number
          next_token?: string
          prefix_param: string
          start_after?: string
        }
        Returns: {
          id: string
          metadata: Json
          name: string
          updated_at: string
        }[]
      }
      lock_top_prefixes: {
        Args: { bucket_ids: string[]; names: string[] }
        Returns: undefined
      }
      operation: { Args: never; Returns: string }
      search: {
        Args: {
          bucketname: string
          levels?: number
          limits?: number
          offsets?: number
          prefix: string
          search?: string
          sortcolumn?: string
          sortorder?: string
        }
        Returns: {
          created_at: string
          id: string
          last_accessed_at: string
          metadata: Json
          name: string
          updated_at: string
        }[]
      }
      search_legacy_v1: {
        Args: {
          bucketname: string
          levels?: number
          limits?: number
          offsets?: number
          prefix: string
          search?: string
          sortcolumn?: string
          sortorder?: string
        }
        Returns: {
          created_at: string
          id: string
          last_accessed_at: string
          metadata: Json
          name: string
          updated_at: string
        }[]
      }
      search_v1_optimised: {
        Args: {
          bucketname: string
          levels?: number
          limits?: number
          offsets?: number
          prefix: string
          search?: string
          sortcolumn?: string
          sortorder?: string
        }
        Returns: {
          created_at: string
          id: string
          last_accessed_at: string
          metadata: Json
          name: string
          updated_at: string
        }[]
      }
      search_v2: {
        Args: {
          bucket_name: string
          levels?: number
          limits?: number
          prefix: string
          sort_column?: string
          sort_column_after?: string
          sort_order?: string
          start_after?: string
        }
        Returns: {
          created_at: string
          id: string
          key: string
          last_accessed_at: string
          metadata: Json
          name: string
          updated_at: string
        }[]
      }
    }
    Enums: {
      buckettype: 'STANDARD' | 'ANALYTICS' | 'VECTOR'
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, 'public'>]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema['Tables'] & DefaultSchema['Views'])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Views'])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Views'])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema['Tables'] & DefaultSchema['Views'])
    ? (DefaultSchema['Tables'] & DefaultSchema['Views'])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema['Tables']
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables']
    ? DefaultSchema['Tables'][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema['Tables']
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables']
    ? DefaultSchema['Tables'][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema['Enums']
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions['schema']]['Enums']
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions['schema']]['Enums'][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema['Enums']
    ? DefaultSchema['Enums'][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema['CompositeTypes']
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions['schema']]['CompositeTypes']
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions['schema']]['CompositeTypes'][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema['CompositeTypes']
    ? DefaultSchema['CompositeTypes'][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  graphql_public: {
    Enums: {},
  },
  pgmq_public: {
    Enums: {},
  },
  public: {
    Enums: {},
  },
  storage: {
    Enums: {
      buckettype: ['STANDARD', 'ANALYTICS', 'VECTOR'],
    },
  },
} as const
