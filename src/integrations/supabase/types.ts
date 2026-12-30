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
      account_holds: {
        Row: {
          ends_at: string
          id: string
          lifted_at: string | null
          reason: string | null
          report_id: string | null
          role: string
          starts_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          ends_at: string
          id?: string
          lifted_at?: string | null
          reason?: string | null
          report_id?: string | null
          role: string
          starts_at?: string
          user_id: string
        }
        Update: {
          ends_at?: string
          id?: string
          lifted_at?: string | null
          reason?: string | null
          report_id?: string | null
          role?: string
          starts_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "account_holds_report_id_fkey"
            columns: ["report_id"]
            isOneToOne: false
            referencedRelation: "reports"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "account_holds_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      admin_actions: {
        Row: {
          action: string
          admin_id: string
          created_at: string
          details: NonNullable<Json>
          id: string
          target_id: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          admin_id: string
          created_at?: string
          details?: NonNullable<Json>
          id?: string
          target_id?: string | null
        }
        Update: {
          action?: string
          admin_id?: string
          created_at?: string
          details?: NonNullable<Json>
          id?: string
          target_id?: string | null
        }
        Relationships: []
      }
      ads: {
        Row: {
          active: boolean
          body: string
          created_at: string
          ends_at: string | null
          id: string
          image_url: string | null
          link_url: string
          placement: string
          sponsor: string
          starts_at: string | null
          title: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          body?: string
          created_at?: string
          ends_at?: string | null
          id?: string
          image_url?: string | null
          link_url: string
          placement: string
          sponsor: string
          starts_at?: string | null
          title: string
        }
        Update: {
          active?: boolean
          body?: string
          created_at?: string
          ends_at?: string | null
          id?: string
          image_url?: string | null
          link_url?: string
          placement?: string
          sponsor?: string
          starts_at?: string | null
          title?: string
        }
        Relationships: []
      }
      app_keys: {
        Row: {
          created_at: string
          name: string
          value: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          name: string
          value: string
        }
        Update: {
          created_at?: string
          name?: string
          value?: string
        }
        Relationships: []
      }
      article_comments: {
        Row: {
          article_id: string
          body: string
          created_at: string
          id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          article_id: string
          body: string
          created_at?: string
          id?: string
          user_id: string
        }
        Update: {
          article_id?: string
          body?: string
          created_at?: string
          id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "article_comments_article_id_fkey"
            columns: ["article_id"]
            isOneToOne: false
            referencedRelation: "articles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "article_comments_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      article_likes: {
        Row: {
          article_id: string
          created_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          article_id: string
          created_at?: string
          user_id: string
        }
        Update: {
          article_id?: string
          created_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "article_likes_article_id_fkey"
            columns: ["article_id"]
            isOneToOne: false
            referencedRelation: "articles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "article_likes_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      article_views: {
        Row: {
          article_id: string
          created_at: string
          visitor: string
        }
        ComputedFields: never
        Insert: {
          article_id: string
          created_at?: string
          visitor: string
        }
        Update: {
          article_id?: string
          created_at?: string
          visitor?: string
        }
        Relationships: [
          {
            foreignKeyName: "article_views_article_id_fkey"
            columns: ["article_id"]
            isOneToOne: false
            referencedRelation: "articles"
            referencedColumns: ["id"]
          },
        ]
      }
      articles: {
        Row: {
          adjusted: boolean
          author_id: string
          body_html: string
          comment_count: number
          cover_path: string | null
          created_at: string
          draft: NonNullable<Json>
          excerpt: string
          id: string
          like_count: number
          live_updated_at: string | null
          published_at: string | null
          reading_min: number
          removed_note: string | null
          review: string
          review_note: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          signature: boolean
          slug: string | null
          status: string
          submitted_at: string | null
          title: string
          topic: string | null
          updated_at: string
          view_count: number
        }
        ComputedFields: never
        Insert: {
          adjusted?: boolean
          author_id: string
          body_html?: string
          comment_count?: number
          cover_path?: string | null
          created_at?: string
          draft?: NonNullable<Json>
          excerpt?: string
          id?: string
          like_count?: number
          live_updated_at?: string | null
          published_at?: string | null
          reading_min?: number
          removed_note?: string | null
          review?: string
          review_note?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          signature?: boolean
          slug?: string | null
          status?: string
          submitted_at?: string | null
          title?: string
          topic?: string | null
          updated_at?: string
          view_count?: number
        }
        Update: {
          adjusted?: boolean
          author_id?: string
          body_html?: string
          comment_count?: number
          cover_path?: string | null
          created_at?: string
          draft?: NonNullable<Json>
          excerpt?: string
          id?: string
          like_count?: number
          live_updated_at?: string | null
          published_at?: string | null
          reading_min?: number
          removed_note?: string | null
          review?: string
          review_note?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          signature?: boolean
          slug?: string | null
          status?: string
          submitted_at?: string | null
          title?: string
          topic?: string | null
          updated_at?: string
          view_count?: number
        }
        Relationships: [
          {
            foreignKeyName: "articles_author_id_fkey"
            columns: ["author_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "articles_reviewed_by_fkey"
            columns: ["reviewed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      asaas_customers: {
        Row: {
          created_at: string
          customer_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          customer_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          customer_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "asaas_customers_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      audit_holds: {
        Row: {
          until: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          until: string
          user_id: string
        }
        Update: {
          until?: string
          user_id?: string
        }
        Relationships: []
      }
      blocked_terms: {
        Row: {
          anywhere: boolean
          term: string
        }
        ComputedFields: never
        Insert: {
          anywhere?: boolean
          term: string
        }
        Update: {
          anywhere?: boolean
          term?: string
        }
        Relationships: []
      }
      channel_follows: {
        Row: {
          channel_id: string
          created_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          channel_id: string
          created_at?: string
          user_id: string
        }
        Update: {
          channel_id?: string
          created_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "channel_follows_channel_id_fkey"
            columns: ["channel_id"]
            isOneToOne: false
            referencedRelation: "channels"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "channel_follows_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      channel_professions: {
        Row: {
          channel_id: string
          profession_id: string
        }
        ComputedFields: never
        Insert: {
          channel_id: string
          profession_id: string
        }
        Update: {
          channel_id?: string
          profession_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "channel_professions_channel_id_fkey"
            columns: ["channel_id"]
            isOneToOne: false
            referencedRelation: "channels"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "channel_professions_profession_id_fkey"
            columns: ["profession_id"]
            isOneToOne: false
            referencedRelation: "professions"
            referencedColumns: ["id"]
          },
        ]
      }
      channels: {
        Row: {
          created_at: string
          default_days: number
          description: string
          hidden_at: string | null
          hidden_reason: string | null
          id: string
          name: string
          owner_id: string
          slug: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          default_days?: number
          description?: string
          hidden_at?: string | null
          hidden_reason?: string | null
          id?: string
          name: string
          owner_id: string
          slug: string
        }
        Update: {
          created_at?: string
          default_days?: number
          description?: string
          hidden_at?: string | null
          hidden_reason?: string | null
          id?: string
          name?: string
          owner_id?: string
          slug?: string
        }
        Relationships: [
          {
            foreignKeyName: "channels_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      checkout_claims: {
        Row: {
          expires_at: string
          kind: string
          ref: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          expires_at: string
          kind: string
          ref?: string
          user_id: string
        }
        Update: {
          expires_at?: string
          kind?: string
          ref?: string
          user_id?: string
        }
        Relationships: []
      }
      community_members: {
        Row: {
          created_at: string
          profession_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          profession_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          profession_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "community_members_profession_id_fkey"
            columns: ["profession_id"]
            isOneToOne: false
            referencedRelation: "professions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "community_members_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      contact_addresses: {
        Row: {
          care_of: string
          city: string
          id: string
          kind: string
          neighborhood: string
          postal_code: string
          recipient: string
          state: string
          street: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          care_of?: string
          city: string
          id?: string
          kind: string
          neighborhood?: string
          postal_code: string
          recipient: string
          state: string
          street: string
          updated_at?: string
          user_id: string
        }
        Update: {
          care_of?: string
          city?: string
          id?: string
          kind?: string
          neighborhood?: string
          postal_code?: string
          recipient?: string
          state?: string
          street?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "contact_addresses_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      contact_phones: {
        Row: {
          created_at: string
          id: string
          kind: string
          methods: string[]
          number: string
          shared: boolean
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          kind: string
          methods?: string[]
          number: string
          shared?: boolean
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          kind?: string
          methods?: string[]
          number?: string
          shared?: boolean
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "contact_phones_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      conversation_posts: {
        Row: {
          closed_at: string | null
          closed_by: string | null
          conversation_id: string
          created_at: string
          post_id: string
          released: boolean
        }
        ComputedFields: never
        Insert: {
          closed_at?: string | null
          closed_by?: string | null
          conversation_id: string
          created_at?: string
          post_id: string
          released?: boolean
        }
        Update: {
          closed_at?: string | null
          closed_by?: string | null
          conversation_id?: string
          created_at?: string
          post_id?: string
          released?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "conversation_posts_closed_by_fkey"
            columns: ["closed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conversation_posts_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conversation_posts_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "post_stats"
            referencedColumns: ["post_id"]
          },
          {
            foreignKeyName: "conversation_posts_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
        ]
      }
      conversation_prefs: {
        Row: {
          archived: boolean
          cleared_at: string | null
          conversation_id: string
          favorite: boolean
          note: string | null
          pinned_at: string | null
          remind_at: string | null
          tag: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          archived?: boolean
          cleared_at?: string | null
          conversation_id: string
          favorite?: boolean
          note?: string | null
          pinned_at?: string | null
          remind_at?: string | null
          tag?: string | null
          user_id: string
        }
        Update: {
          archived?: boolean
          cleared_at?: string | null
          conversation_id?: string
          favorite?: boolean
          note?: string | null
          pinned_at?: string | null
          remind_at?: string | null
          tag?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "conversation_prefs_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conversation_prefs_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      conversation_reads: {
        Row: {
          conversation_id: string
          last_read_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          conversation_id: string
          last_read_at?: string
          user_id: string
        }
        Update: {
          conversation_id?: string
          last_read_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "conversation_reads_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conversation_reads_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      conversation_start_log: {
        Row: {
          created_at: string
          id: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: never
          user_id: string
        }
        Update: {
          created_at?: string
          id?: never
          user_id?: string
        }
        Relationships: []
      }
      conversations: {
        Row: {
          created_at: string
          id: string
          last_message_at: string
          post_id: string | null
          user_a: string
          user_b: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          last_message_at?: string
          post_id?: string | null
          user_a: string
          user_b: string
        }
        Update: {
          created_at?: string
          id?: string
          last_message_at?: string
          post_id?: string | null
          user_a?: string
          user_b?: string
        }
        Relationships: [
          {
            foreignKeyName: "conversations_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "post_stats"
            referencedColumns: ["post_id"]
          },
          {
            foreignKeyName: "conversations_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conversations_user_a_fkey"
            columns: ["user_a"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conversations_user_b_fkey"
            columns: ["user_b"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      deleted_records: {
        Row: {
          deleted_at: string
          deleted_by: string | null
          id: number
          record: NonNullable<Json>
          record_id: string | null
          table_name: string
        }
        ComputedFields: never
        Insert: {
          deleted_at?: string
          deleted_by?: string | null
          id?: never
          record: NonNullable<Json>
          record_id?: string | null
          table_name: string
        }
        Update: {
          deleted_at?: string
          deleted_by?: string | null
          id?: never
          record?: NonNullable<Json>
          record_id?: string | null
          table_name?: string
        }
        Relationships: []
      }
      email_outbox: {
        Row: {
          attempts: number
          created_at: string
          dedupe_key: string | null
          essential: boolean
          id: string
          kind: string
          last_error: string | null
          payload: NonNullable<Json>
          resend_id: string | null
          sent_at: string | null
          to_email: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          created_at?: string
          dedupe_key?: string | null
          essential?: boolean
          id?: string
          kind: string
          last_error?: string | null
          payload?: NonNullable<Json>
          resend_id?: string | null
          sent_at?: string | null
          to_email: string
          user_id?: string | null
        }
        Update: {
          attempts?: number
          created_at?: string
          dedupe_key?: string | null
          essential?: boolean
          id?: string
          kind?: string
          last_error?: string | null
          payload?: NonNullable<Json>
          resend_id?: string | null
          sent_at?: string | null
          to_email?: string
          user_id?: string | null
        }
        Relationships: []
      }
      engagements: {
        Row: {
          accepted_at: string | null
          cancelled_by: string | null
          client_id: string
          completed_at: string | null
          conversation_id: string
          created_at: string
          id: string
          post_id: string | null
          provider_id: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          accepted_at?: string | null
          cancelled_by?: string | null
          client_id: string
          completed_at?: string | null
          conversation_id: string
          created_at?: string
          id?: string
          post_id?: string | null
          provider_id: string
          status?: string
          updated_at?: string
        }
        Update: {
          accepted_at?: string | null
          cancelled_by?: string | null
          client_id?: string
          completed_at?: string | null
          conversation_id?: string
          created_at?: string
          id?: string
          post_id?: string | null
          provider_id?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "engagements_cancelled_by_fkey"
            columns: ["cancelled_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "engagements_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "engagements_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "engagements_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "post_stats"
            referencedColumns: ["post_id"]
          },
          {
            foreignKeyName: "engagements_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "engagements_provider_id_fkey"
            columns: ["provider_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      identity_verifications: {
        Row: {
          address_proof_path: string | null
          consent_at: string
          created_at: string
          doc_back_path: string | null
          doc_front_path: string
          files_deleted_at: string | null
          id: string
          reason: string
          reviewed_at: string | null
          reviewed_by: string | null
          selfie_path: string
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          address_proof_path?: string | null
          consent_at?: string
          created_at?: string
          doc_back_path?: string | null
          doc_front_path: string
          files_deleted_at?: string | null
          id?: string
          reason?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          selfie_path: string
          status?: string
          user_id: string
        }
        Update: {
          address_proof_path?: string | null
          consent_at?: string
          created_at?: string
          doc_back_path?: string | null
          doc_front_path?: string
          files_deleted_at?: string | null
          id?: string
          reason?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          selfie_path?: string
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "identity_verifications_reviewed_by_fkey"
            columns: ["reviewed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "identity_verifications_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      instagram_free_months: {
        Row: {
          active_until: string
          email_ending_queued_at: string | null
          granted_at: string
          popup_ended_seen_at: string | null
          popup_ending_seen_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          active_until: string
          email_ending_queued_at?: string | null
          granted_at?: string
          popup_ended_seen_at?: string | null
          popup_ending_seen_at?: string | null
          user_id: string
        }
        Update: {
          active_until?: string
          email_ending_queued_at?: string | null
          granted_at?: string
          popup_ended_seen_at?: string | null
          popup_ending_seen_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "instagram_free_months_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      job_post_log: {
        Row: {
          created_at: string
          id: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: never
          user_id: string
        }
        Update: {
          created_at?: string
          id?: never
          user_id?: string
        }
        Relationships: []
      }
      messages: {
        Row: {
          attachment_expired_at: string | null
          attachment_name: string | null
          attachment_path: string | null
          attachment_size: number | null
          attachment_type: string | null
          content: string
          conversation_id: string
          created_at: string
          id: string
          kind: string
          sender_id: string
        }
        ComputedFields: never
        Insert: {
          attachment_expired_at?: string | null
          attachment_name?: string | null
          attachment_path?: string | null
          attachment_size?: number | null
          attachment_type?: string | null
          content: string
          conversation_id: string
          created_at?: string
          id?: string
          kind?: string
          sender_id: string
        }
        Update: {
          attachment_expired_at?: string | null
          attachment_name?: string | null
          attachment_path?: string | null
          attachment_size?: number | null
          attachment_type?: string | null
          content?: string
          conversation_id?: string
          created_at?: string
          id?: string
          kind?: string
          sender_id?: string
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
            foreignKeyName: "messages_sender_id_fkey"
            columns: ["sender_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      moderator_access_log: {
        Row: {
          at: string
          id: number
          moderator_id: string | null
          report_id: string | null
          what: string
        }
        ComputedFields: never
        Insert: {
          at?: string
          id?: never
          moderator_id?: string | null
          report_id?: string | null
          what: string
        }
        Update: {
          at?: string
          id?: never
          moderator_id?: string | null
          report_id?: string | null
          what?: string
        }
        Relationships: [
          {
            foreignKeyName: "moderator_access_log_moderator_id_fkey"
            columns: ["moderator_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      moderators: {
        Row: {
          created_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "moderators_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      notification_prefs: {
        Row: {
          email: boolean
          emails_optional: boolean
          in_app: boolean
          muted_profession_ids: string[]
          paused_until: string | null
          push: boolean
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          email?: boolean
          emails_optional?: boolean
          in_app?: boolean
          muted_profession_ids?: string[]
          paused_until?: string | null
          push?: boolean
          updated_at?: string
          user_id: string
        }
        Update: {
          email?: boolean
          emails_optional?: boolean
          in_app?: boolean
          muted_profession_ids?: string[]
          paused_until?: string | null
          push?: boolean
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notification_prefs_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          actor_id: string | null
          body: string
          created_at: string
          id: string
          kind: string
          post_id: string | null
          read_at: string | null
          title: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          actor_id?: string | null
          body?: string
          created_at?: string
          id?: string
          kind: string
          post_id?: string | null
          read_at?: string | null
          title: string
          user_id: string
        }
        Update: {
          actor_id?: string | null
          body?: string
          created_at?: string
          id?: string
          kind?: string
          post_id?: string | null
          read_at?: string | null
          title?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_actor_id_fkey"
            columns: ["actor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notifications_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "post_stats"
            referencedColumns: ["post_id"]
          },
          {
            foreignKeyName: "notifications_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "posts"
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
          asaas_payment_id: string
          asaas_subscription_id: string | null
          created_at: string
          id: string
          invoice_url: string | null
          kind: string
          paid_at: string | null
          post_id: string | null
          refunded_at: string | null
          status: string
          user_id: string
          value: number
        }
        ComputedFields: never
        Insert: {
          asaas_payment_id: string
          asaas_subscription_id?: string | null
          created_at?: string
          id?: string
          invoice_url?: string | null
          kind: string
          paid_at?: string | null
          post_id?: string | null
          refunded_at?: string | null
          status?: string
          user_id: string
          value: number
        }
        Update: {
          asaas_payment_id?: string
          asaas_subscription_id?: string | null
          created_at?: string
          id?: string
          invoice_url?: string | null
          kind?: string
          paid_at?: string | null
          post_id?: string | null
          refunded_at?: string | null
          status?: string
          user_id?: string
          value?: number
        }
        Relationships: [
          {
            foreignKeyName: "payments_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      post_locations: {
        Row: {
          lat: number
          lng: number
          post_id: string
          postal_code: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          lat: number
          lng: number
          post_id: string
          postal_code: string
          updated_at?: string
        }
        Update: {
          lat?: number
          lng?: number
          post_id?: string
          postal_code?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "post_locations_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: true
            referencedRelation: "post_stats"
            referencedColumns: ["post_id"]
          },
          {
            foreignKeyName: "post_locations_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: true
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
        ]
      }
      post_photos: {
        Row: {
          created_at: string
          id: string
          path: string
          post_id: string
          sort: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          path: string
          post_id: string
          sort?: number
        }
        Update: {
          created_at?: string
          id?: string
          path?: string
          post_id?: string
          sort?: number
        }
        Relationships: [
          {
            foreignKeyName: "post_photos_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "post_stats"
            referencedColumns: ["post_id"]
          },
          {
            foreignKeyName: "post_photos_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
        ]
      }
      post_waitlist: {
        Row: {
          created_at: string
          post_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          post_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          post_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "post_waitlist_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "post_stats"
            referencedColumns: ["post_id"]
          },
          {
            foreignKeyName: "post_waitlist_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
        ]
      }
      posts: {
        Row: {
          channel_id: string | null
          city: string
          closed_at: string | null
          cover_color: string | null
          cover_icon: string | null
          created_at: string
          description: string
          expires_at: string | null
          hidden_at: string | null
          hidden_reason: string | null
          highlight: boolean
          id: string
          kind: string
          negotiable: boolean
          price: string
          price_value: number | null
          profession_id: string | null
          service_id: string | null
          slug: string
          title: string
          urgent: boolean
          user_id: string | null
          vacancies: number
        }
        ComputedFields: never
        Insert: {
          channel_id?: string | null
          city?: string
          closed_at?: string | null
          cover_color?: string | null
          cover_icon?: string | null
          created_at?: string
          description?: string
          expires_at?: string | null
          hidden_at?: string | null
          hidden_reason?: string | null
          highlight?: boolean
          id?: string
          kind: string
          negotiable?: boolean
          price?: string
          price_value?: never
          profession_id?: string | null
          service_id?: string | null
          slug: string
          title: string
          urgent?: boolean
          user_id?: string | null
          vacancies?: number
        }
        Update: {
          channel_id?: string | null
          city?: string
          closed_at?: string | null
          cover_color?: string | null
          cover_icon?: string | null
          created_at?: string
          description?: string
          expires_at?: string | null
          hidden_at?: string | null
          hidden_reason?: string | null
          highlight?: boolean
          id?: string
          kind?: string
          negotiable?: boolean
          price?: string
          price_value?: never
          profession_id?: string | null
          service_id?: string | null
          slug?: string
          title?: string
          urgent?: boolean
          user_id?: string | null
          vacancies?: number
        }
        Relationships: [
          {
            foreignKeyName: "posts_channel_id_fkey"
            columns: ["channel_id"]
            isOneToOne: false
            referencedRelation: "channels"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "posts_profession_id_fkey"
            columns: ["profession_id"]
            isOneToOne: false
            referencedRelation: "professions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "posts_service_id_fkey"
            columns: ["service_id"]
            isOneToOne: false
            referencedRelation: "services"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "posts_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      professions: {
        Row: {
          active: boolean
          aliases: string[]
          id: string
          name: string
          sector_id: string
          slug: string
          sort: number
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          aliases?: string[]
          id?: string
          name: string
          sector_id: string
          slug: string
          sort?: number
        }
        Update: {
          active?: boolean
          aliases?: string[]
          id?: string
          name?: string
          sector_id?: string
          slug?: string
          sort?: number
        }
        Relationships: [
          {
            foreignKeyName: "professions_sector_id_fkey"
            columns: ["sector_id"]
            isOneToOne: false
            referencedRelation: "sectors"
            referencedColumns: ["id"]
          },
        ]
      }
      profile_private: {
        Row: {
          birth_date: string | null
          consent_at: string | null
          consent_version: string
          first_name: string
          last_name: string
          name_suffix: string
          other_names: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          birth_date?: string | null
          consent_at?: string | null
          consent_version?: string
          first_name?: string
          last_name?: string
          name_suffix?: string
          other_names?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          birth_date?: string | null
          consent_at?: string | null
          consent_version?: string
          first_name?: string
          last_name?: string
          name_suffix?: string
          other_names?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "profile_private_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profile_skills: {
        Row: {
          certified: boolean
          created_at: string
          had_training: boolean
          has_experience: boolean
          level: number
          notes: string
          profession_id: string | null
          service_ids: string[]
          skill: string
          updated_at: string
          user_id: string
          years_experience: number | null
        }
        ComputedFields: never
        Insert: {
          certified?: boolean
          created_at?: string
          had_training?: boolean
          has_experience?: boolean
          level?: number
          notes?: string
          profession_id?: string | null
          service_ids?: string[]
          skill: string
          updated_at?: string
          user_id: string
          years_experience?: number | null
        }
        Update: {
          certified?: boolean
          created_at?: string
          had_training?: boolean
          has_experience?: boolean
          level?: number
          notes?: string
          profession_id?: string | null
          service_ids?: string[]
          skill?: string
          updated_at?: string
          user_id?: string
          years_experience?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "profile_skills_profession_id_fkey"
            columns: ["profession_id"]
            isOneToOne: false
            referencedRelation: "professions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "profile_skills_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          available: boolean
          avatar_path: string | null
          bio: string
          certificate_note: string
          city: string
          created_at: string
          experience_years: number | null
          full_name: string
          headline: string
          hide_from_visitors: boolean
          id: string
          service_area: string
          signup_campaign: string | null
          signup_content: string | null
          signup_medium: string | null
          signup_role: string | null
          signup_source: string | null
          slug: string | null
          terms_accepted_at: string | null
          terms_version: string | null
        }
        ComputedFields: never
        Insert: {
          available?: boolean
          avatar_path?: string | null
          bio?: string
          certificate_note?: string
          city?: string
          created_at?: string
          experience_years?: number | null
          full_name?: string
          headline?: string
          hide_from_visitors?: boolean
          id: string
          service_area?: string
          signup_campaign?: string | null
          signup_content?: string | null
          signup_medium?: string | null
          signup_role?: string | null
          signup_source?: string | null
          slug?: string | null
          terms_accepted_at?: string | null
          terms_version?: string | null
        }
        Update: {
          available?: boolean
          avatar_path?: string | null
          bio?: string
          certificate_note?: string
          city?: string
          created_at?: string
          experience_years?: number | null
          full_name?: string
          headline?: string
          hide_from_visitors?: boolean
          id?: string
          service_area?: string
          signup_campaign?: string | null
          signup_content?: string | null
          signup_medium?: string | null
          signup_role?: string | null
          signup_source?: string | null
          slug?: string | null
          terms_accepted_at?: string | null
          terms_version?: string | null
        }
        Relationships: []
      }
      push_outbox: {
        Row: {
          attempts: number
          body: string
          created_at: string
          id: string
          last_error: string | null
          sent_at: string | null
          tag: string | null
          title: string
          url: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          body?: string
          created_at?: string
          id?: string
          last_error?: string | null
          sent_at?: string | null
          tag?: string | null
          title: string
          url?: string
          user_id: string
        }
        Update: {
          attempts?: number
          body?: string
          created_at?: string
          id?: string
          last_error?: string | null
          sent_at?: string | null
          tag?: string | null
          title?: string
          url?: string
          user_id?: string
        }
        Relationships: []
      }
      push_subscriptions: {
        Row: {
          auth: string
          created_at: string
          endpoint: string
          last_ok_at: string | null
          p256dh: string
          user_agent: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          auth: string
          created_at?: string
          endpoint: string
          last_ok_at?: string | null
          p256dh: string
          user_agent?: string | null
          user_id: string
        }
        Update: {
          auth?: string
          created_at?: string
          endpoint?: string
          last_ok_at?: string | null
          p256dh?: string
          user_agent?: string | null
          user_id?: string
        }
        Relationships: []
      }
      quick_post_guests: {
        Row: {
          claim_expires_at: string | null
          claim_old_hashes: string[]
          claim_token_hash: string | null
          created_at: string
          guest_email: string | null
          guest_phone: string | null
          guest_utm: Json | null
          post_id: string
        }
        ComputedFields: never
        Insert: {
          claim_expires_at?: string | null
          claim_old_hashes?: string[]
          claim_token_hash?: string | null
          created_at?: string
          guest_email?: string | null
          guest_phone?: string | null
          guest_utm?: Json | null
          post_id: string
        }
        Update: {
          claim_expires_at?: string | null
          claim_old_hashes?: string[]
          claim_token_hash?: string | null
          created_at?: string
          guest_email?: string | null
          guest_phone?: string | null
          guest_utm?: Json | null
          post_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "quick_post_guests_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: true
            referencedRelation: "post_stats"
            referencedColumns: ["post_id"]
          },
          {
            foreignKeyName: "quick_post_guests_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: true
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
        ]
      }
      quick_post_interests: {
        Row: {
          created_at: string
          id: string
          post_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          post_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          post_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "quick_post_interests_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "post_stats"
            referencedColumns: ["post_id"]
          },
          {
            foreignKeyName: "quick_post_interests_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quick_post_interests_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      referral_rewards: {
        Row: {
          asaas_attempts: number
          asaas_done_at: string | null
          asaas_error: string | null
          asaas_subscription_id: string | null
          granted_at: string
          id: string
          kind: string
          until: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          asaas_attempts?: number
          asaas_done_at?: string | null
          asaas_error?: string | null
          asaas_subscription_id?: string | null
          granted_at?: string
          id?: string
          kind: string
          until?: string | null
          user_id: string
        }
        Update: {
          asaas_attempts?: number
          asaas_done_at?: string | null
          asaas_error?: string | null
          asaas_subscription_id?: string | null
          granted_at?: string
          id?: string
          kind?: string
          until?: string | null
          user_id?: string
        }
        Relationships: []
      }
      referrals: {
        Row: {
          counted_at: string | null
          created_at: string
          referred_id: string
          referrer_id: string
          reward_id: string | null
        }
        ComputedFields: never
        Insert: {
          counted_at?: string | null
          created_at?: string
          referred_id: string
          referrer_id: string
          reward_id?: string | null
        }
        Update: {
          counted_at?: string | null
          created_at?: string
          referred_id?: string
          referrer_id?: string
          reward_id?: string | null
        }
        Relationships: []
      }
      reports: {
        Row: {
          bad_faith: boolean
          created_at: string
          details: string
          id: string
          reason: string
          reported_id: string | null
          reporter_id: string | null
          resolution_note: string
          reviewed_at: string | null
          reviewed_by: string | null
          status: string
          target_id: string
          target_label: string
          target_type: string
        }
        ComputedFields: never
        Insert: {
          bad_faith?: boolean
          created_at?: string
          details?: string
          id?: string
          reason: string
          reported_id?: string | null
          reporter_id?: string | null
          resolution_note?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          target_id: string
          target_label?: string
          target_type: string
        }
        Update: {
          bad_faith?: boolean
          created_at?: string
          details?: string
          id?: string
          reason?: string
          reported_id?: string | null
          reporter_id?: string | null
          resolution_note?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          target_id?: string
          target_label?: string
          target_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "reports_reported_id_fkey"
            columns: ["reported_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reports_reporter_id_fkey"
            columns: ["reporter_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reports_reviewed_by_fkey"
            columns: ["reviewed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      reviews: {
        Row: {
          comment: string
          created_at: string
          id: string
          rating: number
          reviewee_id: string
          reviewer_id: string
        }
        ComputedFields: never
        Insert: {
          comment?: string
          created_at?: string
          id?: string
          rating: number
          reviewee_id: string
          reviewer_id: string
        }
        Update: {
          comment?: string
          created_at?: string
          id?: string
          rating?: number
          reviewee_id?: string
          reviewer_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "reviews_reviewee_id_fkey"
            columns: ["reviewee_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reviews_reviewer_id_fkey"
            columns: ["reviewer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      sectors: {
        Row: {
          active: boolean
          id: string
          name: string
          slug: string
          sort: number
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          id?: string
          name: string
          slug: string
          sort?: number
        }
        Update: {
          active?: boolean
          id?: string
          name?: string
          slug?: string
          sort?: number
        }
        Relationships: []
      }
      services: {
        Row: {
          active: boolean
          aliases: string[]
          id: string
          name: string
          profession_id: string
          slug: string
          sort: number
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          aliases?: string[]
          id?: string
          name: string
          profession_id: string
          slug: string
          sort?: number
        }
        Update: {
          active?: boolean
          aliases?: string[]
          id?: string
          name?: string
          profession_id?: string
          slug?: string
          sort?: number
        }
        Relationships: [
          {
            foreignKeyName: "services_profession_id_fkey"
            columns: ["profession_id"]
            isOneToOne: false
            referencedRelation: "professions"
            referencedColumns: ["id"]
          },
        ]
      }
      subscriptions: {
        Row: {
          active_until: string | null
          asaas_subscription_id: string | null
          cancel_requested_at: string | null
          created_at: string
          first_paid_at: string | null
          plan: string
          plan_term: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          active_until?: string | null
          asaas_subscription_id?: string | null
          cancel_requested_at?: string | null
          created_at?: string
          first_paid_at?: string | null
          plan?: string
          plan_term?: string
          user_id: string
        }
        Update: {
          active_until?: string | null
          asaas_subscription_id?: string | null
          cancel_requested_at?: string | null
          created_at?: string
          first_paid_at?: string | null
          plan?: string
          plan_term?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "subscriptions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      suggestions: {
        Row: {
          body: string
          created_at: string
          id: string
          moderation_replied_at: string | null
          moderation_reply: string | null
          rewarded_at: string | null
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string
          id?: string
          moderation_replied_at?: string | null
          moderation_reply?: string | null
          rewarded_at?: string | null
          status?: string
          user_id: string
        }
        Update: {
          body?: string
          created_at?: string
          id?: string
          moderation_replied_at?: string | null
          moderation_reply?: string | null
          rewarded_at?: string | null
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "suggestions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      user_checks: {
        Row: {
          address_at: string | null
          document_at: string | null
          phone_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          address_at?: string | null
          document_at?: string | null
          phone_at?: string | null
          user_id: string
        }
        Update: {
          address_at?: string | null
          document_at?: string | null
          phone_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_checks_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      user_presence: {
        Row: {
          last_seen_at: string
          show_last_seen: boolean
          user_id: string
        }
        ComputedFields: never
        Insert: {
          last_seen_at?: string
          show_last_seen?: boolean
          user_id: string
        }
        Update: {
          last_seen_at?: string
          show_last_seen?: boolean
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_presence_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      work_areas: {
        Row: {
          city: string
          created_at: string
          expanded_km: number
          lat: number
          lng: number
          postal_code: string
          state: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          city?: string
          created_at?: string
          expanded_km?: number
          lat: number
          lng: number
          postal_code: string
          state?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          city?: string
          created_at?: string
          expanded_km?: number
          lat?: number
          lng?: number
          postal_code?: string
          state?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "work_areas_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      post_stats: {
        Row: {
          post_id: string | null
          taken: number | null
          vacancies: number | null
        }
        ComputedFields: never
        Relationships: []
      }
      premium_users: {
        Row: {
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          user_id?: string | null
        }
        Update: {
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "subscriptions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profile_rating_stats: {
        Row: {
          avg_rating: number | null
          review_count: number | null
          user_id: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "reviews_reviewee_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Functions: {
      _engagement_note: {
        Args: { _conversation: string; _text: string }
        Returns: undefined
      }
      _promote_waitlist: { Args: { _post: string }; Returns: undefined }
      accept_terms: { Args: { _version: string }; Returns: undefined }
      add_article_comment: {
        Args: { _body: string; _id: string }
        Returns: string
      }
      admin_articles: { Args: Record<PropertyKey, never>; Returns: Json }
      admin_emails: {
        Args: { _limit?: number; _only_failed?: boolean }
        Returns: Json
      }
      admin_grant_premium: {
        Args: { _days?: number; _id: string }
        Returns: string
      }
      admin_guard: { Args: Record<PropertyKey, never>; Returns: undefined }
      admin_overview: { Args: { _since: string }; Returns: Json }
      admin_payments: {
        Args: { _limit?: number; _status?: string }
        Returns: Json
      }
      admin_referrals: { Args: Record<PropertyKey, never>; Returns: Json }
      admin_retry_email: { Args: { _id: string }; Returns: undefined }
      admin_suspend: {
        Args: { _days: number; _id: string; _reason: string }
        Returns: string
      }
      admin_unsuspend: { Args: { _id: string }; Returns: undefined }
      admin_user: { Args: { _id: string }; Returns: Json }
      admin_users: {
        Args: { _limit?: number; _q?: string }
        Returns: {
          avatar_path: string
          created_at: string
          doc: boolean
          email: string
          email_ok: boolean
          full_name: string
          id: string
          phone: boolean
          plan_term: string
          premium: boolean
          suspended: boolean
          username: string
        }[]
      }
      article_author: { Args: { _id: string }; Returns: Json }
      article_comments_list: {
        Args: { _before?: string; _limit?: number; _slug: string }
        Returns: Json
      }
      article_slug: { Args: { _id: string; _title: string }; Returns: string }
      article_stats: { Args: { _slug: string }; Returns: Json }
      article_text: { Args: { _html: string }; Returns: string }
      asaas_apply_payment: {
        Args: {
          _customer: string
          _payment_id: string
          _ref: string
          _status: string
          _subscription: string
          _url: string
          _value: number
        }
        Returns: string
      }
      asaas_mark_canceled: {
        Args: { _subscription: string }
        Returns: undefined
      }
      badge_info: {
        Args: { _user_ids: string[] }
        Returns: {
          doc: boolean
          email: boolean
          phone: boolean
          premium: boolean
          user_id: string
        }[]
      }
      base_radius_km: { Args: Record<PropertyKey, never>; Returns: number }
      blog_article: { Args: { _slug: string }; Returns: Json }
      blog_list: {
        Args: {
          _author?: string
          _before?: string
          _limit?: number
          _topic?: string
        }
        Returns: Json
      }
      call_internal_function: {
        Args: { _name: string; _timeout?: number }
        Returns: number
      }
      can_review: {
        Args: { _reviewee: string; _reviewer: string }
        Returns: boolean
      }
      can_write_blog: { Args: { _uid: string }; Returns: boolean }
      cancel_engagement: { Args: { _id: string }; Returns: undefined }
      channel_overview: {
        Args: { _ids: string[] }
        Returns: {
          channel_id: string
          followers: number
          following: boolean
          open_jobs: number
        }[]
      }
      choose_provider: {
        Args: { _conversation: string; _post?: string }
        Returns: string
      }
      claim_checkout: {
        Args: { _kind: string; _ref?: string; _seconds?: number; _user: string }
        Returns: boolean
      }
      claim_emails: {
        Args: { _limit?: number }
        Returns: {
          attempts: number
          created_at: string
          dedupe_key: string | null
          essential: boolean
          id: string
          kind: string
          last_error: string | null
          payload: NonNullable<Json>
          resend_id: string | null
          sent_at: string | null
          to_email: string
          user_id: string | null
        }[]
        SetofOptions: {
          from: "*"
          to: "email_outbox"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      claim_instagram_free_month: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      claim_postpones: {
        Args: { _limit?: number }
        Returns: {
          asaas_attempts: number
          asaas_done_at: string | null
          asaas_error: string | null
          asaas_subscription_id: string | null
          granted_at: string
          id: string
          kind: string
          until: string | null
          user_id: string
        }[]
        SetofOptions: {
          from: "*"
          to: "referral_rewards"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      claim_pushes: {
        Args: { _limit?: number }
        Returns: {
          attempts: number
          body: string
          created_at: string
          id: string
          last_error: string | null
          sent_at: string | null
          tag: string | null
          title: string
          url: string
          user_id: string
        }[]
        SetofOptions: {
          from: "*"
          to: "push_outbox"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      claim_quick_post: {
        Args: { _token: string }
        Returns: {
          other_user_id: string
          other_user_slug: string
          post_slug: string
        }[]
      }
      claim_referral: { Args: { _username: string }; Returns: string }
      clean_utm: { Args: { v: string }; Returns: string }
      close_negotiation: {
        Args: { _conversation: string; _post: string; _release?: boolean }
        Returns: undefined
      }
      closed_offers: {
        Args: { _user: string }
        Returns: {
          concluded: boolean
          ended_at: string
          profession: string
          title: string
          total: number
        }[]
      }
      community_overview: {
        Args: Record<PropertyKey, never>
        Returns: {
          members: number
          open_jobs: number
          profession_id: string
        }[]
      }
      complete_engagement: { Args: { _id: string }; Returns: undefined }
      contains_blocked_term: { Args: { _t: string }; Returns: boolean }
      contains_link: { Args: { _t: string }; Returns: boolean }
      conversation_other_read: {
        Args: { _conversation: string }
        Returns: string
      }
      create_article: { Args: Record<PropertyKey, never>; Returns: string }
      create_quick_post: {
        Args: {
          _city: string
          _description: string
          _email: string
          _hp?: string
          _kind?: string
          _phone: string
          _price: string
          _profession_id: string
          _service_id: string
          _title: string
          _utm: Json
        }
        Returns: {
          id: string
          slug: string
          token: string
        }[]
      }
      current_terms_version: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      delete_article_comment: { Args: { _id: string }; Returns: undefined }
      delete_my_account: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      effective_radius_km: { Args: { _user_id: string }; Returns: number }
      evaluate_all_referrals: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      evaluate_referrals: { Args: { _referrer: string }; Returns: undefined }
      export_my_data: { Args: Record<PropertyKey, never>; Returns: Json }
      express_quick_post_interest: { Args: { _post: string }; Returns: string }
      fold_text: { Args: { _t: string }; Returns: string }
      grant_instagram_free_month: {
        Args: { _now: string; _user: string }
        Returns: string
      }
      grant_premium_days: {
        Args: { _days: number; _id: string }
        Returns: string
      }
      grant_referral_reward: {
        Args: { _batch: string[]; _u: string }
        Returns: undefined
      }
      has_reports: { Args: { _u: string }; Returns: boolean }
      haversine_km: {
        Args: { lat1: number; lat2: number; lng1: number; lng2: number }
        Returns: number
      }
      hold_hours: { Args: Record<PropertyKey, never>; Returns: number }
      in_active_conversation: {
        Args: { _a: string; _b: string }
        Returns: boolean
      }
      is_moderator: { Args: Record<PropertyKey, never>; Returns: boolean }
      is_on_hold: { Args: { _u: string }; Returns: boolean }
      is_premium: { Args: { _user_id: string }; Returns: boolean }
      is_valid_username: { Args: { _n: string }; Returns: boolean }
      join_waitlist: { Args: { _post: string }; Returns: string }
      lookup_quick_post_claim: {
        Args: { _token: string }
        Returns: {
          guest_email: string
          has_account: boolean
          interested_names: string[]
          kind: string
          post_id: string
          post_slug: string
          title: string
          utm: Json
        }[]
      }
      mark_conversation_read: {
        Args: { _conversation: string }
        Returns: undefined
      }
      mark_instagram_free_month_popup: {
        Args: { _which: string }
        Returns: undefined
      }
      mark_verification_files_deleted: {
        Args: { _id: string }
        Returns: undefined
      }
      max_open_negotiations: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      moderator_case: { Args: { _report: string }; Returns: Json }
      my_chats_this_month: { Args: Record<PropertyKey, never>; Returns: number }
      my_hold: {
        Args: Record<PropertyKey, never>
        Returns: {
          reason: string
          suspended: boolean
          until: string
        }[]
      }
      my_hold_until: { Args: Record<PropertyKey, never>; Returns: string }
      my_instagram_free_month: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      my_jobs_this_month: { Args: Record<PropertyKey, never>; Returns: number }
      my_post_distances: {
        Args: { _post_ids: string[] }
        Returns: {
          far: boolean
          km: number
          notify_km: number
          post_id: string
        }[]
      }
      my_quick_post_interest: { Args: { _post: string }; Returns: boolean }
      my_work_radius_km: { Args: Record<PropertyKey, never>; Returns: number }
      normalize_text: { Args: { _t: string }; Returns: string }
      open_conversation: {
        Args: { _other: string; _post?: string }
        Returns: string
      }
      open_negotiations: { Args: { _post: string }; Returns: number }
      orphan_identity_files: { Args: { _limit?: number }; Returns: string[] }
      parse_price: { Args: { _t: string }; Returns: number }
      pending_verifications_count: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      person_name: { Args: { _u: string }; Returns: string }
      post_interest_counts: {
        Args: { _post_ids: string[] }
        Returns: {
          interested: number
          post_id: string
        }[]
      }
      post_photo_count: { Args: { _post_id: string }; Returns: number }
      premium_ids: {
        Args: { _ids: string[] }
        Returns: {
          user_id: string
        }[]
      }
      public_city: { Args: { _raw: string }; Returns: string }
      public_post_authors: {
        Args: { _ids: string[] }
        Returns: {
          avatar_path: string
          avg_rating: number
          full_name: string
          review_count: number
          slug: string
          user_id: string
        }[]
      }
      purge_expired_records: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      queue_email: {
        Args: {
          _dedupe?: string
          _essential: boolean
          _kind: string
          _payload: Json
          _user: string
        }
        Returns: undefined
      }
      queue_guest_email: {
        Args: {
          _dedupe?: string
          _email: string
          _essential: boolean
          _kind: string
          _payload: Json
        }
        Returns: undefined
      }
      queue_instagram_free_month_ending: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      queue_job_digests: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      queue_new_message_emails: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      queue_premium_ending: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      queue_push: {
        Args: {
          _body: string
          _tag: string
          _title: string
          _url: string
          _user: string
        }
        Returns: undefined
      }
      queue_unread_digests: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      record_article_view: {
        Args: { _slug: string; _visitor?: string }
        Returns: undefined
      }
      referral_inviter: {
        Args: { _username: string }
        Returns: {
          avatar_path: string
          first_name: string
          full_name: string
          username: string
        }[]
      }
      referral_ready: { Args: { _u: string }; Returns: boolean }
      referral_status: { Args: Record<PropertyKey, never>; Returns: Json }
      release_checkout: {
        Args: { _kind: string; _ref?: string; _user: string }
        Returns: undefined
      }
      remove_article: {
        Args: { _id: string; _note: string }
        Returns: undefined
      }
      reopen_negotiation: {
        Args: { _conversation: string; _post: string }
        Returns: undefined
      }
      reply_stats: {
        Args: { _user: string }
        Returns: {
          median_seconds: number
          replies: number
        }[]
      }
      report_content: {
        Args: {
          _details?: string
          _reason: string
          _target: string
          _type: string
        }
        Returns: string
      }
      reporter_bad_faith: { Args: { _report: string }; Returns: number }
      request_subscription_cancel: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      reserved_usernames: {
        Args: Record<PropertyKey, never>
        Returns: string[]
      }
      resolve_report: {
        Args: { _action: string; _id: string; _note?: string }
        Returns: undefined
      }
      respond_engagement: {
        Args: { _accept: boolean; _id: string }
        Returns: undefined
      }
      review_article: {
        Args: { _decision: string; _draft?: Json; _id: string; _note?: string }
        Returns: string
      }
      review_verification: {
        Args: { _approve: boolean; _id: string; _reason?: string }
        Returns: string[]
      }
      reward_suggestion: { Args: { _suggestion: string }; Returns: string }
      search_post_ids: {
        Args: {
          _city?: string
          _kind: string
          _limit?: number
          _max_price?: number
          _min_price?: number
          _min_rating?: number
          _only_premium?: boolean
          _q?: string
        }
        Returns: {
          id: string
          premium: boolean
        }[]
      }
      send_test_push: { Args: Record<PropertyKey, never>; Returns: boolean }
      set_show_last_seen: { Args: { _show: boolean }; Returns: undefined }
      slugify: { Args: { _max?: number; _t: string }; Returns: string }
      submit_article: { Args: { _id: string }; Returns: undefined }
      toggle_article_like: { Args: { _id: string }; Returns: Json }
      touch_presence: { Args: Record<PropertyKey, never>; Returns: undefined }
      unread_counts: {
        Args: Record<PropertyKey, never>
        Returns: {
          conversation_id: string
          unread: number
        }[]
      }
      username_available: { Args: { _name: string }; Returns: boolean }
      vapid_public_key: { Args: Record<PropertyKey, never>; Returns: string }
      withdraw_article: { Args: { _id: string }; Returns: undefined }
    }
    Enums: {
      [_ in never]: never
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
    Enums: {},
  },
} as const
