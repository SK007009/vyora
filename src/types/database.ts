/**
 * Initial database schema types matching supabase/migrations/0001_initial_schema.sql.
 * Phase 1 will regenerate this file directly from the linked Supabase project via CLI.
 */
export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string
          display_name: string
          timezone: string
          week_starts_on: 0 | 1
          created_at: string
          updated_at: string
        }
        Insert: {
          id: string
          display_name?: string
          timezone?: string
          week_starts_on?: 0 | 1
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          display_name?: string
          timezone?: string
          week_starts_on?: 0 | 1
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      categories: {
        Row: {
          id: string
          user_id: string
          name: string
          color: string
          created_at: string
        }
        Insert: {
          id?: string
          user_id: string
          name: string
          color?: string
          created_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          name?: string
          color?: string
          created_at?: string
        }
        Relationships: []
      }
      tasks: {
        Row: {
          id: string
          user_id: string
          category_id: string | null
          title: string
          description: string
          status: 'todo' | 'done'
          priority: 'low' | 'medium' | 'high'
          due_date: string | null
          completed_at: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          category_id?: string | null
          title: string
          description?: string
          status?: 'todo' | 'done'
          priority?: 'low' | 'medium' | 'high'
          due_date?: string | null
          completed_at?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          category_id?: string | null
          title?: string
          description?: string
          status?: 'todo' | 'done'
          priority?: 'low' | 'medium' | 'high'
          due_date?: string | null
          completed_at?: string | null
          created_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'tasks_category_id_fkey'
            columns: ['category_id']
            isOneToOne: false
            referencedRelation: 'categories'
            referencedColumns: ['id']
          },
        ]
      }
      time_blocks: {
        Row: {
          id: string
          user_id: string
          task_id: string | null
          title: string
          start_at: string
          end_at: string
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          task_id?: string | null
          title: string
          start_at: string
          end_at: string
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          task_id?: string | null
          title?: string
          start_at?: string
          end_at?: string
          created_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'time_blocks_task_id_fkey'
            columns: ['task_id']
            isOneToOne: false
            referencedRelation: 'tasks'
            referencedColumns: ['id']
          },
        ]
      }
      habits: {
        Row: {
          id: string
          user_id: string
          title: string
          frequency_type: 'daily' | 'weekdays'
          scheduled_days: number[]
          archived: boolean
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          title: string
          frequency_type?: 'daily' | 'weekdays'
          scheduled_days?: number[]
          archived?: boolean
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          title?: string
          frequency_type?: 'daily' | 'weekdays'
          scheduled_days?: number[]
          archived?: boolean
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      habit_logs: {
        Row: {
          id: string
          user_id: string
          habit_id: string
          log_date: string
          completed_at: string
        }
        Insert: {
          id?: string
          user_id: string
          habit_id: string
          log_date: string
          completed_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          habit_id?: string
          log_date?: string
          completed_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'habit_logs_habit_id_fkey'
            columns: ['habit_id']
            isOneToOne: false
            referencedRelation: 'habits'
            referencedColumns: ['id']
          },
        ]
      }
      analytics_events: {
        Row: {
          id: number
          user_id: string
          event_name: string
          metadata: Json
          created_at: string
        }
        Insert: {
          id?: never
          user_id: string
          event_name: string
          metadata?: Json
          created_at?: string
        }
        Update: {
          id?: never
          user_id?: string
          event_name?: string
          metadata?: Json
          created_at?: string
        }
        Relationships: []
      }
    }
    Views: Record<string, never>
    Functions: Record<string, never>
    Enums: Record<string, never>
    CompositeTypes: Record<string, never>
  }
}
