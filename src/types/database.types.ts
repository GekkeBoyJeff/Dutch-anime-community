export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  public: {
    Tables: {
      audit_log: {
        Row: {
          action: string
          actor_member_id: number | null
          created_at: string
          details: Json
          id: number
          module: Database["public"]["Enums"]["dashboard_module"]
          subject_member_id: number | null
        }
        Insert: {
          action: string
          actor_member_id?: number | null
          created_at?: string
          details?: Json
          id?: never
          module?: Database["public"]["Enums"]["dashboard_module"]
          subject_member_id?: number | null
        }
        Update: {
          action?: string
          actor_member_id?: number | null
          created_at?: string
          details?: Json
          id?: never
          module?: Database["public"]["Enums"]["dashboard_module"]
          subject_member_id?: number | null
        }
        Relationships: []
      }
      bans: {
        Row: {
          also_in_discord: boolean
          banned_by: number | null
          created_at: string
          id: number
          lifted_at: string | null
          member_id: number
          reason: string
        }
        Insert: {
          also_in_discord?: boolean
          banned_by?: number | null
          created_at?: string
          id?: never
          lifted_at?: string | null
          member_id: number
          reason: string
        }
        Update: {
          also_in_discord?: boolean
          banned_by?: number | null
          created_at?: string
          id?: never
          lifted_at?: string | null
          member_id?: number
          reason?: string
        }
        Relationships: [
          {
            foreignKeyName: "bans_banned_by_fkey"
            columns: ["banned_by"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bans_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
        ]
      }
      blocks: {
        Row: {
          day_id: number
          ends_at: string
          id: number
          starts_at: string
        }
        Insert: {
          day_id: number
          ends_at: string
          id?: never
          starts_at: string
        }
        Update: {
          day_id?: number
          ends_at?: string
          id?: never
          starts_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "blocks_day_id_fkey"
            columns: ["day_id"]
            isOneToOne: false
            referencedRelation: "con_edition_days"
            referencedColumns: ["id"]
          },
        ]
      }
      con_edition_days: {
        Row: {
          closes_at: string
          day: string
          event_id: number
          id: number
          night_arranged_at: string | null
          opens_at: string
        }
        Insert: {
          closes_at: string
          day: string
          event_id: number
          id?: never
          night_arranged_at?: string | null
          opens_at: string
        }
        Update: {
          closes_at?: string
          day?: string
          event_id?: number
          id?: never
          night_arranged_at?: string | null
          opens_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "con_edition_days_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
        ]
      }
      con_editions: {
        Row: {
          block_minutes: number
          convention_id: number | null
          event_id: number
          max_per_block: number
          min_per_block: number
          needs_con_ticket: boolean
          roster_sent_at: string | null
          setup_at: string | null
          signup_closes_at: string | null
          staff_entrance: string | null
          stand: string | null
          team_fills_roster: boolean
          ticket_url: string | null
        }
        Insert: {
          block_minutes?: number
          convention_id?: number | null
          event_id: number
          max_per_block?: number
          min_per_block?: number
          needs_con_ticket?: boolean
          roster_sent_at?: string | null
          setup_at?: string | null
          signup_closes_at?: string | null
          staff_entrance?: string | null
          stand?: string | null
          team_fills_roster?: boolean
          ticket_url?: string | null
        }
        Update: {
          block_minutes?: number
          convention_id?: number | null
          event_id?: number
          max_per_block?: number
          min_per_block?: number
          needs_con_ticket?: boolean
          roster_sent_at?: string | null
          setup_at?: string | null
          signup_closes_at?: string | null
          staff_entrance?: string | null
          stand?: string | null
          team_fills_roster?: boolean
          ticket_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "con_editions_convention_id_fkey"
            columns: ["convention_id"]
            isOneToOne: false
            referencedRelation: "conventions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "con_editions_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: true
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
        ]
      }
      convention_agreements: {
        Row: {
          convention_id: number
          created_at: string
          id: number
          text: string
          written_by: number | null
        }
        Insert: {
          convention_id: number
          created_at?: string
          id?: never
          text: string
          written_by?: number | null
        }
        Update: {
          convention_id?: number
          created_at?: string
          id?: never
          text?: string
          written_by?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "convention_agreements_convention_id_fkey"
            columns: ["convention_id"]
            isOneToOne: false
            referencedRelation: "conventions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "convention_agreements_written_by_fkey"
            columns: ["written_by"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
        ]
      }
      convention_contacts: {
        Row: {
          added_by: number | null
          convention_id: number
          created_at: string
          email: string | null
          id: number
          member_id: number | null
          name: string | null
          note: string | null
          organisation: string | null
          phone: string | null
          role: string
        }
        Insert: {
          added_by?: number | null
          convention_id: number
          created_at?: string
          email?: string | null
          id?: never
          member_id?: number | null
          name?: string | null
          note?: string | null
          organisation?: string | null
          phone?: string | null
          role: string
        }
        Update: {
          added_by?: number | null
          convention_id?: number
          created_at?: string
          email?: string | null
          id?: never
          member_id?: number | null
          name?: string | null
          note?: string | null
          organisation?: string | null
          phone?: string | null
          role?: string
        }
        Relationships: [
          {
            foreignKeyName: "convention_contacts_added_by_fkey"
            columns: ["added_by"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "convention_contacts_convention_id_fkey"
            columns: ["convention_id"]
            isOneToOne: false
            referencedRelation: "conventions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "convention_contacts_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
        ]
      }
      convention_documents: {
        Row: {
          created_at: string
          event_id: number
          id: number
          is_for_staff: boolean
          name: string
          size_bytes: number
          storage_path: string
          uploaded_by: number | null
        }
        Insert: {
          created_at?: string
          event_id: number
          id?: never
          is_for_staff?: boolean
          name: string
          size_bytes: number
          storage_path: string
          uploaded_by?: number | null
        }
        Update: {
          created_at?: string
          event_id?: number
          id?: never
          is_for_staff?: boolean
          name?: string
          size_bytes?: number
          storage_path?: string
          uploaded_by?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "convention_documents_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "con_editions"
            referencedColumns: ["event_id"]
          },
          {
            foreignKeyName: "convention_documents_uploaded_by_fkey"
            columns: ["uploaded_by"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
        ]
      }
      convention_mail_addresses: {
        Row: {
          address: string
          convention_id: number
        }
        Insert: {
          address: string
          convention_id: number
        }
        Update: {
          address?: string
          convention_id?: number
        }
        Relationships: [
          {
            foreignKeyName: "convention_mail_addresses_convention_id_fkey"
            columns: ["convention_id"]
            isOneToOne: false
            referencedRelation: "conventions"
            referencedColumns: ["id"]
          },
        ]
      }
      convention_practical_parts: {
        Row: {
          convention_id: number
          facts: Json
          icon: Database["public"]["Enums"]["practical_part_icon"]
          id: number
          position: number
          title: string
          updated_at: string
          updated_by: number | null
        }
        Insert: {
          convention_id: number
          facts?: Json
          icon?: Database["public"]["Enums"]["practical_part_icon"]
          id?: never
          position?: number
          title: string
          updated_at?: string
          updated_by?: number | null
        }
        Update: {
          convention_id?: number
          facts?: Json
          icon?: Database["public"]["Enums"]["practical_part_icon"]
          id?: never
          position?: number
          title?: string
          updated_at?: string
          updated_by?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "convention_practical_parts_convention_id_fkey"
            columns: ["convention_id"]
            isOneToOne: false
            referencedRelation: "conventions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "convention_practical_parts_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
        ]
      }
      conventions: {
        Row: {
          address: string | null
          colour: Database["public"]["Enums"]["convention_colour"]
          contact_member_id: number | null
          created_at: string
          editions_per_year: number
          has_events: boolean
          has_stand: boolean
          id: number
          logo_path: string | null
          name: string
          place: string
          short_name: string
          website: string | null
        }
        Insert: {
          address?: string | null
          colour?: Database["public"]["Enums"]["convention_colour"]
          contact_member_id?: number | null
          created_at?: string
          editions_per_year?: number
          has_events?: boolean
          has_stand?: boolean
          id?: never
          logo_path?: string | null
          name: string
          place: string
          short_name: string
          website?: string | null
        }
        Update: {
          address?: string | null
          colour?: Database["public"]["Enums"]["convention_colour"]
          contact_member_id?: number | null
          created_at?: string
          editions_per_year?: number
          has_events?: boolean
          has_stand?: boolean
          id?: never
          logo_path?: string | null
          name?: string
          place?: string
          short_name?: string
          website?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "conventions_contact_member_id_fkey"
            columns: ["contact_member_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
        ]
      }
      costs: {
        Row: {
          amount_cents: number
          category: Database["public"]["Enums"]["cost_category"] | null
          created_at: string
          created_by: number | null
          description: string
          event_id: number | null
          expense_claim_id: number | null
          id: number
          paid_with: Database["public"]["Enums"]["cost_paid_with"] | null
          receipt_path: string | null
          spent_on: string
        }
        Insert: {
          amount_cents: number
          category?: Database["public"]["Enums"]["cost_category"] | null
          created_at?: string
          created_by?: number | null
          description: string
          event_id?: number | null
          expense_claim_id?: number | null
          id?: never
          paid_with?: Database["public"]["Enums"]["cost_paid_with"] | null
          receipt_path?: string | null
          spent_on: string
        }
        Update: {
          amount_cents?: number
          category?: Database["public"]["Enums"]["cost_category"] | null
          created_at?: string
          created_by?: number | null
          description?: string
          event_id?: number | null
          expense_claim_id?: number | null
          id?: never
          paid_with?: Database["public"]["Enums"]["cost_paid_with"] | null
          receipt_path?: string | null
          spent_on?: string
        }
        Relationships: [
          {
            foreignKeyName: "costs_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "costs_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "costs_expense_claim_id_fkey"
            columns: ["expense_claim_id"]
            isOneToOne: true
            referencedRelation: "expense_claims"
            referencedColumns: ["id"]
          },
        ]
      }
      discord_actions: {
        Row: {
          ban_id: number | null
          created_at: string
          discord_id: string
          done_at: string | null
          failed_reason: string | null
          id: number
          kind: Database["public"]["Enums"]["discord_action_kind"]
          reason: string
          warn_id: number | null
        }
        Insert: {
          ban_id?: number | null
          created_at?: string
          discord_id: string
          done_at?: string | null
          failed_reason?: string | null
          id?: never
          kind: Database["public"]["Enums"]["discord_action_kind"]
          reason: string
          warn_id?: number | null
        }
        Update: {
          ban_id?: number | null
          created_at?: string
          discord_id?: string
          done_at?: string | null
          failed_reason?: string | null
          id?: never
          kind?: Database["public"]["Enums"]["discord_action_kind"]
          reason?: string
          warn_id?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "discord_actions_ban_id_fkey"
            columns: ["ban_id"]
            isOneToOne: false
            referencedRelation: "bans"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "discord_actions_warn_id_fkey"
            columns: ["warn_id"]
            isOneToOne: false
            referencedRelation: "warns"
            referencedColumns: ["id"]
          },
        ]
      }
      discord_rank_roles: {
        Row: {
          discord_role_id: string
          discord_role_name: string | null
          rank: Database["public"]["Enums"]["member_rank"]
        }
        Insert: {
          discord_role_id: string
          discord_role_name?: string | null
          rank: Database["public"]["Enums"]["member_rank"]
        }
        Update: {
          discord_role_id?: string
          discord_role_name?: string | null
          rank?: Database["public"]["Enums"]["member_rank"]
        }
        Relationships: []
      }
      edition_practical_parts: {
        Row: {
          convention_part_id: number | null
          event_id: number
          facts: Json | null
          icon: Database["public"]["Enums"]["practical_part_icon"] | null
          id: number
          is_hidden: boolean
          position: number
          title: string | null
          updated_at: string
          updated_by: number | null
        }
        Insert: {
          convention_part_id?: number | null
          event_id: number
          facts?: Json | null
          icon?: Database["public"]["Enums"]["practical_part_icon"] | null
          id?: never
          is_hidden?: boolean
          position?: number
          title?: string | null
          updated_at?: string
          updated_by?: number | null
        }
        Update: {
          convention_part_id?: number | null
          event_id?: number
          facts?: Json | null
          icon?: Database["public"]["Enums"]["practical_part_icon"] | null
          id?: never
          is_hidden?: boolean
          position?: number
          title?: string | null
          updated_at?: string
          updated_by?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "edition_practical_parts_convention_part_id_fkey"
            columns: ["convention_part_id"]
            isOneToOne: false
            referencedRelation: "convention_practical_parts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "edition_practical_parts_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "edition_practical_parts_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
        ]
      }
      event_addresses: {
        Row: {
          address: string
          event_id: number
        }
        Insert: {
          address: string
          event_id: number
        }
        Update: {
          address?: string
          event_id?: number
        }
        Relationships: [
          {
            foreignKeyName: "event_addresses_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: true
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
        ]
      }
      events: {
        Row: {
          age_note: string | null
          bring_along: string | null
          contribution: string | null
          contribution_cents: number | null
          created_at: string
          created_by: number | null
          description: string | null
          ends_at: string | null
          has_waitlist: boolean
          id: number
          is_weekly: boolean
          kind: Database["public"]["Enums"]["event_kind"]
          name: string
          photo_path: string | null
          place: string | null
          short_description: string | null
          signup_limit: number | null
          slug: string
          starts_at: string | null
          status: Database["public"]["Enums"]["event_status"]
        }
        Insert: {
          age_note?: string | null
          bring_along?: string | null
          contribution?: string | null
          contribution_cents?: number | null
          created_at?: string
          created_by?: number | null
          description?: string | null
          ends_at?: string | null
          has_waitlist?: boolean
          id?: never
          is_weekly?: boolean
          kind: Database["public"]["Enums"]["event_kind"]
          name: string
          photo_path?: string | null
          place?: string | null
          short_description?: string | null
          signup_limit?: number | null
          slug: string
          starts_at?: string | null
          status?: Database["public"]["Enums"]["event_status"]
        }
        Update: {
          age_note?: string | null
          bring_along?: string | null
          contribution?: string | null
          contribution_cents?: number | null
          created_at?: string
          created_by?: number | null
          description?: string | null
          ends_at?: string | null
          has_waitlist?: boolean
          id?: never
          is_weekly?: boolean
          kind?: Database["public"]["Enums"]["event_kind"]
          name?: string
          photo_path?: string | null
          place?: string | null
          short_description?: string | null
          signup_limit?: number | null
          slug?: string
          starts_at?: string | null
          status?: Database["public"]["Enums"]["event_status"]
        }
        Relationships: [
          {
            foreignKeyName: "events_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
        ]
      }
      expense_claims: {
        Row: {
          account_holder: string | null
          amount_cents: number
          decided_at: string | null
          decided_by: number | null
          description: string
          event_id: number | null
          iban: string | null
          id: number
          member_id: number | null
          paid_at: string | null
          paid_by: number | null
          paid_in_cash: boolean | null
          receipt_date: string
          receipt_path: string | null
          rejection_message: string | null
          rejection_reason: string | null
          status: Database["public"]["Enums"]["expense_claim_status"]
          submitted_at: string
        }
        Insert: {
          account_holder?: string | null
          amount_cents: number
          decided_at?: string | null
          decided_by?: number | null
          description: string
          event_id?: number | null
          iban?: string | null
          id?: never
          member_id?: number | null
          paid_at?: string | null
          paid_by?: number | null
          paid_in_cash?: boolean | null
          receipt_date: string
          receipt_path?: string | null
          rejection_message?: string | null
          rejection_reason?: string | null
          status?: Database["public"]["Enums"]["expense_claim_status"]
          submitted_at?: string
        }
        Update: {
          account_holder?: string | null
          amount_cents?: number
          decided_at?: string | null
          decided_by?: number | null
          description?: string
          event_id?: number | null
          iban?: string | null
          id?: never
          member_id?: number | null
          paid_at?: string | null
          paid_by?: number | null
          paid_in_cash?: boolean | null
          receipt_date?: string
          receipt_path?: string | null
          rejection_message?: string | null
          rejection_reason?: string | null
          status?: Database["public"]["Enums"]["expense_claim_status"]
          submitted_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "expense_claims_decided_by_fkey"
            columns: ["decided_by"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "expense_claims_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "expense_claims_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "expense_claims_paid_by_fkey"
            columns: ["paid_by"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
        ]
      }
      form_messages: {
        Row: {
          archived_at: string | null
          created_at: string
          discord_handle: string | null
          email: string
          fields: Json
          form_name: string | null
          id: number
          message: string
          name: string
          page: string
          read_at: string | null
          subject: string
          topic: Database["public"]["Enums"]["message_topic"]
        }
        Insert: {
          archived_at?: string | null
          created_at?: string
          discord_handle?: string | null
          email: string
          fields?: Json
          form_name?: string | null
          id?: never
          message: string
          name: string
          page: string
          read_at?: string | null
          subject: string
          topic: Database["public"]["Enums"]["message_topic"]
        }
        Update: {
          archived_at?: string | null
          created_at?: string
          discord_handle?: string | null
          email?: string
          fields?: Json
          form_name?: string | null
          id?: never
          message?: string
          name?: string
          page?: string
          read_at?: string | null
          subject?: string
          topic?: Database["public"]["Enums"]["message_topic"]
        }
        Relationships: []
      }
      incomes: {
        Row: {
          amount_cents: number
          created_at: string
          created_by: number | null
          description: string | null
          event_id: number | null
          id: number
          kind: Database["public"]["Enums"]["income_kind"]
          kofi_transaction_id: string | null
          received_on: string
          source: string
        }
        Insert: {
          amount_cents: number
          created_at?: string
          created_by?: number | null
          description?: string | null
          event_id?: number | null
          id?: never
          kind: Database["public"]["Enums"]["income_kind"]
          kofi_transaction_id?: string | null
          received_on: string
          source: string
        }
        Update: {
          amount_cents?: number
          created_at?: string
          created_by?: number | null
          description?: string | null
          event_id?: number | null
          id?: never
          kind?: Database["public"]["Enums"]["income_kind"]
          kofi_transaction_id?: string | null
          received_on?: string
          source?: string
        }
        Relationships: [
          {
            foreignKeyName: "incomes_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "incomes_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
        ]
      }
      kofi_names: {
        Row: {
          linked_at: string
          linked_by: number | null
          member_id: number
          name: string
        }
        Insert: {
          linked_at?: string
          linked_by?: number | null
          member_id: number
          name: string
        }
        Update: {
          linked_at?: string
          linked_by?: number | null
          member_id?: number
          name?: string
        }
        Relationships: [
          {
            foreignKeyName: "kofi_names_linked_by_fkey"
            columns: ["linked_by"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "kofi_names_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
        ]
      }
      late_arrivals: {
        Row: {
          arrives_at: string
          said_at: string
          shift_starts_at: string
          staff_id: number
        }
        Insert: {
          arrives_at: string
          said_at?: string
          shift_starts_at: string
          staff_id: number
        }
        Update: {
          arrives_at?: string
          said_at?: string
          shift_starts_at?: string
          staff_id?: number
        }
        Relationships: [
          {
            foreignKeyName: "late_arrivals_staff_id_fkey"
            columns: ["staff_id"]
            isOneToOne: false
            referencedRelation: "staff"
            referencedColumns: ["id"]
          },
        ]
      }
      mail_attachments: {
        Row: {
          content_id: string | null
          content_type: string
          file_name: string
          id: number
          mail_message_id: number
          part: string | null
          size_bytes: number
          storage_path: string | null
        }
        Insert: {
          content_id?: string | null
          content_type: string
          file_name: string
          id?: never
          mail_message_id: number
          part?: string | null
          size_bytes: number
          storage_path?: string | null
        }
        Update: {
          content_id?: string | null
          content_type?: string
          file_name?: string
          id?: never
          mail_message_id?: number
          part?: string | null
          size_bytes?: number
          storage_path?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "mail_attachments_mail_message_id_fkey"
            columns: ["mail_message_id"]
            isOneToOne: false
            referencedRelation: "mail_messages"
            referencedColumns: ["id"]
          },
        ]
      }
      mail_closings: {
        Row: {
          body: string
          id: number
          is_used: boolean
          member_id: number | null
        }
        Insert: {
          body: string
          id?: never
          is_used?: boolean
          member_id?: number | null
        }
        Update: {
          body?: string
          id?: never
          is_used?: boolean
          member_id?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "mail_closings_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: true
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
        ]
      }
      mail_conversations: {
        Row: {
          archived_at: string | null
          contact_address: string
          contact_name: string | null
          form_message_id: number | null
          id: number
          last_message_at: string
          mailbox_id: number
          subject: string
        }
        Insert: {
          archived_at?: string | null
          contact_address: string
          contact_name?: string | null
          form_message_id?: number | null
          id?: never
          last_message_at?: string
          mailbox_id: number
          subject?: string
        }
        Update: {
          archived_at?: string | null
          contact_address?: string
          contact_name?: string | null
          form_message_id?: number | null
          id?: never
          last_message_at?: string
          mailbox_id?: number
          subject?: string
        }
        Relationships: [
          {
            foreignKeyName: "mail_conversations_form_message_id_fkey"
            columns: ["form_message_id"]
            isOneToOne: true
            referencedRelation: "form_messages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mail_conversations_mailbox_id_fkey"
            columns: ["mailbox_id"]
            isOneToOne: false
            referencedRelation: "mailboxes"
            referencedColumns: ["id"]
          },
        ]
      }
      mail_folders: {
        Row: {
          highest_modseq: string | null
          id: number
          last_uid: number | null
          mailbox_id: number
          message_count: number | null
          path: string
          role: Database["public"]["Enums"]["mail_folder_role"]
          uid_validity: string | null
        }
        Insert: {
          highest_modseq?: string | null
          id?: never
          last_uid?: number | null
          mailbox_id: number
          message_count?: number | null
          path: string
          role: Database["public"]["Enums"]["mail_folder_role"]
          uid_validity?: string | null
        }
        Update: {
          highest_modseq?: string | null
          id?: never
          last_uid?: number | null
          mailbox_id?: number
          message_count?: number | null
          path?: string
          role?: Database["public"]["Enums"]["mail_folder_role"]
          uid_validity?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "mail_folders_mailbox_id_fkey"
            columns: ["mailbox_id"]
            isOneToOne: false
            referencedRelation: "mailboxes"
            referencedColumns: ["id"]
          },
        ]
      }
      mail_messages: {
        Row: {
          bcc_addresses: string[]
          body: string
          cc_addresses: string[]
          closing: string | null
          conversation_id: number
          created_at: string
          delivery_note: string | null
          delivery_problem:
            | Database["public"]["Enums"]["mail_delivery_problem"]
            | null
          direction: Database["public"]["Enums"]["mail_direction"]
          folder_id: number | null
          form_message_id: number | null
          from_address: string
          from_name: string | null
          has_no_sent_copy: boolean
          html: string | null
          id: number
          imap_uid: number | null
          in_reply_to: string | null
          is_seen_on_server: boolean | null
          mailbox_id: number
          message_id: string | null
          read_at: string | null
          reference_ids: string[]
          reply_to_mail_id: number | null
          send_error: string | null
          sent_at: string | null
          sent_by: number | null
          sent_or_received_at: string
          subject: string
          to_address: string
          topic: Database["public"]["Enums"]["message_topic"] | null
        }
        Insert: {
          bcc_addresses?: string[]
          body?: string
          cc_addresses?: string[]
          closing?: string | null
          conversation_id: number
          created_at?: string
          delivery_note?: string | null
          delivery_problem?:
            | Database["public"]["Enums"]["mail_delivery_problem"]
            | null
          direction: Database["public"]["Enums"]["mail_direction"]
          folder_id?: number | null
          form_message_id?: number | null
          from_address: string
          from_name?: string | null
          has_no_sent_copy?: boolean
          html?: string | null
          id?: never
          imap_uid?: number | null
          in_reply_to?: string | null
          is_seen_on_server?: boolean | null
          mailbox_id: number
          message_id?: string | null
          read_at?: string | null
          reference_ids?: string[]
          reply_to_mail_id?: number | null
          send_error?: string | null
          sent_at?: string | null
          sent_by?: number | null
          sent_or_received_at?: string
          subject?: string
          to_address: string
          topic?: Database["public"]["Enums"]["message_topic"] | null
        }
        Update: {
          bcc_addresses?: string[]
          body?: string
          cc_addresses?: string[]
          closing?: string | null
          conversation_id?: number
          created_at?: string
          delivery_note?: string | null
          delivery_problem?:
            | Database["public"]["Enums"]["mail_delivery_problem"]
            | null
          direction?: Database["public"]["Enums"]["mail_direction"]
          folder_id?: number | null
          form_message_id?: number | null
          from_address?: string
          from_name?: string | null
          has_no_sent_copy?: boolean
          html?: string | null
          id?: never
          imap_uid?: number | null
          in_reply_to?: string | null
          is_seen_on_server?: boolean | null
          mailbox_id?: number
          message_id?: string | null
          read_at?: string | null
          reference_ids?: string[]
          reply_to_mail_id?: number | null
          send_error?: string | null
          sent_at?: string | null
          sent_by?: number | null
          sent_or_received_at?: string
          subject?: string
          to_address?: string
          topic?: Database["public"]["Enums"]["message_topic"] | null
        }
        Relationships: [
          {
            foreignKeyName: "mail_messages_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "mail_conversations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mail_messages_folder_fkey"
            columns: ["mailbox_id", "folder_id"]
            isOneToOne: false
            referencedRelation: "mail_folders"
            referencedColumns: ["mailbox_id", "id"]
          },
          {
            foreignKeyName: "mail_messages_form_message_id_fkey"
            columns: ["form_message_id"]
            isOneToOne: false
            referencedRelation: "form_messages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mail_messages_mailbox_id_fkey"
            columns: ["mailbox_id"]
            isOneToOne: false
            referencedRelation: "mailboxes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mail_messages_reply_to_mail_id_fkey"
            columns: ["reply_to_mail_id"]
            isOneToOne: false
            referencedRelation: "mail_messages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mail_messages_sent_by_fkey"
            columns: ["sent_by"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
        ]
      }
      mail_server_removals: {
        Row: {
          folder_id: number
          id: number
          mailbox_id: number
          uid: number
          uid_validity: string | null
        }
        Insert: {
          folder_id: number
          id?: never
          mailbox_id: number
          uid: number
          uid_validity?: string | null
        }
        Update: {
          folder_id?: number
          id?: never
          mailbox_id?: number
          uid?: number
          uid_validity?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "mail_server_removals_mailbox_id_folder_id_fkey"
            columns: ["mailbox_id", "folder_id"]
            isOneToOne: false
            referencedRelation: "mail_folders"
            referencedColumns: ["mailbox_id", "id"]
          },
        ]
      }
      mailbox_holders: {
        Row: {
          mailbox_id: number
          member_id: number
        }
        Insert: {
          mailbox_id: number
          member_id: number
        }
        Update: {
          mailbox_id?: number
          member_id?: number
        }
        Relationships: [
          {
            foreignKeyName: "mailbox_holders_mailbox_id_fkey"
            columns: ["mailbox_id"]
            isOneToOne: false
            referencedRelation: "mailboxes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mailbox_holders_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
        ]
      }
      mailboxes: {
        Row: {
          address: string
          id: number
          last_error: string | null
          last_synced_at: string | null
          old_mail_swept_on: string | null
          paused_until: string | null
          syncing_until: string | null
        }
        Insert: {
          address: string
          id?: never
          last_error?: string | null
          last_synced_at?: string | null
          old_mail_swept_on?: string | null
          paused_until?: string | null
          syncing_until?: string | null
        }
        Update: {
          address?: string
          id?: never
          last_error?: string | null
          last_synced_at?: string | null
          old_mail_swept_on?: string | null
          paused_until?: string | null
          syncing_until?: string | null
        }
        Relationships: []
      }
      media: {
        Row: {
          alt: string | null
          created_at: string
          event_id: number | null
          file_name: string
          id: number
          path: string
          uploaded_by: number | null
        }
        Insert: {
          alt?: string | null
          created_at?: string
          event_id?: number | null
          file_name: string
          id?: never
          path: string
          uploaded_by?: number | null
        }
        Update: {
          alt?: string | null
          created_at?: string
          event_id?: number | null
          file_name?: string
          id?: never
          path?: string
          uploaded_by?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "media_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "media_uploaded_by_fkey"
            columns: ["uploaded_by"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
        ]
      }
      member_internal_roles: {
        Row: {
          granted_at: string
          granted_by: number | null
          internal_role: Database["public"]["Enums"]["internal_role"]
          member_id: number
        }
        Insert: {
          granted_at?: string
          granted_by?: number | null
          internal_role: Database["public"]["Enums"]["internal_role"]
          member_id: number
        }
        Update: {
          granted_at?: string
          granted_by?: number | null
          internal_role?: Database["public"]["Enums"]["internal_role"]
          member_id?: number
        }
        Relationships: [
          {
            foreignKeyName: "member_internal_roles_granted_by_fkey"
            columns: ["granted_by"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "member_internal_roles_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
        ]
      }
      member_links: {
        Row: {
          added_by: number | null
          created_at: string
          discord_message_url: string | null
          id: number
          kind: Database["public"]["Enums"]["link_kind"]
          member_id: number
          note: string
          other_member_id: number
        }
        Insert: {
          added_by?: number | null
          created_at?: string
          discord_message_url?: string | null
          id?: never
          kind: Database["public"]["Enums"]["link_kind"]
          member_id: number
          note: string
          other_member_id: number
        }
        Update: {
          added_by?: number | null
          created_at?: string
          discord_message_url?: string | null
          id?: never
          kind?: Database["public"]["Enums"]["link_kind"]
          member_id?: number
          note?: string
          other_member_id?: number
        }
        Relationships: [
          {
            foreignKeyName: "member_links_added_by_fkey"
            columns: ["added_by"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "member_links_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "member_links_other_member_id_fkey"
            columns: ["other_member_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
        ]
      }
      member_notes: {
        Row: {
          archived_at: string | null
          archived_by: number | null
          body: string
          created_at: string
          id: number
          member_id: number
          written_by: number | null
        }
        Insert: {
          archived_at?: string | null
          archived_by?: number | null
          body: string
          created_at?: string
          id?: never
          member_id: number
          written_by?: number | null
        }
        Update: {
          archived_at?: string | null
          archived_by?: number | null
          body?: string
          created_at?: string
          id?: never
          member_id?: number
          written_by?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "member_notes_archived_by_fkey"
            columns: ["archived_by"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "member_notes_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "member_notes_written_by_fkey"
            columns: ["written_by"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
        ]
      }
      members: {
        Row: {
          about: string | null
          answered_card_steps: Database["public"]["Enums"]["card_step"][]
          auth_user_id: string | null
          card_photo: Database["public"]["Enums"]["card_photo"]
          card_photo_url: string | null
          card_token: string
          created_at: string
          deleted_at: string | null
          discord_avatar_url: string | null
          discord_handle: string
          discord_id: string
          discord_name: string
          display_name: string | null
          favourite_anime: string | null
          id: number
          in_server: boolean
          joined_at: string | null
          last_seen_at: string | null
          rank: Database["public"]["Enums"]["member_rank"]
          rank_synced_at: string | null
          show_on_thank_you_wall: boolean
        }
        Insert: {
          about?: string | null
          answered_card_steps?: Database["public"]["Enums"]["card_step"][]
          auth_user_id?: string | null
          card_photo?: Database["public"]["Enums"]["card_photo"]
          card_photo_url?: string | null
          card_token?: string
          created_at?: string
          deleted_at?: string | null
          discord_avatar_url?: string | null
          discord_handle: string
          discord_id: string
          discord_name: string
          display_name?: string | null
          favourite_anime?: string | null
          id?: never
          in_server?: boolean
          joined_at?: string | null
          last_seen_at?: string | null
          rank?: Database["public"]["Enums"]["member_rank"]
          rank_synced_at?: string | null
          show_on_thank_you_wall?: boolean
        }
        Update: {
          about?: string | null
          answered_card_steps?: Database["public"]["Enums"]["card_step"][]
          auth_user_id?: string | null
          card_photo?: Database["public"]["Enums"]["card_photo"]
          card_photo_url?: string | null
          card_token?: string
          created_at?: string
          deleted_at?: string | null
          discord_avatar_url?: string | null
          discord_handle?: string
          discord_id?: string
          discord_name?: string
          display_name?: string | null
          favourite_anime?: string | null
          id?: never
          in_server?: boolean
          joined_at?: string | null
          last_seen_at?: string | null
          rank?: Database["public"]["Enums"]["member_rank"]
          rank_synced_at?: string | null
          show_on_thank_you_wall?: boolean
        }
        Relationships: []
      }
      module_access: {
        Row: {
          access: Database["public"]["Enums"]["access"]
          id: number
          internal_role: Database["public"]["Enums"]["internal_role"] | null
          module: Database["public"]["Enums"]["dashboard_module"]
          rank: Database["public"]["Enums"]["member_rank"] | null
        }
        Insert: {
          access: Database["public"]["Enums"]["access"]
          id?: never
          internal_role?: Database["public"]["Enums"]["internal_role"] | null
          module: Database["public"]["Enums"]["dashboard_module"]
          rank?: Database["public"]["Enums"]["member_rank"] | null
        }
        Update: {
          access?: Database["public"]["Enums"]["access"]
          id?: never
          internal_role?: Database["public"]["Enums"]["internal_role"] | null
          module?: Database["public"]["Enums"]["dashboard_module"]
          rank?: Database["public"]["Enums"]["member_rank"] | null
        }
        Relationships: []
      }
      money_years: {
        Row: {
          start_balance_cents: number
          updated_at: string
          updated_by: number | null
          year: number
        }
        Insert: {
          start_balance_cents: number
          updated_at?: string
          updated_by?: number | null
          year: number
        }
        Update: {
          start_balance_cents?: number
          updated_at?: string
          updated_by?: number | null
          year?: number
        }
        Relationships: [
          {
            foreignKeyName: "money_years_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
        ]
      }
      notification_preferences: {
        Row: {
          kind: Database["public"]["Enums"]["notification_kind"]
          member_id: number
          push: boolean
        }
        Insert: {
          kind: Database["public"]["Enums"]["notification_kind"]
          member_id?: number
          push: boolean
        }
        Update: {
          kind?: Database["public"]["Enums"]["notification_kind"]
          member_id?: number
          push?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "notification_preferences_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          body: string | null
          created_at: string
          event_id: number | null
          href: string | null
          id: number
          kind: Database["public"]["Enums"]["notification_kind"]
          member_id: number
          read_at: string | null
          title: string
        }
        Insert: {
          body?: string | null
          created_at?: string
          event_id?: number | null
          href?: string | null
          id?: never
          kind: Database["public"]["Enums"]["notification_kind"]
          member_id: number
          read_at?: string | null
          title: string
        }
        Update: {
          body?: string | null
          created_at?: string
          event_id?: number | null
          href?: string | null
          id?: never
          kind?: Database["public"]["Enums"]["notification_kind"]
          member_id?: number
          read_at?: string | null
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notifications_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
        ]
      }
      packing_list: {
        Row: {
          event_id: number
          id: number
          is_packed: boolean
          is_taken_home: boolean
          name: string
          staff_id: number
        }
        Insert: {
          event_id: number
          id?: never
          is_packed?: boolean
          is_taken_home?: boolean
          name: string
          staff_id: number
        }
        Update: {
          event_id?: number
          id?: never
          is_packed?: boolean
          is_taken_home?: boolean
          name?: string
          staff_id?: number
        }
        Relationships: [
          {
            foreignKeyName: "packing_list_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "packing_list_staff_id_fkey"
            columns: ["staff_id"]
            isOneToOne: false
            referencedRelation: "staff"
            referencedColumns: ["id"]
          },
        ]
      }
      packing_nights: {
        Row: {
          day_id: number
          item_id: number
          staff_id: number
        }
        Insert: {
          day_id: number
          item_id: number
          staff_id: number
        }
        Update: {
          day_id?: number
          item_id?: number
          staff_id?: number
        }
        Relationships: [
          {
            foreignKeyName: "packing_nights_day_id_fkey"
            columns: ["day_id"]
            isOneToOne: false
            referencedRelation: "con_edition_days"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "packing_nights_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "packing_list"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "packing_nights_staff_id_fkey"
            columns: ["staff_id"]
            isOneToOne: false
            referencedRelation: "staff"
            referencedColumns: ["id"]
          },
        ]
      }
      page_versions: {
        Row: {
          active_menu_url: string | null
          blocks: Json
          decided_at: string | null
          decided_by: number | null
          description: string | null
          edited_at: string
          edited_by: number | null
          footer: Json | null
          id: number
          is_visible: boolean
          message: string | null
          navigation: Json | null
          page_id: number
          path: string
          return_message: string | null
          sent_at: string | null
          sent_by: number | null
          share_image_path: string | null
          status: Database["public"]["Enums"]["page_version_status"]
          title: string
        }
        Insert: {
          active_menu_url?: string | null
          blocks?: Json
          decided_at?: string | null
          decided_by?: number | null
          description?: string | null
          edited_at?: string
          edited_by?: number | null
          footer?: Json | null
          id?: never
          is_visible: boolean
          message?: string | null
          navigation?: Json | null
          page_id: number
          path: string
          return_message?: string | null
          sent_at?: string | null
          sent_by?: number | null
          share_image_path?: string | null
          status?: Database["public"]["Enums"]["page_version_status"]
          title: string
        }
        Update: {
          active_menu_url?: string | null
          blocks?: Json
          decided_at?: string | null
          decided_by?: number | null
          description?: string | null
          edited_at?: string
          edited_by?: number | null
          footer?: Json | null
          id?: never
          is_visible?: boolean
          message?: string | null
          navigation?: Json | null
          page_id?: number
          path?: string
          return_message?: string | null
          sent_at?: string | null
          sent_by?: number | null
          share_image_path?: string | null
          status?: Database["public"]["Enums"]["page_version_status"]
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "page_versions_decided_by_fkey"
            columns: ["decided_by"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "page_versions_edited_by_fkey"
            columns: ["edited_by"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "page_versions_page_id_fkey"
            columns: ["page_id"]
            isOneToOne: false
            referencedRelation: "pages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "page_versions_sent_by_fkey"
            columns: ["sent_by"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
        ]
      }
      pages: {
        Row: {
          active_menu_url: string | null
          created_at: string
          created_by: number | null
          description: string | null
          icon: string
          id: number
          is_visible: boolean
          live_version_id: number | null
          old_paths: string[]
          path: string
          share_image_path: string | null
          title: string
        }
        Insert: {
          active_menu_url?: string | null
          created_at?: string
          created_by?: number | null
          description?: string | null
          icon?: string
          id?: never
          is_visible?: boolean
          live_version_id?: number | null
          old_paths?: string[]
          path: string
          share_image_path?: string | null
          title: string
        }
        Update: {
          active_menu_url?: string | null
          created_at?: string
          created_by?: number | null
          description?: string | null
          icon?: string
          id?: never
          is_visible?: boolean
          live_version_id?: number | null
          old_paths?: string[]
          path?: string
          share_image_path?: string | null
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "pages_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pages_live_version_id_fkey"
            columns: ["live_version_id"]
            isOneToOne: false
            referencedRelation: "page_versions"
            referencedColumns: ["id"]
          },
        ]
      }
      pictionary_anime: {
        Row: {
          hints: Json | null
          hints_from: number | null
          mal_id: number
        }
        Insert: {
          hints?: Json | null
          hints_from?: number | null
          mal_id: number
        }
        Update: {
          hints?: Json | null
          hints_from?: number | null
          mal_id?: number
        }
        Relationships: [
          {
            foreignKeyName: "pictionary_anime_hints_from_fkey"
            columns: ["hints_from"]
            isOneToOne: false
            referencedRelation: "pictionary_anime"
            referencedColumns: ["mal_id"]
          },
        ]
      }
      post_partnerships: {
        Row: {
          amount_cents: number
          income_id: number | null
          live_until: string
          post_id: number
        }
        Insert: {
          amount_cents: number
          income_id?: number | null
          live_until: string
          post_id: number
        }
        Update: {
          amount_cents?: number
          income_id?: number | null
          live_until?: string
          post_id?: number
        }
        Relationships: [
          {
            foreignKeyName: "post_partnerships_income_id_fkey"
            columns: ["income_id"]
            isOneToOne: true
            referencedRelation: "incomes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "post_partnerships_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: true
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
        ]
      }
      posts: {
        Row: {
          body: string
          created_by: number | null
          event_id: number | null
          figures: Json
          id: number
          intro: string
          is_with_partner: boolean
          kind: Database["public"]["Enums"]["post_kind"]
          partner_name: string | null
          partner_url: string | null
          photo_path: string | null
          photo_paths: string[]
          published_at: string | null
          published_by: number | null
          show_figures: boolean
          show_photos: boolean
          show_thanks: boolean
          slug: string | null
          status: Database["public"]["Enums"]["post_status"]
          thanks_names: string[]
          title: string
          updated_at: string
        }
        Insert: {
          body?: string
          created_by?: number | null
          event_id?: number | null
          figures?: Json
          id?: never
          intro?: string
          is_with_partner?: boolean
          kind: Database["public"]["Enums"]["post_kind"]
          partner_name?: string | null
          partner_url?: string | null
          photo_path?: string | null
          photo_paths?: string[]
          published_at?: string | null
          published_by?: number | null
          show_figures?: boolean
          show_photos?: boolean
          show_thanks?: boolean
          slug?: string | null
          status?: Database["public"]["Enums"]["post_status"]
          thanks_names?: string[]
          title?: string
          updated_at?: string
        }
        Update: {
          body?: string
          created_by?: number | null
          event_id?: number | null
          figures?: Json
          id?: never
          intro?: string
          is_with_partner?: boolean
          kind?: Database["public"]["Enums"]["post_kind"]
          partner_name?: string | null
          partner_url?: string | null
          photo_path?: string | null
          photo_paths?: string[]
          published_at?: string | null
          published_by?: number | null
          show_figures?: boolean
          show_photos?: boolean
          show_thanks?: boolean
          slug?: string | null
          status?: Database["public"]["Enums"]["post_status"]
          thanks_names?: string[]
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "posts_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "posts_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "posts_published_by_fkey"
            columns: ["published_by"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
        ]
      }
      programme_items: {
        Row: {
          day: string | null
          duration_minutes: number | null
          event_id: number
          host_member_id: number | null
          id: number
          is_staff_only: boolean
          note: string | null
          starts_at: string
          title: string
        }
        Insert: {
          day?: string | null
          duration_minutes?: number | null
          event_id: number
          host_member_id?: number | null
          id?: never
          is_staff_only?: boolean
          note?: string | null
          starts_at: string
          title: string
        }
        Update: {
          day?: string | null
          duration_minutes?: number | null
          event_id?: number
          host_member_id?: number | null
          id?: never
          is_staff_only?: boolean
          note?: string | null
          starts_at?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "programme_items_day_fkey"
            columns: ["event_id", "day"]
            isOneToOne: false
            referencedRelation: "con_edition_days"
            referencedColumns: ["event_id", "day"]
          },
          {
            foreignKeyName: "programme_items_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "programme_items_host_member_id_fkey"
            columns: ["host_member_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
        ]
      }
      push_subscriptions: {
        Row: {
          auth_secret: string
          created_at: string
          endpoint: string
          id: number
          member_id: number
          p256dh_key: string
        }
        Insert: {
          auth_secret: string
          created_at?: string
          endpoint: string
          id?: never
          member_id?: number
          p256dh_key: string
        }
        Update: {
          auth_secret?: string
          created_at?: string
          endpoint?: string
          id?: never
          member_id?: number
          p256dh_key?: string
        }
        Relationships: [
          {
            foreignKeyName: "push_subscriptions_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
        ]
      }
      roster_entries: {
        Row: {
          assigned_by: number | null
          block_id: number
          created_at: string
          staff_id: number
        }
        Insert: {
          assigned_by?: number | null
          block_id: number
          created_at?: string
          staff_id: number
        }
        Update: {
          assigned_by?: number | null
          block_id?: number
          created_at?: string
          staff_id?: number
        }
        Relationships: [
          {
            foreignKeyName: "roster_entries_assigned_by_fkey"
            columns: ["assigned_by"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "roster_entries_block_id_fkey"
            columns: ["block_id"]
            isOneToOne: false
            referencedRelation: "blocks"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "roster_entries_staff_id_fkey"
            columns: ["staff_id"]
            isOneToOne: false
            referencedRelation: "staff"
            referencedColumns: ["id"]
          },
        ]
      }
      roster_withdrawals: {
        Row: {
          answer: string | null
          created_at: string
          decided_at: string | null
          decided_by: number | null
          ends_at: string
          id: number
          reason: string | null
          staff_id: number
          starts_at: string
          status: Database["public"]["Enums"]["withdrawal_status"]
        }
        Insert: {
          answer?: string | null
          created_at?: string
          decided_at?: string | null
          decided_by?: number | null
          ends_at: string
          id?: never
          reason?: string | null
          staff_id: number
          starts_at: string
          status?: Database["public"]["Enums"]["withdrawal_status"]
        }
        Update: {
          answer?: string | null
          created_at?: string
          decided_at?: string | null
          decided_by?: number | null
          ends_at?: string
          id?: never
          reason?: string | null
          staff_id?: number
          starts_at?: string
          status?: Database["public"]["Enums"]["withdrawal_status"]
        }
        Relationships: [
          {
            foreignKeyName: "roster_withdrawals_decided_by_fkey"
            columns: ["decided_by"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "roster_withdrawals_staff_id_fkey"
            columns: ["staff_id"]
            isOneToOne: false
            referencedRelation: "staff"
            referencedColumns: ["id"]
          },
        ]
      }
      scans: {
        Row: {
          day_id: number | null
          event_id: number
          id: number
          is_first_visit: boolean
          member_id: number | null
          scanned_at: string
          scanned_by: number | null
          scanned_on: string
        }
        Insert: {
          day_id?: number | null
          event_id: number
          id?: never
          is_first_visit: boolean
          member_id?: number | null
          scanned_at?: string
          scanned_by?: number | null
          scanned_on?: string
        }
        Update: {
          day_id?: number | null
          event_id?: number
          id?: never
          is_first_visit?: boolean
          member_id?: number | null
          scanned_at?: string
          scanned_by?: number | null
          scanned_on?: string
        }
        Relationships: [
          {
            foreignKeyName: "scans_day_id_fkey"
            columns: ["day_id"]
            isOneToOne: false
            referencedRelation: "con_edition_days"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "scans_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "scans_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "scans_scanned_by_fkey"
            columns: ["scanned_by"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
        ]
      }
      shift_ask_answers: {
        Row: {
          answered_at: string | null
          ask_id: number
          can_help: boolean | null
          read_at: string | null
          staff_id: number
        }
        Insert: {
          answered_at?: string | null
          ask_id: number
          can_help?: boolean | null
          read_at?: string | null
          staff_id: number
        }
        Update: {
          answered_at?: string | null
          ask_id?: number
          can_help?: boolean | null
          read_at?: string | null
          staff_id?: number
        }
        Relationships: [
          {
            foreignKeyName: "shift_ask_answers_ask_id_fkey"
            columns: ["ask_id"]
            isOneToOne: false
            referencedRelation: "shift_asks"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "shift_ask_answers_staff_id_fkey"
            columns: ["staff_id"]
            isOneToOne: false
            referencedRelation: "staff"
            referencedColumns: ["id"]
          },
        ]
      }
      shift_asks: {
        Row: {
          asked_at: string
          asked_by: number | null
          asked_count: number
          block_id: number
          filled_at: string | null
          filled_by: number | null
          id: number
        }
        Insert: {
          asked_at?: string
          asked_by?: number | null
          asked_count: number
          block_id: number
          filled_at?: string | null
          filled_by?: number | null
          id?: never
        }
        Update: {
          asked_at?: string
          asked_by?: number | null
          asked_count?: number
          block_id?: number
          filled_at?: string | null
          filled_by?: number | null
          id?: never
        }
        Relationships: [
          {
            foreignKeyName: "shift_asks_asked_by_fkey"
            columns: ["asked_by"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "shift_asks_block_id_fkey"
            columns: ["block_id"]
            isOneToOne: false
            referencedRelation: "blocks"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "shift_asks_filled_by_fkey"
            columns: ["filled_by"]
            isOneToOne: false
            referencedRelation: "staff"
            referencedColumns: ["id"]
          },
        ]
      }
      signups: {
        Row: {
          created_at: string
          event_id: number
          id: number
          member_id: number | null
          offer_expires_at: string | null
          status: Database["public"]["Enums"]["signup_status"]
        }
        Insert: {
          created_at?: string
          event_id: number
          id?: never
          member_id?: number | null
          offer_expires_at?: string | null
          status: Database["public"]["Enums"]["signup_status"]
        }
        Update: {
          created_at?: string
          event_id?: number
          id?: never
          member_id?: number | null
          offer_expires_at?: string | null
          status?: Database["public"]["Enums"]["signup_status"]
        }
        Relationships: [
          {
            foreignKeyName: "signups_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "signups_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
        ]
      }
      staff: {
        Row: {
          added_by: number | null
          created_at: string
          event_id: number
          id: number
          member_id: number | null
          name: string | null
        }
        Insert: {
          added_by?: number | null
          created_at?: string
          event_id: number
          id?: never
          member_id?: number | null
          name?: string | null
        }
        Update: {
          added_by?: number | null
          created_at?: string
          event_id?: number
          id?: never
          member_id?: number | null
          name?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "staff_added_by_fkey"
            columns: ["added_by"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "staff_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "staff_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
        ]
      }
      staff_availability: {
        Row: {
          note: string | null
          passed_at: string
          staff_id: number
        }
        Insert: {
          note?: string | null
          passed_at?: string
          staff_id: number
        }
        Update: {
          note?: string | null
          passed_at?: string
          staff_id?: number
        }
        Relationships: [
          {
            foreignKeyName: "staff_availability_staff_id_fkey"
            columns: ["staff_id"]
            isOneToOne: true
            referencedRelation: "staff"
            referencedColumns: ["id"]
          },
        ]
      }
      staff_days: {
        Row: {
          available_from: string | null
          available_until: string | null
          can_come: boolean
          day_id: number
          staff_id: number
        }
        Insert: {
          available_from?: string | null
          available_until?: string | null
          can_come: boolean
          day_id: number
          staff_id: number
        }
        Update: {
          available_from?: string | null
          available_until?: string | null
          can_come?: boolean
          day_id?: number
          staff_id?: number
        }
        Relationships: [
          {
            foreignKeyName: "staff_days_day_id_fkey"
            columns: ["day_id"]
            isOneToOne: false
            referencedRelation: "con_edition_days"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "staff_days_staff_id_fkey"
            columns: ["staff_id"]
            isOneToOne: false
            referencedRelation: "staff"
            referencedColumns: ["id"]
          },
        ]
      }
      survey_participants: {
        Row: {
          member_id: number
          survey_id: number
        }
        Insert: {
          member_id: number
          survey_id: number
        }
        Update: {
          member_id?: number
          survey_id?: number
        }
        Relationships: [
          {
            foreignKeyName: "survey_participants_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "survey_participants_survey_id_fkey"
            columns: ["survey_id"]
            isOneToOne: false
            referencedRelation: "surveys"
            referencedColumns: ["id"]
          },
        ]
      }
      survey_responses: {
        Row: {
          answers: Json
          discord_handle: string | null
          id: string
          member_id: number | null
          mode: Database["public"]["Enums"]["survey_fill_mode"]
          survey_id: number
        }
        Insert: {
          answers?: Json
          discord_handle?: string | null
          id?: string
          member_id?: number | null
          mode: Database["public"]["Enums"]["survey_fill_mode"]
          survey_id: number
        }
        Update: {
          answers?: Json
          discord_handle?: string | null
          id?: string
          member_id?: number | null
          mode?: Database["public"]["Enums"]["survey_fill_mode"]
          survey_id?: number
        }
        Relationships: [
          {
            foreignKeyName: "survey_responses_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "survey_responses_survey_id_fkey"
            columns: ["survey_id"]
            isOneToOne: false
            referencedRelation: "surveys"
            referencedColumns: ["id"]
          },
        ]
      }
      surveys: {
        Row: {
          audience: Database["public"]["Enums"]["survey_audience"] | null
          audience_count: number | null
          closes_on: string
          created_at: string
          created_by: number | null
          event_id: number | null
          fill_modes: Database["public"]["Enums"]["survey_fill_mode"][]
          id: number
          pages: Json
          response_count: number
          sent_at: string | null
          sent_by: number | null
          status: Database["public"]["Enums"]["survey_status"]
          title: string
        }
        Insert: {
          audience?: Database["public"]["Enums"]["survey_audience"] | null
          audience_count?: number | null
          closes_on?: string
          created_at?: string
          created_by?: number | null
          event_id?: number | null
          fill_modes?: Database["public"]["Enums"]["survey_fill_mode"][]
          id?: never
          pages?: Json
          response_count?: number
          sent_at?: string | null
          sent_by?: number | null
          status?: Database["public"]["Enums"]["survey_status"]
          title: string
        }
        Update: {
          audience?: Database["public"]["Enums"]["survey_audience"] | null
          audience_count?: number | null
          closes_on?: string
          created_at?: string
          created_by?: number | null
          event_id?: number | null
          fill_modes?: Database["public"]["Enums"]["survey_fill_mode"][]
          id?: never
          pages?: Json
          response_count?: number
          sent_at?: string | null
          sent_by?: number | null
          status?: Database["public"]["Enums"]["survey_status"]
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "surveys_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "surveys_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: true
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "surveys_sent_by_fkey"
            columns: ["sent_by"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
        ]
      }
      warns: {
        Row: {
          colour: Database["public"]["Enums"]["warn_colour"]
          counts_until: string
          created_at: string
          discord_message_url: string | null
          given_by: number | null
          id: number
          is_combined: boolean
          member_id: number
          merged_into: number | null
          reason: string
          revoke_reason: string | null
          revoked_at: string | null
          revoked_by: number | null
        }
        Insert: {
          colour: Database["public"]["Enums"]["warn_colour"]
          counts_until: string
          created_at?: string
          discord_message_url?: string | null
          given_by?: number | null
          id?: never
          is_combined?: boolean
          member_id: number
          merged_into?: number | null
          reason: string
          revoke_reason?: string | null
          revoked_at?: string | null
          revoked_by?: number | null
        }
        Update: {
          colour?: Database["public"]["Enums"]["warn_colour"]
          counts_until?: string
          created_at?: string
          discord_message_url?: string | null
          given_by?: number | null
          id?: never
          is_combined?: boolean
          member_id?: number
          merged_into?: number | null
          reason?: string
          revoke_reason?: string | null
          revoked_at?: string | null
          revoked_by?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "warns_given_by_fkey"
            columns: ["given_by"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "warns_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "warns_merged_into_fkey"
            columns: ["merged_into"]
            isOneToOne: false
            referencedRelation: "warns"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "warns_revoked_by_fkey"
            columns: ["revoked_by"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      answer_ask: {
        Args: { can_help: boolean; target_ask: number }
        Returns: boolean
      }
      approve_expense_claim: {
        Args: { target_claim: number }
        Returns: undefined
      }
      approve_page_version: {
        Args: { seen_at?: string; target_version: number }
        Returns: undefined
      }
      arrange_night: {
        Args: { picks: Json; target_day: number }
        Returns: undefined
      }
      ask_staff: {
        Args: { target_block: number; target_staff: number[] }
        Returns: number
      }
      assign_to_block: {
        Args: { target_block: number; target_staff: number[] }
        Returns: undefined
      }
      ban_member: {
        Args: {
          also_in_discord?: boolean
          reason: string
          target_member: number
        }
        Returns: number
      }
      cancel_signup: { Args: { target_event: number }; Returns: boolean }
      choose_blocks: {
        Args: { can_come: boolean; chosen_blocks: number[]; target_day: number }
        Returns: undefined
      }
      clear_removed_receipts: { Args: never; Returns: number }
      close_survey: { Args: { target_survey: number }; Returns: undefined }
      con_staff: {
        Args: { target_event: number }
        Returns: {
          avatar_url: string
          handle: string
          member_id: number
          name: string
          rank: Database["public"]["Enums"]["member_rank"]
          staff_id: number
        }[]
      }
      cons_people: {
        Args: { member_ids: number[] }
        Returns: {
          avatar_url: string
          member_id: number
          name: string
        }[]
      }
      content_people: {
        Args: { member_ids: number[] }
        Returns: {
          avatar_url: string
          is_editor: boolean
          member_id: number
          name: string
        }[]
      }
      convention_edition_numbers: {
        Args: { target_convention: number }
        Returns: {
          costs_cents: number
          event_id: number
          scanned_members: number
          staff_count: number
        }[]
      }
      convention_mail: {
        Args: { target_convention: number }
        Returns: {
          can_open: boolean
          contact_address: string
          contact_name: string
          conversation_id: number
          last_message_at: string
          mailbox_name: string
          preview: string
          subject: string
        }[]
      }
      count_announcement_audience: {
        Args: {
          internal_roles: Database["public"]["Enums"]["internal_role"][]
          ranks: Database["public"]["Enums"]["member_rank"][]
        }
        Returns: number
      }
      count_staff: { Args: { target_event?: number }; Returns: number }
      decide_withdrawal: {
        Args: { answer?: string; remove: boolean; target_withdrawal: number }
        Returns: undefined
      }
      delete_event: {
        Args: { message?: string; target_event: number }
        Returns: number
      }
      delete_my_account: { Args: never; Returns: undefined }
      delete_my_survey_response: {
        Args: { target_survey: number }
        Returns: undefined
      }
      event_claims: {
        Args: { target_event: number }
        Returns: {
          amount_cents: number
          claim_id: number
          description: string
          member_id: number
          name: string
          receipt_date: string
          status: Database["public"]["Enums"]["expense_claim_status"]
        }[]
      }
      event_hosts: {
        Args: never
        Returns: {
          event_id: number
          name: string
          photo_url: string
          rank: Database["public"]["Enums"]["member_rank"]
        }[]
      }
      event_people: {
        Args: { target_event: number }
        Returns: {
          avatar_url: string
          member_id: number
          name: string
          rank: Database["public"]["Enums"]["member_rank"]
        }[]
      }
      event_scans: {
        Args: { target_event: number }
        Returns: {
          handle: string
          member_id: number
          name: string
          photo_url: string
          scanned_at: string
          scanned_on: string
        }[]
      }
      find_mail_sync_work: {
        Args: { target_mailbox_id: number }
        Returns: Json
      }
      find_message_senders: {
        Args: { addresses: string[] }
        Returns: {
          address: string
          avatar_url: string
          handle: string
          member_id: number
          member_since: string
          name: string
          stand_visits: number
        }[]
      }
      finish_mail_sync: { Args: { results: Json }; Returns: undefined }
      generate_blocks: { Args: { target_day: number }; Returns: number }
      give_warn: {
        Args: {
          discord_message_url?: string
          reason: string
          target_member: number
          warn_colour: Database["public"]["Enums"]["warn_colour"]
        }
        Returns: {
          became_red: boolean
          suggests_ban: boolean
          warn_id: number
        }[]
      }
      list_answer_writers: {
        Args: { member_ids: number[] }
        Returns: {
          id: number
          name: string
        }[]
      }
      list_cons_editors: {
        Args: never
        Returns: {
          member_id: number
          name: string
        }[]
      }
      list_expired_files: {
        Args: never
        Returns: {
          bucket: string
          path: string
        }[]
      }
      list_mail_organisations: {
        Args: never
        Returns: {
          address: string
          name: string
          organisation: string
          role: string
        }[]
      }
      list_mailbox_holders: {
        Args: never
        Returns: {
          avatar_url: string
          id: number
          name: string
          rank: Database["public"]["Enums"]["member_rank"]
        }[]
      }
      list_own_mail_closing_members: {
        Args: never
        Returns: {
          avatar_url: string
          id: number
          name: string
        }[]
      }
      list_own_mailboxes: {
        Args: never
        Returns: {
          address: string
          id: number
          other_holders: string[]
        }[]
      }
      list_signups: {
        Args: never
        Returns: {
          created_at: string
          event_id: number
          id: number
          member_id: number
          offer_expires_at: string
          status: Database["public"]["Enums"]["signup_status"]
        }[]
      }
      mark_expense_claims_paid: {
        Args: { target_claims: number[] }
        Returns: number
      }
      media_uses: {
        Args: { target_media: number }
        Returns: {
          id: number
          kind: string
          title: string
        }[]
      }
      money_people: {
        Args: { member_ids: number[] }
        Returns: {
          avatar_url: string
          handle: string
          member_id: number
          name: string
          tier: Database["public"]["Enums"]["supporter_tier"]
        }[]
      }
      my_access: {
        Args: never
        Returns: {
          access: Database["public"]["Enums"]["access"]
          module: Database["public"]["Enums"]["dashboard_module"]
        }[]
      }
      my_badges: {
        Args: never
        Returns: {
          colour: Database["public"]["Enums"]["convention_colour"]
          convention_name: string
          event_id: number
          event_name: string
          scanned_on: string
          short_name: string
        }[]
      }
      my_ban: {
        Args: never
        Returns: {
          created_at: string
          reason: string
        }[]
      }
      my_card_token: { Args: never; Returns: string }
      my_next_con: {
        Args: never
        Returns: {
          colour: Database["public"]["Enums"]["convention_colour"]
          convention_name: string
          ends_at: string
          event_id: number
          event_name: string
          place: string
          short_name: string
          starts_at: string
        }[]
      }
      my_role_access: {
        Args: never
        Returns: {
          access: Database["public"]["Enums"]["access"]
          granted_at: string
          internal_role: Database["public"]["Enums"]["internal_role"]
          module: Database["public"]["Enums"]["dashboard_module"]
        }[]
      }
      my_support: {
        Args: never
        Returns: {
          may_be_on_thank_you_wall: boolean
          since: string
          tier: Database["public"]["Enums"]["supporter_tier"]
          total_cents: number
        }[]
      }
      my_warns: {
        Args: never
        Returns: {
          colour: Database["public"]["Enums"]["warn_colour"]
          counts_until: string
          created_at: string
          id: number
          is_combined: boolean
          merged_into: number
          reason: string
        }[]
      }
      pass_availability: {
        Args: { days: Json; note?: string; target_event: number }
        Returns: undefined
      }
      post_authors: {
        Args: never
        Returns: {
          name: string
          post_id: number
        }[]
      }
      publish_post: {
        Args: { new_slug: string; target_post: number }
        Returns: undefined
      }
      reject_expense_claim: {
        Args: { message?: string; reason: string; target_claim: number }
        Returns: undefined
      }
      remind_staff: {
        Args: { target_event: number; target_staff: number[] }
        Returns: number
      }
      remove_member_note: { Args: { target_note: number }; Returns: undefined }
      remove_vanished_mail: {
        Args: {
          kept_uids: number[]
          listed_up_to: number
          target_folder_id: number
        }
        Returns: number
      }
      reply_to_message: {
        Args: {
          bcc_addresses?: string[]
          body?: string
          cc_addresses?: string[]
          closing?: string
          conversation_id?: number
          files?: Json
          form_message_id?: number
          html?: string
          to_address?: string
        }
        Returns: number
      }
      report_late: {
        Args: {
          arrival?: string
          note?: string
          shift_start: string
          target_event: number
        }
        Returns: undefined
      }
      report_mail_delivery: {
        Args: {
          note: string
          original_message_id: string
          problem: Database["public"]["Enums"]["mail_delivery_problem"]
          reported_recipient: string
          target_mailbox_id: number
        }
        Returns: boolean
      }
      request_withdrawal: {
        Args: { chosen_blocks: number[]; reason?: string }
        Returns: number
      }
      resend_answer: { Args: { answer_id: number }; Returns: undefined }
      reset_mail_folder: {
        Args: { new_uid_validity: string; target_folder_id: number }
        Returns: undefined
      }
      return_page_version: {
        Args: { message: string; target_version: number }
        Returns: undefined
      }
      revoke_warn: {
        Args: { reason: string; target_warn: number }
        Returns: undefined
      }
      roster_phase: { Args: { target_event: number }; Returns: string }
      save_con: {
        Args: {
          changes: Json
          from_status: Database["public"]["Enums"]["event_status"]
          target_event: number
        }
        Returns: undefined
      }
      save_member_file: { Args: { entries: Json }; Returns: number }
      save_module_access: { Args: { changes: Json }; Returns: undefined }
      scan_member: {
        Args: { target_event: number; target_member: number }
        Returns: Database["public"]["CompositeTypes"]["card_scan"]
        SetofOptions: {
          from: "*"
          to: "card_scan"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      scan_member_card: {
        Args: { card: string; target_event: number }
        Returns: Database["public"]["CompositeTypes"]["card_scan"]
        SetofOptions: {
          from: "*"
          to: "card_scan"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      scans_per_hour: {
        Args: { target_event: number }
        Returns: {
          day: string
          hour: number
          scans: number
        }[]
      }
      search_hosts: {
        Args: { search: string }
        Returns: {
          avatar_url: string
          handle: string
          member_id: number
          name: string
          rank: Database["public"]["Enums"]["member_rank"]
        }[]
      }
      search_money_members: {
        Args: { search: string }
        Returns: {
          avatar_url: string
          handle: string
          member_id: number
          name: string
          rank: Database["public"]["Enums"]["member_rank"]
        }[]
      }
      search_thanks_members: {
        Args: { search: string }
        Returns: {
          handle: string
          member_id: number
          name: string
        }[]
      }
      search_visitors: {
        Args: { search: string; target_event: number }
        Returns: {
          handle: string
          member_id: number
          name: string
          photo_url: string
        }[]
      }
      send_announcement: {
        Args: {
          body: string
          href: string
          internal_roles: Database["public"]["Enums"]["internal_role"][]
          ranks: Database["public"]["Enums"]["member_rank"][]
          title: string
        }
        Returns: number
      }
      send_new_mail: {
        Args: {
          bcc_addresses?: string[]
          body: string
          cc_addresses?: string[]
          closing?: string
          files?: Json
          html?: string
          subject: string
          target_mailbox_id: number
          to_address: string
        }
        Returns: number
      }
      send_page_for_approval: {
        Args: { message?: string; target_version: number }
        Returns: undefined
      }
      send_roster: { Args: { target_event: number }; Returns: number }
      send_survey: {
        Args: {
          audience: Database["public"]["Enums"]["survey_audience"]
          target_survey: number
        }
        Returns: undefined
      }
      set_convention_mail_addresses: {
        Args: { addresses: string[]; target_convention: number }
        Returns: undefined
      }
      set_convention_practical: {
        Args: {
          convention_address: string
          parts: Json
          target_convention: number
        }
        Returns: undefined
      }
      set_edition_practical: {
        Args: { parts: Json; target_event: number }
        Returns: undefined
      }
      set_mailbox_holders: {
        Args: { holder_ids: number[]; target_mailbox_id: number }
        Returns: undefined
      }
      sign_up: {
        Args: { target_event: number }
        Returns: Database["public"]["Enums"]["signup_status"]
      }
      stand_visits: {
        Args: { event_ids: number[] }
        Returns: {
          event_id: number
          visits: number
        }[]
      }
      start_mail_sync: { Args: { addresses: string[] }; Returns: Json }
      submit_form_message: {
        Args: {
          discord_handle?: string
          email: string
          fields?: Json
          form_name?: string
          message: string
          name: string
          page: string
          subject: string
          topic: Database["public"]["Enums"]["message_topic"]
          website?: string
        }
        Returns: undefined
      }
      submit_survey_response: {
        Args: {
          answers: Json
          discord_name?: string
          fill_mode: Database["public"]["Enums"]["survey_fill_mode"]
          target_survey: number
        }
        Returns: undefined
      }
      survey_open_answers: {
        Args: {
          filters?: Json
          opened_by?: number
          question_key: string
          search?: string
          size?: number
          skip?: number
          target_survey: number
        }
        Returns: Json
      }
      survey_results: {
        Args: { filters?: Json; target_survey: number }
        Returns: Json
      }
      take_offered_spot: {
        Args: { target_event: number }
        Returns: Database["public"]["Enums"]["signup_status"]
      }
      team_members: {
        Args: never
        Returns: {
          about: string
          favourite_anime: string
          handle: string
          name: string
          photo_url: string
          rank: Database["public"]["Enums"]["member_rank"]
          site_roles: Database["public"]["Enums"]["internal_role"][]
          visits: number
        }[]
      }
      thank_you_wall: {
        Args: never
        Returns: {
          name: string
          tier: Database["public"]["Enums"]["supporter_tier"]
        }[]
      }
      treasurer_name: { Args: never; Returns: string }
      undo_visit: {
        Args: { target_event: number; target_member: number }
        Returns: undefined
      }
      web_developer_name: { Args: never; Returns: string }
      who_goes: {
        Args: { target_slugs: string[] }
        Returns: {
          face_photos: string[]
          going: number
          has_waitlist: boolean
          own_status: Database["public"]["Enums"]["signup_status"]
          places_left: number
          slug: string
          starts_at: string
          waiting: number
        }[]
      }
      year_overview: {
        Args: { target_year: number }
        Returns: {
          claims_to_pay_cents: number
          end_balance_cents: number
          paid_cents: number
          received_cents: number
          start_balance_cents: number
        }[]
      }
    }
    Enums: {
      access: "none" | "read" | "edit"
      card_photo:
        | "discord"
        | "amelia"
        | "amelia_waving"
        | "amelia_hugging"
        | "amelia_peeking"
        | "amelia_drinking"
        | "amelia_painting"
        | "amelia_picnicking"
        | "amelia_christmas"
      card_step: "name" | "photo" | "anime" | "about" | "notifications"
      convention_colour:
        | "plum"
        | "purple"
        | "blue"
        | "teal"
        | "green"
        | "yellow"
        | "orange"
        | "red"
      cost_category:
        | "print"
        | "material"
        | "stand_rent"
        | "travel"
        | "transport"
        | "prizes"
        | "hosting"
      cost_paid_with: "dac_account" | "cash"
      dashboard_module:
        | "start"
        | "events"
        | "cons"
        | "apps"
        | "members"
        | "money"
        | "content"
        | "messages"
        | "manage"
        | "me"
      discord_action_kind: "dm" | "ban"
      event_kind: "online" | "meetup" | "con"
      event_status: "concept" | "published"
      expense_claim_status: "open" | "approved" | "rejected" | "paid"
      income_kind: "kofi" | "sale" | "sponsor" | "contribution" | "other"
      internal_role: "editor" | "treasurer" | "web_developer"
      link_kind: "fight" | "drove_away" | "same_person" | "other"
      mail_delivery_problem: "delayed" | "failed"
      mail_direction: "in" | "out"
      mail_folder_role: "inbox" | "archive" | "sent" | "trash"
      member_rank:
        | "member"
        | "stand_staff"
        | "event_manager"
        | "trial_yakuza"
        | "yakuza"
        | "head_yakuza"
        | "oyabun"
      message_topic: "contact" | "cons" | "partners" | "pers" | "help_mee"
      notification_kind:
        | "events"
        | "reminders"
        | "waitlist"
        | "surveys"
        | "moderation"
        | "expense_claims"
        | "internal_roles"
        | "content"
        | "mail"
        | "forms"
        | "announcements"
      page_version_status:
        | "draft"
        | "waiting"
        | "returned"
        | "live"
        | "replaced"
      post_kind: "news" | "thank_you"
      post_status: "draft" | "published" | "ended"
      practical_part_icon:
        | "info"
        | "door"
        | "car"
        | "clock"
        | "plug"
        | "gem"
        | "warning"
      signup_status: "signed_up" | "offered" | "waitlist"
      supporter_tier: "shatei" | "kaikei" | "kyoudai"
      survey_audience:
        | "everyone"
        | "meetup_visitors"
        | "staff"
        | "scanned"
        | "con_staff"
      survey_fill_mode: "anonymous" | "discord_name" | "account"
      survey_status: "draft" | "open" | "closed"
      warn_colour: "yellow" | "red"
      withdrawal_status: "open" | "kept" | "removed"
    }
    CompositeTypes: {
      card_scan: {
        is_counted: boolean | null
        member_id: number | null
        scanned_on: string | null
        scanned_at: string | null
        visits: number | null
        name: string | null
        handle: string | null
        photo_url: string | null
        favourite_anime: string | null
        rank: Database["public"]["Enums"]["member_rank"] | null
        is_banned: boolean | null
        banned_since: string | null
      }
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
      access: ["none", "read", "edit"],
      card_photo: [
        "discord",
        "amelia",
        "amelia_waving",
        "amelia_hugging",
        "amelia_peeking",
        "amelia_drinking",
        "amelia_painting",
        "amelia_picnicking",
        "amelia_christmas",
      ],
      card_step: ["name", "photo", "anime", "about", "notifications"],
      convention_colour: [
        "plum",
        "purple",
        "blue",
        "teal",
        "green",
        "yellow",
        "orange",
        "red",
      ],
      cost_category: [
        "print",
        "material",
        "stand_rent",
        "travel",
        "transport",
        "prizes",
        "hosting",
      ],
      cost_paid_with: ["dac_account", "cash"],
      dashboard_module: [
        "start",
        "events",
        "cons",
        "apps",
        "members",
        "money",
        "content",
        "messages",
        "manage",
        "me",
      ],
      discord_action_kind: ["dm", "ban"],
      event_kind: ["online", "meetup", "con"],
      event_status: ["concept", "published"],
      expense_claim_status: ["open", "approved", "rejected", "paid"],
      income_kind: ["kofi", "sale", "sponsor", "contribution", "other"],
      internal_role: ["editor", "treasurer", "web_developer"],
      link_kind: ["fight", "drove_away", "same_person", "other"],
      mail_delivery_problem: ["delayed", "failed"],
      mail_direction: ["in", "out"],
      mail_folder_role: ["inbox", "archive", "sent", "trash"],
      member_rank: [
        "member",
        "stand_staff",
        "event_manager",
        "trial_yakuza",
        "yakuza",
        "head_yakuza",
        "oyabun",
      ],
      message_topic: ["contact", "cons", "partners", "pers", "help_mee"],
      notification_kind: [
        "events",
        "reminders",
        "waitlist",
        "surveys",
        "moderation",
        "expense_claims",
        "internal_roles",
        "content",
        "mail",
        "forms",
        "announcements",
      ],
      page_version_status: ["draft", "waiting", "returned", "live", "replaced"],
      post_kind: ["news", "thank_you"],
      post_status: ["draft", "published", "ended"],
      practical_part_icon: [
        "info",
        "door",
        "car",
        "clock",
        "plug",
        "gem",
        "warning",
      ],
      signup_status: ["signed_up", "offered", "waitlist"],
      supporter_tier: ["shatei", "kaikei", "kyoudai"],
      survey_audience: [
        "everyone",
        "meetup_visitors",
        "staff",
        "scanned",
        "con_staff",
      ],
      survey_fill_mode: ["anonymous", "discord_name", "account"],
      survey_status: ["draft", "open", "closed"],
      warn_colour: ["yellow", "red"],
      withdrawal_status: ["open", "kept", "removed"],
    },
  },
} as const

