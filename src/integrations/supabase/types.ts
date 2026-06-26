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
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      achievements: {
        Row: {
          achievement_key: string
          id: string
          unlocked_at: string
          user_id: string
        }
        Insert: {
          achievement_key: string
          id?: string
          unlocked_at?: string
          user_id: string
        }
        Update: {
          achievement_key?: string
          id?: string
          unlocked_at?: string
          user_id?: string
        }
        Relationships: []
      }
      ai_daily_plans: {
        Row: {
          created_at: string
          id: string
          plan: Json
          plan_date: string
          user_id: string
          weak_areas: Json
        }
        Insert: {
          created_at?: string
          id?: string
          plan: Json
          plan_date: string
          user_id: string
          weak_areas?: Json
        }
        Update: {
          created_at?: string
          id?: string
          plan?: Json
          plan_date?: string
          user_id?: string
          weak_areas?: Json
        }
        Relationships: []
      }
      ai_sim_messages: {
        Row: {
          content: string
          created_at: string
          emotional_snapshot: Json | null
          id: string
          role: string
          session_id: string
        }
        Insert: {
          content: string
          created_at?: string
          emotional_snapshot?: Json | null
          id?: string
          role: string
          session_id: string
        }
        Update: {
          content?: string
          created_at?: string
          emotional_snapshot?: Json | null
          id?: string
          role?: string
          session_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ai_sim_messages_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "ai_sim_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      ai_sim_orders: {
        Row: {
          available_at: string
          id: string
          kind: string
          label: string
          ordered_at: string
          resolved: boolean
          result: Json | null
          session_id: string
        }
        Insert: {
          available_at: string
          id?: string
          kind: string
          label: string
          ordered_at?: string
          resolved?: boolean
          result?: Json | null
          session_id: string
        }
        Update: {
          available_at?: string
          id?: string
          kind?: string
          label?: string
          ordered_at?: string
          resolved?: boolean
          result?: Json | null
          session_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ai_sim_orders_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "ai_sim_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      ai_sim_sessions: {
        Row: {
          completed_at: string | null
          debrief: Json | null
          difficulty: string
          hidden_patient: Json
          id: string
          specialty: string | null
          started_at: string
          status: string
          user_id: string
        }
        Insert: {
          completed_at?: string | null
          debrief?: Json | null
          difficulty: string
          hidden_patient: Json
          id?: string
          specialty?: string | null
          started_at?: string
          status?: string
          user_id: string
        }
        Update: {
          completed_at?: string | null
          debrief?: Json | null
          difficulty?: string
          hidden_patient?: Json
          id?: string
          specialty?: string | null
          started_at?: string
          status?: string
          user_id?: string
        }
        Relationships: []
      }
      analytics_events: {
        Row: {
          created_at: string
          duration_ms: number | null
          event_name: string
          id: number
          page_path: string | null
          properties: Json
          session_id: string | null
          user_id: string | null
        }
        Insert: {
          created_at?: string
          duration_ms?: number | null
          event_name: string
          id?: number
          page_path?: string | null
          properties?: Json
          session_id?: string | null
          user_id?: string | null
        }
        Update: {
          created_at?: string
          duration_ms?: number | null
          event_name?: string
          id?: number
          page_path?: string | null
          properties?: Json
          session_id?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      case_attempts: {
        Row: {
          accuracy_percent: number | null
          action_log: Json
          case_id: string
          completed_at: string | null
          complications: string[]
          consultant_feedback: string | null
          created_at: string
          diagnosis_correct: boolean | null
          diagnosis_submitted: string | null
          differential_submitted: string[]
          disposition: string | null
          evidence_map: Json
          findings_revealed: string[]
          grade: string | null
          id: string
          interview_transcript: Json
          investigations_ordered: string[]
          mode: string
          outcome: string | null
          score: number | null
          score_breakdown: Json
          stage_reached: string | null
          started_at: string
          status: string
          surgical_referral: Json | null
          time_used_minutes: number
          treatments_given: string[]
          updated_at: string
          user_id: string
          xp_awarded: number
        }
        Insert: {
          accuracy_percent?: number | null
          action_log?: Json
          case_id: string
          completed_at?: string | null
          complications?: string[]
          consultant_feedback?: string | null
          created_at?: string
          diagnosis_correct?: boolean | null
          diagnosis_submitted?: string | null
          differential_submitted?: string[]
          disposition?: string | null
          evidence_map?: Json
          findings_revealed?: string[]
          grade?: string | null
          id?: string
          interview_transcript?: Json
          investigations_ordered?: string[]
          mode?: string
          outcome?: string | null
          score?: number | null
          score_breakdown?: Json
          stage_reached?: string | null
          started_at?: string
          status?: string
          surgical_referral?: Json | null
          time_used_minutes?: number
          treatments_given?: string[]
          updated_at?: string
          user_id: string
          xp_awarded?: number
        }
        Update: {
          accuracy_percent?: number | null
          action_log?: Json
          case_id?: string
          completed_at?: string | null
          complications?: string[]
          consultant_feedback?: string | null
          created_at?: string
          diagnosis_correct?: boolean | null
          diagnosis_submitted?: string | null
          differential_submitted?: string[]
          disposition?: string | null
          evidence_map?: Json
          findings_revealed?: string[]
          grade?: string | null
          id?: string
          interview_transcript?: Json
          investigations_ordered?: string[]
          mode?: string
          outcome?: string | null
          score?: number | null
          score_breakdown?: Json
          stage_reached?: string | null
          started_at?: string
          status?: string
          surgical_referral?: Json | null
          time_used_minutes?: number
          treatments_given?: string[]
          updated_at?: string
          user_id?: string
          xp_awarded?: number
        }
        Relationships: []
      }
      case_bookmarks: {
        Row: {
          case_slug: string
          created_at: string
          id: string
          mode: string
          user_id: string
        }
        Insert: {
          case_slug: string
          created_at?: string
          id?: string
          mode: string
          user_id: string
        }
        Update: {
          case_slug?: string
          created_at?: string
          id?: string
          mode?: string
          user_id?: string
        }
        Relationships: []
      }
      case_dialogue_seed: {
        Row: {
          answer: string
          case_id: string
          created_at: string
          id: string
          question_pattern: string
          topic: string
        }
        Insert: {
          answer: string
          case_id: string
          created_at?: string
          id?: string
          question_pattern: string
          topic?: string
        }
        Update: {
          answer?: string
          case_id?: string
          created_at?: string
          id?: string
          question_pattern?: string
          topic?: string
        }
        Relationships: [
          {
            foreignKeyName: "case_dialogue_seed_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "cases"
            referencedColumns: ["id"]
          },
        ]
      }
      case_findings: {
        Row: {
          abnormal: boolean
          case_id: string
          created_at: string
          finding: string
          id: string
          region: string
          sort_order: number
        }
        Insert: {
          abnormal?: boolean
          case_id: string
          created_at?: string
          finding: string
          id?: string
          region: string
          sort_order?: number
        }
        Update: {
          abnormal?: boolean
          case_id?: string
          created_at?: string
          finding?: string
          id?: string
          region?: string
          sort_order?: number
        }
        Relationships: [
          {
            foreignKeyName: "case_findings_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "cases"
            referencedColumns: ["id"]
          },
        ]
      }
      case_investigations: {
        Row: {
          abnormal: boolean
          case_id: string
          category: string
          created_at: string
          id: string
          name: string
          relevance: string
          result: string
          sort_order: number
          turnaround_seconds: number
        }
        Insert: {
          abnormal?: boolean
          case_id: string
          category: string
          created_at?: string
          id?: string
          name: string
          relevance?: string
          result: string
          sort_order?: number
          turnaround_seconds?: number
        }
        Update: {
          abnormal?: boolean
          case_id?: string
          category?: string
          created_at?: string
          id?: string
          name?: string
          relevance?: string
          result?: string
          sort_order?: number
          turnaround_seconds?: number
        }
        Relationships: [
          {
            foreignKeyName: "case_investigations_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "cases"
            referencedColumns: ["id"]
          },
        ]
      }
      case_teaching_cards: {
        Row: {
          case_slug: string
          created_at: string
          diagnosis: string
          guideline_reference: string | null
          id: string
          mnemonic: string | null
          mode: string
          pathophysiology: string
          red_flags: string[]
          specialty: string | null
          updated_at: string
        }
        Insert: {
          case_slug: string
          created_at?: string
          diagnosis: string
          guideline_reference?: string | null
          id?: string
          mnemonic?: string | null
          mode: string
          pathophysiology: string
          red_flags?: string[]
          specialty?: string | null
          updated_at?: string
        }
        Update: {
          case_slug?: string
          created_at?: string
          diagnosis?: string
          guideline_reference?: string | null
          id?: string
          mnemonic?: string | null
          mode?: string
          pathophysiology?: string
          red_flags?: string[]
          specialty?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      cases: {
        Row: {
          age: number
          baseline_vitals: Json
          chief_complaint: string
          comorbidities: string[]
          correct_treatments: string[]
          created_at: string
          difficulty: Database["public"]["Enums"]["difficulty"]
          disease_id: string
          history_summary: string
          id: string
          mode_eligibility: Database["public"]["Enums"]["game_mode"][]
          patient_name: string
          portrait_seed: string
          red_herring_diagnoses: string[]
          risk_factors: string[]
          sex: string
          slug: string
          specialty: Database["public"]["Enums"]["specialty"]
          updated_at: string
          xp_reward: number
        }
        Insert: {
          age: number
          baseline_vitals: Json
          chief_complaint: string
          comorbidities?: string[]
          correct_treatments?: string[]
          created_at?: string
          difficulty: Database["public"]["Enums"]["difficulty"]
          disease_id: string
          history_summary: string
          id?: string
          mode_eligibility?: Database["public"]["Enums"]["game_mode"][]
          patient_name: string
          portrait_seed: string
          red_herring_diagnoses?: string[]
          risk_factors?: string[]
          sex: string
          slug: string
          specialty: Database["public"]["Enums"]["specialty"]
          updated_at?: string
          xp_reward?: number
        }
        Update: {
          age?: number
          baseline_vitals?: Json
          chief_complaint?: string
          comorbidities?: string[]
          correct_treatments?: string[]
          created_at?: string
          difficulty?: Database["public"]["Enums"]["difficulty"]
          disease_id?: string
          history_summary?: string
          id?: string
          mode_eligibility?: Database["public"]["Enums"]["game_mode"][]
          patient_name?: string
          portrait_seed?: string
          red_herring_diagnoses?: string[]
          risk_factors?: string[]
          sex?: string
          slug?: string
          specialty?: Database["public"]["Enums"]["specialty"]
          updated_at?: string
          xp_reward?: number
        }
        Relationships: [
          {
            foreignKeyName: "cases_disease_id_fkey"
            columns: ["disease_id"]
            isOneToOne: false
            referencedRelation: "diseases"
            referencedColumns: ["id"]
          },
        ]
      }
      competencies: {
        Row: {
          id: string
          level: number
          specialty: string
          updated_at: string
          user_id: string
          xp: number
        }
        Insert: {
          id?: string
          level?: number
          specialty: string
          updated_at?: string
          user_id: string
          xp?: number
        }
        Update: {
          id?: string
          level?: number
          specialty?: string
          updated_at?: string
          user_id?: string
          xp?: number
        }
        Relationships: []
      }
      conduct_events: {
        Row: {
          category: string
          created_at: string
          id: string
          message_excerpt: string | null
          reason: string | null
          severity: number
          surface: string
          user_id: string
        }
        Insert: {
          category: string
          created_at?: string
          id?: string
          message_excerpt?: string | null
          reason?: string | null
          severity: number
          surface: string
          user_id: string
        }
        Update: {
          category?: string
          created_at?: string
          id?: string
          message_excerpt?: string | null
          reason?: string | null
          severity?: number
          surface?: string
          user_id?: string
        }
        Relationships: []
      }
      diseases: {
        Row: {
          created_at: string
          icd10: string | null
          id: string
          name: string
          one_liner: string
          slug: string
          specialty: Database["public"]["Enums"]["specialty"]
          teaching_points: string[]
          updated_at: string
        }
        Insert: {
          created_at?: string
          icd10?: string | null
          id?: string
          name: string
          one_liner: string
          slug: string
          specialty: Database["public"]["Enums"]["specialty"]
          teaching_points?: string[]
          updated_at?: string
        }
        Update: {
          created_at?: string
          icd10?: string | null
          id?: string
          name?: string
          one_liner?: string
          slug?: string
          specialty?: Database["public"]["Enums"]["specialty"]
          teaching_points?: string[]
          updated_at?: string
        }
        Relationships: []
      }
      ed_cases: {
        Row: {
          age: number
          baseline_vitals: Json
          chief_complaint: string
          comorbidities: string[]
          correct_diagnosis: string | null
          correct_treatments: string[]
          created_at: string
          difficulty: string
          disease_id: string | null
          featured: boolean
          history_summary: string
          id: string
          patient_name: string
          portrait_seed: string
          progression: Json | null
          red_herring_diagnoses: string[]
          risk_factors: string[]
          sex: string
          slug: string
          specialty: string
          teaching_points: string[]
          updated_at: string
          xp_reward: number
        }
        Insert: {
          age: number
          baseline_vitals: Json
          chief_complaint: string
          comorbidities?: string[]
          correct_diagnosis?: string | null
          correct_treatments?: string[]
          created_at?: string
          difficulty: string
          disease_id?: string | null
          featured?: boolean
          history_summary: string
          id?: string
          patient_name: string
          portrait_seed: string
          progression?: Json | null
          red_herring_diagnoses?: string[]
          risk_factors?: string[]
          sex: string
          slug: string
          specialty: string
          teaching_points?: string[]
          updated_at?: string
          xp_reward?: number
        }
        Update: {
          age?: number
          baseline_vitals?: Json
          chief_complaint?: string
          comorbidities?: string[]
          correct_diagnosis?: string | null
          correct_treatments?: string[]
          created_at?: string
          difficulty?: string
          disease_id?: string | null
          featured?: boolean
          history_summary?: string
          id?: string
          patient_name?: string
          portrait_seed?: string
          progression?: Json | null
          red_herring_diagnoses?: string[]
          risk_factors?: string[]
          sex?: string
          slug?: string
          specialty?: string
          teaching_points?: string[]
          updated_at?: string
          xp_reward?: number
        }
        Relationships: [
          {
            foreignKeyName: "ed_cases_disease_id_fkey"
            columns: ["disease_id"]
            isOneToOne: false
            referencedRelation: "diseases"
            referencedColumns: ["id"]
          },
        ]
      }
      ed_dialogue: {
        Row: {
          case_id: string
          created_at: string
          id: string
          key: string
          prompt: string
          response: string
          sort_order: number
        }
        Insert: {
          case_id: string
          created_at?: string
          id?: string
          key: string
          prompt: string
          response: string
          sort_order?: number
        }
        Update: {
          case_id?: string
          created_at?: string
          id?: string
          key?: string
          prompt?: string
          response?: string
          sort_order?: number
        }
        Relationships: [
          {
            foreignKeyName: "ed_dialogue_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "ed_cases"
            referencedColumns: ["id"]
          },
        ]
      }
      ed_findings: {
        Row: {
          abnormal: boolean
          case_id: string
          created_at: string
          finding: string
          id: string
          region: string
          sort_order: number
        }
        Insert: {
          abnormal?: boolean
          case_id: string
          created_at?: string
          finding: string
          id?: string
          region: string
          sort_order?: number
        }
        Update: {
          abnormal?: boolean
          case_id?: string
          created_at?: string
          finding?: string
          id?: string
          region?: string
          sort_order?: number
        }
        Relationships: [
          {
            foreignKeyName: "ed_findings_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "ed_cases"
            referencedColumns: ["id"]
          },
        ]
      }
      ed_investigations: {
        Row: {
          abnormal: boolean
          case_id: string
          category: string
          created_at: string
          id: string
          name: string
          relevance: string
          result: string
          severity: string
          sort_order: number
          turnaround_seconds: number
        }
        Insert: {
          abnormal?: boolean
          case_id: string
          category: string
          created_at?: string
          id?: string
          name: string
          relevance?: string
          result: string
          severity?: string
          sort_order?: number
          turnaround_seconds?: number
        }
        Update: {
          abnormal?: boolean
          case_id?: string
          category?: string
          created_at?: string
          id?: string
          name?: string
          relevance?: string
          result?: string
          severity?: string
          sort_order?: number
          turnaround_seconds?: number
        }
        Relationships: [
          {
            foreignKeyName: "ed_investigations_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "ed_cases"
            referencedColumns: ["id"]
          },
        ]
      }
      endless_cases: {
        Row: {
          age: number
          baseline_vitals: Json
          chief_complaint: string
          comorbidities: string[]
          correct_diagnosis: string | null
          correct_treatments: string[]
          created_at: string
          difficulty: string
          disease_id: string | null
          featured: boolean
          history_summary: string
          id: string
          patient_name: string
          portrait_seed: string
          progression: Json | null
          red_herring_diagnoses: string[]
          risk_factors: string[]
          sex: string
          slug: string
          specialty: string
          teaching_points: string[]
          updated_at: string
          xp_reward: number
        }
        Insert: {
          age: number
          baseline_vitals: Json
          chief_complaint: string
          comorbidities?: string[]
          correct_diagnosis?: string | null
          correct_treatments?: string[]
          created_at?: string
          difficulty: string
          disease_id?: string | null
          featured?: boolean
          history_summary: string
          id?: string
          patient_name: string
          portrait_seed: string
          progression?: Json | null
          red_herring_diagnoses?: string[]
          risk_factors?: string[]
          sex: string
          slug: string
          specialty: string
          teaching_points?: string[]
          updated_at?: string
          xp_reward?: number
        }
        Update: {
          age?: number
          baseline_vitals?: Json
          chief_complaint?: string
          comorbidities?: string[]
          correct_diagnosis?: string | null
          correct_treatments?: string[]
          created_at?: string
          difficulty?: string
          disease_id?: string | null
          featured?: boolean
          history_summary?: string
          id?: string
          patient_name?: string
          portrait_seed?: string
          progression?: Json | null
          red_herring_diagnoses?: string[]
          risk_factors?: string[]
          sex?: string
          slug?: string
          specialty?: string
          teaching_points?: string[]
          updated_at?: string
          xp_reward?: number
        }
        Relationships: [
          {
            foreignKeyName: "endless_cases_disease_id_fkey"
            columns: ["disease_id"]
            isOneToOne: false
            referencedRelation: "diseases"
            referencedColumns: ["id"]
          },
        ]
      }
      endless_dialogue: {
        Row: {
          case_id: string
          created_at: string
          id: string
          key: string
          prompt: string
          response: string
          sort_order: number
        }
        Insert: {
          case_id: string
          created_at?: string
          id?: string
          key: string
          prompt: string
          response: string
          sort_order?: number
        }
        Update: {
          case_id?: string
          created_at?: string
          id?: string
          key?: string
          prompt?: string
          response?: string
          sort_order?: number
        }
        Relationships: [
          {
            foreignKeyName: "endless_dialogue_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "endless_cases"
            referencedColumns: ["id"]
          },
        ]
      }
      endless_findings: {
        Row: {
          abnormal: boolean
          case_id: string
          created_at: string
          finding: string
          id: string
          region: string
          sort_order: number
        }
        Insert: {
          abnormal?: boolean
          case_id: string
          created_at?: string
          finding: string
          id?: string
          region: string
          sort_order?: number
        }
        Update: {
          abnormal?: boolean
          case_id?: string
          created_at?: string
          finding?: string
          id?: string
          region?: string
          sort_order?: number
        }
        Relationships: [
          {
            foreignKeyName: "endless_findings_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "endless_cases"
            referencedColumns: ["id"]
          },
        ]
      }
      endless_investigations: {
        Row: {
          abnormal: boolean
          case_id: string
          category: string
          created_at: string
          id: string
          name: string
          relevance: string
          result: string
          severity: string
          sort_order: number
          turnaround_seconds: number
        }
        Insert: {
          abnormal?: boolean
          case_id: string
          category: string
          created_at?: string
          id?: string
          name: string
          relevance?: string
          result: string
          severity?: string
          sort_order?: number
          turnaround_seconds?: number
        }
        Update: {
          abnormal?: boolean
          case_id?: string
          category?: string
          created_at?: string
          id?: string
          name?: string
          relevance?: string
          result?: string
          severity?: string
          sort_order?: number
          turnaround_seconds?: number
        }
        Relationships: [
          {
            foreignKeyName: "endless_investigations_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "endless_cases"
            referencedColumns: ["id"]
          },
        ]
      }
      exam_findings_catalog: {
        Row: {
          duration_minutes: number
          slug: string
          sort_order: number
          sub_exam: string
          system: string
          technique: string
        }
        Insert: {
          duration_minutes?: number
          slug: string
          sort_order?: number
          sub_exam: string
          system: string
          technique: string
        }
        Update: {
          duration_minutes?: number
          slug?: string
          sort_order?: number
          sub_exam?: string
          system?: string
          technique?: string
        }
        Relationships: []
      }
      feedback: {
        Row: {
          app_version: string | null
          category: string
          created_at: string
          email: string | null
          id: string
          message: string
          metadata: Json
          os: string | null
          page_path: string | null
          screen_size: string | null
          user_agent: string | null
          user_id: string | null
        }
        Insert: {
          app_version?: string | null
          category: string
          created_at?: string
          email?: string | null
          id?: string
          message: string
          metadata?: Json
          os?: string | null
          page_path?: string | null
          screen_size?: string | null
          user_agent?: string | null
          user_id?: string | null
        }
        Update: {
          app_version?: string | null
          category?: string
          created_at?: string
          email?: string | null
          id?: string
          message?: string
          metadata?: Json
          os?: string | null
          page_path?: string | null
          screen_size?: string | null
          user_agent?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      investigations_catalog: {
        Row: {
          category: string
          cost_inr: number
          created_at: string
          description: string
          est_minutes: number
          name: string
          reference_range: string | null
          slug: string
          unit: string | null
        }
        Insert: {
          category: string
          cost_inr?: number
          created_at?: string
          description: string
          est_minutes?: number
          name: string
          reference_range?: string | null
          slug: string
          unit?: string | null
        }
        Update: {
          category?: string
          cost_inr?: number
          created_at?: string
          description?: string
          est_minutes?: number
          name?: string
          reference_range?: string | null
          slug?: string
          unit?: string | null
        }
        Relationships: []
      }
      night_cases: {
        Row: {
          age: number
          baseline_vitals: Json
          chief_complaint: string
          comorbidities: string[]
          correct_diagnosis: string | null
          correct_treatments: string[]
          created_at: string
          difficulty: string
          disease_id: string | null
          featured: boolean
          history_summary: string
          id: string
          patient_name: string
          portrait_seed: string
          progression: Json | null
          red_herring_diagnoses: string[]
          risk_factors: string[]
          sex: string
          slug: string
          specialty: string
          teaching_points: string[]
          updated_at: string
          xp_reward: number
        }
        Insert: {
          age: number
          baseline_vitals: Json
          chief_complaint: string
          comorbidities?: string[]
          correct_diagnosis?: string | null
          correct_treatments?: string[]
          created_at?: string
          difficulty: string
          disease_id?: string | null
          featured?: boolean
          history_summary: string
          id?: string
          patient_name: string
          portrait_seed: string
          progression?: Json | null
          red_herring_diagnoses?: string[]
          risk_factors?: string[]
          sex: string
          slug: string
          specialty: string
          teaching_points?: string[]
          updated_at?: string
          xp_reward?: number
        }
        Update: {
          age?: number
          baseline_vitals?: Json
          chief_complaint?: string
          comorbidities?: string[]
          correct_diagnosis?: string | null
          correct_treatments?: string[]
          created_at?: string
          difficulty?: string
          disease_id?: string | null
          featured?: boolean
          history_summary?: string
          id?: string
          patient_name?: string
          portrait_seed?: string
          progression?: Json | null
          red_herring_diagnoses?: string[]
          risk_factors?: string[]
          sex?: string
          slug?: string
          specialty?: string
          teaching_points?: string[]
          updated_at?: string
          xp_reward?: number
        }
        Relationships: [
          {
            foreignKeyName: "night_cases_disease_id_fkey"
            columns: ["disease_id"]
            isOneToOne: false
            referencedRelation: "diseases"
            referencedColumns: ["id"]
          },
        ]
      }
      night_dialogue: {
        Row: {
          case_id: string
          created_at: string
          id: string
          key: string
          prompt: string
          response: string
          sort_order: number
        }
        Insert: {
          case_id: string
          created_at?: string
          id?: string
          key: string
          prompt: string
          response: string
          sort_order?: number
        }
        Update: {
          case_id?: string
          created_at?: string
          id?: string
          key?: string
          prompt?: string
          response?: string
          sort_order?: number
        }
        Relationships: [
          {
            foreignKeyName: "night_dialogue_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "night_cases"
            referencedColumns: ["id"]
          },
        ]
      }
      night_findings: {
        Row: {
          abnormal: boolean
          case_id: string
          created_at: string
          finding: string
          id: string
          region: string
          sort_order: number
        }
        Insert: {
          abnormal?: boolean
          case_id: string
          created_at?: string
          finding: string
          id?: string
          region: string
          sort_order?: number
        }
        Update: {
          abnormal?: boolean
          case_id?: string
          created_at?: string
          finding?: string
          id?: string
          region?: string
          sort_order?: number
        }
        Relationships: [
          {
            foreignKeyName: "night_findings_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "night_cases"
            referencedColumns: ["id"]
          },
        ]
      }
      night_investigations: {
        Row: {
          abnormal: boolean
          case_id: string
          category: string
          created_at: string
          id: string
          name: string
          relevance: string
          result: string
          severity: string
          sort_order: number
          turnaround_seconds: number
        }
        Insert: {
          abnormal?: boolean
          case_id: string
          category: string
          created_at?: string
          id?: string
          name: string
          relevance?: string
          result: string
          severity?: string
          sort_order?: number
          turnaround_seconds?: number
        }
        Update: {
          abnormal?: boolean
          case_id?: string
          category?: string
          created_at?: string
          id?: string
          name?: string
          relevance?: string
          result?: string
          severity?: string
          sort_order?: number
          turnaround_seconds?: number
        }
        Relationships: [
          {
            foreignKeyName: "night_investigations_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "night_cases"
            referencedColumns: ["id"]
          },
        ]
      }
      procedure_attempts: {
        Row: {
          complications: string[]
          created_at: string
          critical_fails: string[]
          grade: string | null
          id: string
          max_score: number
          outcome: string
          procedure_id: string
          score: number
          steps_log: Json
          time_taken_seconds: number
          updated_at: string
          user_id: string
        }
        Insert: {
          complications?: string[]
          created_at?: string
          critical_fails?: string[]
          grade?: string | null
          id?: string
          max_score?: number
          outcome?: string
          procedure_id: string
          score?: number
          steps_log?: Json
          time_taken_seconds?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          complications?: string[]
          created_at?: string
          critical_fails?: string[]
          grade?: string | null
          id?: string
          max_score?: number
          outcome?: string
          procedure_id?: string
          score?: number
          steps_log?: Json
          time_taken_seconds?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          created_at: string
          display_name: string | null
          email: string | null
          id: string
          is_guest: boolean
          rank: Database["public"]["Enums"]["player_rank"]
          tutorial_seen_at: string | null
          unlocked_modes: Database["public"]["Enums"]["game_mode"][]
          updated_at: string
          xp: number
          year_of_study: number | null
        }
        Insert: {
          created_at?: string
          display_name?: string | null
          email?: string | null
          id: string
          is_guest?: boolean
          rank?: Database["public"]["Enums"]["player_rank"]
          tutorial_seen_at?: string | null
          unlocked_modes?: Database["public"]["Enums"]["game_mode"][]
          updated_at?: string
          xp?: number
          year_of_study?: number | null
        }
        Update: {
          created_at?: string
          display_name?: string | null
          email?: string | null
          id?: string
          is_guest?: boolean
          rank?: Database["public"]["Enums"]["player_rank"]
          tutorial_seen_at?: string | null
          unlocked_modes?: Database["public"]["Enums"]["game_mode"][]
          updated_at?: string
          xp?: number
          year_of_study?: number | null
        }
        Relationships: []
      }
      user_conduct: {
        Row: {
          ban_expires_at: string | null
          ban_reason: string | null
          banned_at: string | null
          created_at: string
          last_violation_at: string | null
          lifetime_strikes: number
          status: string
          strike_count: number
          updated_at: string
          user_id: string
        }
        Insert: {
          ban_expires_at?: string | null
          ban_reason?: string | null
          banned_at?: string | null
          created_at?: string
          last_violation_at?: string | null
          lifetime_strikes?: number
          status?: string
          strike_count?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          ban_expires_at?: string | null
          ban_reason?: string | null
          banned_at?: string | null
          created_at?: string
          last_violation_at?: string | null
          lifetime_strikes?: number
          status?: string
          strike_count?: number
          updated_at?: string
          user_id?: string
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
      user_stats: {
        Row: {
          cases_completed: number
          cases_correct: number
          endless_best_streak: number
          endless_best_xp: number
          patients_lost: number
          patients_saved: number
          total_play_minutes: number
          updated_at: string
          user_id: string
        }
        Insert: {
          cases_completed?: number
          cases_correct?: number
          endless_best_streak?: number
          endless_best_xp?: number
          patients_lost?: number
          patients_saved?: number
          total_play_minutes?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          cases_completed?: number
          cases_correct?: number
          endless_best_streak?: number
          endless_best_xp?: number
          patients_lost?: number
          patients_saved?: number
          total_play_minutes?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      ward_cases: {
        Row: {
          age: number
          baseline_vitals: Json
          chief_complaint: string
          comorbidities: string[]
          correct_diagnosis: string | null
          correct_treatments: string[]
          created_at: string
          difficulty: string
          disease_id: string | null
          featured: boolean
          history_summary: string
          id: string
          patient_name: string
          portrait_seed: string
          progression: Json | null
          red_herring_diagnoses: string[]
          risk_factors: string[]
          sex: string
          slug: string
          specialty: string
          teaching_points: string[]
          updated_at: string
          xp_reward: number
        }
        Insert: {
          age: number
          baseline_vitals: Json
          chief_complaint: string
          comorbidities?: string[]
          correct_diagnosis?: string | null
          correct_treatments?: string[]
          created_at?: string
          difficulty: string
          disease_id?: string | null
          featured?: boolean
          history_summary: string
          id?: string
          patient_name: string
          portrait_seed: string
          progression?: Json | null
          red_herring_diagnoses?: string[]
          risk_factors?: string[]
          sex: string
          slug: string
          specialty: string
          teaching_points?: string[]
          updated_at?: string
          xp_reward?: number
        }
        Update: {
          age?: number
          baseline_vitals?: Json
          chief_complaint?: string
          comorbidities?: string[]
          correct_diagnosis?: string | null
          correct_treatments?: string[]
          created_at?: string
          difficulty?: string
          disease_id?: string | null
          featured?: boolean
          history_summary?: string
          id?: string
          patient_name?: string
          portrait_seed?: string
          progression?: Json | null
          red_herring_diagnoses?: string[]
          risk_factors?: string[]
          sex?: string
          slug?: string
          specialty?: string
          teaching_points?: string[]
          updated_at?: string
          xp_reward?: number
        }
        Relationships: [
          {
            foreignKeyName: "ward_cases_disease_id_fkey"
            columns: ["disease_id"]
            isOneToOne: false
            referencedRelation: "diseases"
            referencedColumns: ["id"]
          },
        ]
      }
      ward_dialogue: {
        Row: {
          case_id: string
          created_at: string
          id: string
          key: string
          prompt: string
          response: string
          sort_order: number
        }
        Insert: {
          case_id: string
          created_at?: string
          id?: string
          key: string
          prompt: string
          response: string
          sort_order?: number
        }
        Update: {
          case_id?: string
          created_at?: string
          id?: string
          key?: string
          prompt?: string
          response?: string
          sort_order?: number
        }
        Relationships: [
          {
            foreignKeyName: "ward_dialogue_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "ward_cases"
            referencedColumns: ["id"]
          },
        ]
      }
      ward_findings: {
        Row: {
          abnormal: boolean
          case_id: string
          created_at: string
          finding: string
          id: string
          region: string
          sort_order: number
        }
        Insert: {
          abnormal?: boolean
          case_id: string
          created_at?: string
          finding: string
          id?: string
          region: string
          sort_order?: number
        }
        Update: {
          abnormal?: boolean
          case_id?: string
          created_at?: string
          finding?: string
          id?: string
          region?: string
          sort_order?: number
        }
        Relationships: [
          {
            foreignKeyName: "ward_findings_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "ward_cases"
            referencedColumns: ["id"]
          },
        ]
      }
      ward_investigations: {
        Row: {
          abnormal: boolean
          case_id: string
          category: string
          created_at: string
          id: string
          name: string
          relevance: string
          result: string
          severity: string
          sort_order: number
          turnaround_seconds: number
        }
        Insert: {
          abnormal?: boolean
          case_id: string
          category: string
          created_at?: string
          id?: string
          name: string
          relevance?: string
          result: string
          severity?: string
          sort_order?: number
          turnaround_seconds?: number
        }
        Update: {
          abnormal?: boolean
          case_id?: string
          category?: string
          created_at?: string
          id?: string
          name?: string
          relevance?: string
          result?: string
          severity?: string
          sort_order?: number
          turnaround_seconds?: number
        }
        Relationships: [
          {
            foreignKeyName: "ward_investigations_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "ward_cases"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      complete_case_attempt: {
        Args: {
          _accuracy: number
          _action_log?: Json
          _attempt_id: string
          _complications?: string[]
          _correct: boolean
          _diagnosis: string
          _differential: string[]
          _disposition?: string
          _evidence_map?: Json
          _feedback: string
          _findings: string[]
          _grade?: string
          _investigations: string[]
          _outcome?: string
          _score: number
          _score_breakdown?: Json
          _specialty: string
          _stage_reached?: string
          _surgical_referral?: Json
          _time_used_minutes?: number
          _transcript: Json
          _treatments: string[]
          _xp: number
        }
        Returns: undefined
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
    }
    Enums: {
      app_role: "admin" | "moderator" | "user"
      difficulty: "easy" | "moderate" | "hard" | "expert"
      game_mode:
        | "student_ward"
        | "emergency_department"
        | "night_shift"
        | "endless_shift"
      player_rank:
        | "medical_student"
        | "intern"
        | "junior_resident"
        | "senior_resident"
        | "consultant"
      specialty:
        | "cardiology"
        | "respiratory"
        | "gastrointestinal"
        | "neurology"
        | "endocrinology"
        | "general"
        | "emergency"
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
      app_role: ["admin", "moderator", "user"],
      difficulty: ["easy", "moderate", "hard", "expert"],
      game_mode: [
        "student_ward",
        "emergency_department",
        "night_shift",
        "endless_shift",
      ],
      player_rank: [
        "medical_student",
        "intern",
        "junior_resident",
        "senior_resident",
        "consultant",
      ],
      specialty: [
        "cardiology",
        "respiratory",
        "gastrointestinal",
        "neurology",
        "endocrinology",
        "general",
        "emergency",
      ],
    },
  },
} as const
