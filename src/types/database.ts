/**
 * Database types for the Phase 1 schema.
 * Hand-written to match supabase/migrations; regenerate once a project is linked:
 *   npm run db:types
 */
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  __InternalSupabase: { PostgrestVersion: "13" };
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          full_name: string;
          phone: string | null;
          avatar_path: string | null;
          timezone: string;
          status: Database["public"]["Enums"]["profile_status"];
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          full_name?: string;
          phone?: string | null;
          avatar_path?: string | null;
          timezone?: string;
          status?: Database["public"]["Enums"]["profile_status"];
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          full_name?: string;
          phone?: string | null;
          avatar_path?: string | null;
          timezone?: string;
          status?: Database["public"]["Enums"]["profile_status"];
          updated_at?: string;
        };
        Relationships: [];
      };
      user_roles: {
        Row: {
          id: string;
          user_id: string;
          role: Database["public"]["Enums"]["app_role"];
          assigned_by: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          role: Database["public"]["Enums"]["app_role"];
          assigned_by?: string | null;
          created_at?: string;
        };
        Update: {
          role?: Database["public"]["Enums"]["app_role"];
          assigned_by?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "user_roles_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      categories: {
        Row: {
          id: string;
          name: string;
          slug: string;
          description: string | null;
          image_path: string | null;
          sort_order: number;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          slug: string;
          description?: string | null;
          image_path?: string | null;
          sort_order?: number;
          is_active?: boolean;
        };
        Update: {
          name?: string;
          slug?: string;
          description?: string | null;
          image_path?: string | null;
          sort_order?: number;
          is_active?: boolean;
        };
        Relationships: [];
      };
      courses: {
        Row: {
          id: string;
          category_id: string;
          title: string;
          slug: string;
          short_description: string;
          description: string;
          outcomes: string[];
          prerequisites: string[];
          faq: Json;
          level: Database["public"]["Enums"]["course_level"];
          format: Database["public"]["Enums"]["course_format"];
          language: string;
          thumbnail_path: string | null;
          preview_video_id: string | null;
          status: Database["public"]["Enums"]["course_status"];
          visibility: Database["public"]["Enums"]["course_visibility"];
          duration_minutes: number | null;
          published_at: string | null;
          created_by: string | null;
          created_at: string;
          updated_at: string;
          search: unknown;
        };
        Insert: {
          id?: string;
          category_id: string;
          title: string;
          slug: string;
          short_description?: string;
          description?: string;
          outcomes?: string[];
          prerequisites?: string[];
          faq?: Json;
          level?: Database["public"]["Enums"]["course_level"];
          format?: Database["public"]["Enums"]["course_format"];
          language?: string;
          thumbnail_path?: string | null;
          preview_video_id?: string | null;
          status?: Database["public"]["Enums"]["course_status"];
          visibility?: Database["public"]["Enums"]["course_visibility"];
          duration_minutes?: number | null;
          published_at?: string | null;
          created_by?: string | null;
        };
        Update: Partial<Database["public"]["Tables"]["courses"]["Insert"]>;
        Relationships: [
          {
            foreignKeyName: "courses_category_id_fkey";
            columns: ["category_id"];
            isOneToOne: false;
            referencedRelation: "categories";
            referencedColumns: ["id"];
          },
        ];
      };
      course_instructors: {
        Row: { course_id: string; instructor_id: string; sort_order: number; created_at: string };
        Insert: { course_id: string; instructor_id: string; sort_order?: number };
        Update: { sort_order?: number };
        Relationships: [
          {
            foreignKeyName: "course_instructors_course_id_fkey";
            columns: ["course_id"];
            isOneToOne: false;
            referencedRelation: "courses";
            referencedColumns: ["id"];
          },
        ];
      };
      course_pricing: {
        Row: {
          id: string;
          course_id: string;
          price_minor: number;
          sale_price_minor: number | null;
          currency: string;
          access_type: Database["public"]["Enums"]["access_type"];
          validity_days: number | null;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          course_id: string;
          price_minor: number;
          sale_price_minor?: number | null;
          currency?: string;
          access_type?: Database["public"]["Enums"]["access_type"];
          validity_days?: number | null;
          is_active?: boolean;
        };
        Update: Partial<Database["public"]["Tables"]["course_pricing"]["Insert"]>;
        Relationships: [
          {
            foreignKeyName: "course_pricing_course_id_fkey";
            columns: ["course_id"];
            isOneToOne: false;
            referencedRelation: "courses";
            referencedColumns: ["id"];
          },
        ];
      };
      course_sections: {
        Row: {
          id: string;
          course_id: string;
          title: string;
          description: string | null;
          sort_order: number;
          is_published: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          course_id: string;
          title: string;
          description?: string | null;
          sort_order?: number;
          is_published?: boolean;
        };
        Update: Partial<Database["public"]["Tables"]["course_sections"]["Insert"]>;
        Relationships: [
          {
            foreignKeyName: "course_sections_course_id_fkey";
            columns: ["course_id"];
            isOneToOne: false;
            referencedRelation: "courses";
            referencedColumns: ["id"];
          },
        ];
      };
      lessons: {
        Row: {
          id: string;
          section_id: string;
          title: string;
          lesson_type: Database["public"]["Enums"]["lesson_type"];
          content_json: Json;
          video_provider: string | null;
          video_asset_id: string | null;
          duration_seconds: number | null;
          is_preview: boolean;
          is_required: boolean;
          sort_order: number;
          status: Database["public"]["Enums"]["lesson_status"];
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          section_id: string;
          title: string;
          lesson_type?: Database["public"]["Enums"]["lesson_type"];
          content_json?: Json;
          video_provider?: string | null;
          video_asset_id?: string | null;
          duration_seconds?: number | null;
          is_preview?: boolean;
          is_required?: boolean;
          sort_order?: number;
          status?: Database["public"]["Enums"]["lesson_status"];
        };
        Update: Partial<Database["public"]["Tables"]["lessons"]["Insert"]>;
        Relationships: [
          {
            foreignKeyName: "lessons_section_id_fkey";
            columns: ["section_id"];
            isOneToOne: false;
            referencedRelation: "course_sections";
            referencedColumns: ["id"];
          },
        ];
      };
      lesson_resources: {
        Row: {
          id: string;
          lesson_id: string;
          title: string;
          storage_path: string | null;
          external_url: string | null;
          file_size: number | null;
          mime_type: string | null;
          is_downloadable: boolean;
          sort_order: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          lesson_id: string;
          title: string;
          storage_path?: string | null;
          external_url?: string | null;
          file_size?: number | null;
          mime_type?: string | null;
          is_downloadable?: boolean;
          sort_order?: number;
        };
        Update: Partial<Database["public"]["Tables"]["lesson_resources"]["Insert"]>;
        Relationships: [
          {
            foreignKeyName: "lesson_resources_lesson_id_fkey";
            columns: ["lesson_id"];
            isOneToOne: false;
            referencedRelation: "lessons";
            referencedColumns: ["id"];
          },
        ];
      };
      enrollments: {
        Row: {
          id: string;
          student_id: string;
          course_id: string;
          order_item_id: string | null;
          status: Database["public"]["Enums"]["enrollment_status"];
          source: "purchase" | "free" | "grant";
          enrolled_at: string;
          expires_at: string | null;
          granted_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          student_id: string;
          course_id: string;
          order_item_id?: string | null;
          status?: Database["public"]["Enums"]["enrollment_status"];
          source?: "purchase" | "free" | "grant";
          enrolled_at?: string;
          expires_at?: string | null;
          granted_by?: string | null;
        };
        Update: Partial<Database["public"]["Tables"]["enrollments"]["Insert"]>;
        Relationships: [
          {
            foreignKeyName: "enrollments_course_id_fkey";
            columns: ["course_id"];
            isOneToOne: false;
            referencedRelation: "courses";
            referencedColumns: ["id"];
          },
        ];
      };
      lesson_progress: {
        Row: {
          id: string;
          student_id: string;
          lesson_id: string;
          status: Database["public"]["Enums"]["progress_status"];
          last_position_seconds: number;
          started_at: string;
          completed_at: string | null;
          updated_at: string;
        };
        Insert: {
          lesson_id: string;
          status?: Database["public"]["Enums"]["progress_status"];
          last_position_seconds?: number;
          completed_at?: string | null;
        };
        Update: {
          status?: Database["public"]["Enums"]["progress_status"];
          last_position_seconds?: number;
          completed_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "lesson_progress_lesson_id_fkey";
            columns: ["lesson_id"];
            isOneToOne: false;
            referencedRelation: "lessons";
            referencedColumns: ["id"];
          },
        ];
      };
      bookmarks: {
        Row: { id: string; student_id: string; lesson_id: string; created_at: string };
        Insert: { lesson_id: string };
        Update: Record<string, never>;
        Relationships: [
          {
            foreignKeyName: "bookmarks_lesson_id_fkey";
            columns: ["lesson_id"];
            isOneToOne: false;
            referencedRelation: "lessons";
            referencedColumns: ["id"];
          },
        ];
      };
      student_notes: {
        Row: { id: string; student_id: string; lesson_id: string; note_body: string; created_at: string; updated_at: string };
        Insert: { lesson_id: string; note_body?: string };
        Update: { note_body?: string };
        Relationships: [
          {
            foreignKeyName: "student_notes_lesson_id_fkey";
            columns: ["lesson_id"];
            isOneToOne: false;
            referencedRelation: "lessons";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: {
      course_catalog: {
        Row: {
          id: string;
          slug: string;
          title: string;
          short_description: string;
          level: Database["public"]["Enums"]["course_level"];
          format: Database["public"]["Enums"]["course_format"];
          language: string;
          thumbnail_path: string | null;
          duration_minutes: number | null;
          published_at: string | null;
          search: unknown;
          category_id: string;
          category_slug: string;
          category_name: string;
          pricing_id: string | null;
          price_minor: number | null;
          sale_price_minor: number | null;
          effective_price_minor: number | null;
          currency: string | null;
          lesson_count: number;
        };
        Relationships: [];
      };
    };
    Functions: {
      has_role: { Args: { _role: Database["public"]["Enums"]["app_role"] }; Returns: boolean };
      is_admin: { Args: Record<PropertyKey, never>; Returns: boolean };
      is_course_published: { Args: { _course_id: string }; Returns: boolean };
      is_course_instructor: { Args: { _course_id: string }; Returns: boolean };
      has_active_enrollment: { Args: { _course_id: string }; Returns: boolean };
      can_access_lesson: { Args: { _lesson_id: string }; Returns: boolean };
      get_lesson_content: {
        Args: { _lesson_id: string };
        Returns: {
          lesson_id: string;
          course_id: string;
          title: string;
          lesson_type: Database["public"]["Enums"]["lesson_type"];
          content_json: Json;
          video_provider: string | null;
          video_asset_id: string | null;
          duration_seconds: number | null;
          is_preview: boolean;
        }[];
      };
      get_course_curriculum: {
        Args: { _course_id: string };
        Returns: {
          section_id: string;
          section_title: string;
          section_order: number;
          lesson_id: string;
          lesson_title: string;
          lesson_type: Database["public"]["Enums"]["lesson_type"];
          lesson_order: number;
          duration_seconds: number | null;
          is_preview: boolean;
          is_required: boolean;
          can_access: boolean;
        }[];
      };
      get_course_instructors: {
        Args: { _course_ids: string[] };
        Returns: {
          course_id: string;
          instructor_id: string;
          full_name: string;
          avatar_path: string | null;
          sort_order: number;
        }[];
      };
    };
    Enums: {
      app_role: "student" | "teacher" | "admin" | "super_admin";
      profile_status: "active" | "deactivated";
      course_level: "beginner" | "intermediate" | "professional";
      course_format: "self_paced" | "live" | "hybrid";
      course_status: "draft" | "in_review" | "published" | "archived";
      course_visibility: "public" | "unlisted" | "private";
      lesson_type: "video" | "article" | "resource" | "quiz" | "assignment" | "live_class" | "embed";
      lesson_status: "draft" | "published";
      access_type: "lifetime" | "fixed_validity";
      enrollment_status: "active" | "expired" | "revoked" | "refunded";
      progress_status: "in_progress" | "completed";
    };
    CompositeTypes: { [_ in never]: never };
  };
};

export type Enums<T extends keyof Database["public"]["Enums"]> = Database["public"]["Enums"][T];

export type Tables<T extends keyof Database["public"]["Tables"]> =
  Database["public"]["Tables"][T]["Row"];
