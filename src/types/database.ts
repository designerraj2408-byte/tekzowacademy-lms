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
          headline: string;
          bio: string;
          expertise: string[];
          years_experience: number | null;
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
          headline?: string;
          bio?: string;
          expertise?: string[];
          years_experience?: number | null;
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
          skills: string[];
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
          skills?: string[];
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
          {
            foreignKeyName: "course_instructors_instructor_id_fkey";
            columns: ["instructor_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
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
          watched_seconds: number;
          max_position_seconds: number;
          video_duration_seconds: number | null;
          last_heartbeat_at: string | null;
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
      site_settings: {
        Row: { key: string; value: Json; is_public: boolean; updated_at: string; updated_by: string | null };
        Insert: never;
        Update: never;
        Relationships: [];
      };
      contact_messages: {
        Row: { id: string; name: string; email: string; phone: string | null; subject: string; message: string; status: "new" | "read" | "closed"; created_at: string };
        Insert: { name: string; email: string; phone?: string | null; subject?: string; message: string };
        Update: { status?: "new" | "read" | "closed" };
        Relationships: [];
      };
      coupons: {
        Row: {
          id: string; code: string; description: string; discount_type: "percent" | "fixed"; discount_value: number; max_discount_minor: number | null;
          min_order_minor: number; course_id: string | null; starts_at: string | null; ends_at: string | null; max_redemptions: number | null;
          per_user_limit: number; is_active: boolean; created_by: string | null; created_at: string; updated_at: string;
        };
        Insert: {
          code: string; description?: string; discount_type: "percent" | "fixed"; discount_value: number; max_discount_minor?: number | null;
          min_order_minor?: number; course_id?: string | null; starts_at?: string | null; ends_at?: string | null; max_redemptions?: number | null;
          per_user_limit?: number; is_active?: boolean;
        };
        Update: Partial<Database["public"]["Tables"]["coupons"]["Insert"]>;
        Relationships: [{ foreignKeyName: "coupons_course_id_fkey"; columns: ["course_id"]; isOneToOne: false; referencedRelation: "courses"; referencedColumns: ["id"] }];
      };
      orders: {
        Row: {
          id: string; order_number: string; student_id: string;
          status: "created" | "paid" | "failed" | "cancelled" | "refunded" | "partially_refunded";
          currency: string; subtotal_minor: number; discount_minor: number; total_minor: number; coupon_id: string | null;
          provider: "razorpay" | "free"; provider_order_id: string | null; paid_at: string | null; created_at: string; updated_at: string;
        };
        Insert: never;
        Update: { provider_order_id?: string | null; status?: Database["public"]["Tables"]["orders"]["Row"]["status"] };
        Relationships: [{ foreignKeyName: "orders_student_id_fkey"; columns: ["student_id"]; isOneToOne: false; referencedRelation: "profiles"; referencedColumns: ["id"] }, { foreignKeyName: "orders_coupon_id_fkey"; columns: ["coupon_id"]; isOneToOne: false; referencedRelation: "coupons"; referencedColumns: ["id"] }];
      };
      order_items: {
        Row: { id: string; order_id: string; course_id: string; title: string; unit_price_minor: number; access_type: Database["public"]["Enums"]["access_type"]; validity_days: number | null };
        Insert: never;
        Update: never;
        Relationships: [{ foreignKeyName: "order_items_order_id_fkey"; columns: ["order_id"]; isOneToOne: false; referencedRelation: "orders"; referencedColumns: ["id"] }, { foreignKeyName: "order_items_course_id_fkey"; columns: ["course_id"]; isOneToOne: false; referencedRelation: "courses"; referencedColumns: ["id"] }];
      };
      payments: {
        Row: { id: string; order_id: string; provider: string; provider_payment_id: string | null; status: "captured" | "failed"; amount_minor: number; method: string | null; created_at: string };
        Insert: never;
        Update: never;
        Relationships: [{ foreignKeyName: "payments_order_id_fkey"; columns: ["order_id"]; isOneToOne: false; referencedRelation: "orders"; referencedColumns: ["id"] }];
      };
      refunds: {
        Row: { id: string; order_id: string; amount_minor: number; reason: string; revoke_access: boolean; provider_refund_id: string | null; status: string; created_by: string | null; created_at: string };
        Insert: never;
        Update: never;
        Relationships: [{ foreignKeyName: "refunds_order_id_fkey"; columns: ["order_id"]; isOneToOne: false; referencedRelation: "orders"; referencedColumns: ["id"] }];
      };
      payment_webhook_events: {
        Row: { event_id: string; event: string; received_at: string };
        Insert: { event_id: string; event: string };
        Update: never;
        Relationships: [];
      };
      certificates: {
        Row: { id: string; serial: string; student_id: string; course_id: string; student_name: string; course_title: string; issued_at: string; revoked_at: string | null };
        Insert: never;
        Update: never;
        Relationships: [{ foreignKeyName: "certificates_course_id_fkey"; columns: ["course_id"]; isOneToOne: false; referencedRelation: "courses"; referencedColumns: ["id"] }, { foreignKeyName: "certificates_student_id_fkey"; columns: ["student_id"]; isOneToOne: false; referencedRelation: "profiles"; referencedColumns: ["id"] }];
      };
      course_ratings: {
        Row: { id: string; course_id: string; student_id: string; rating: number; body: string; is_hidden: boolean; created_at: string; updated_at: string };
        Insert: { course_id: string; rating: number; body?: string };
        Update: { rating?: number; body?: string; is_hidden?: boolean };
        Relationships: [{ foreignKeyName: "course_ratings_course_id_fkey"; columns: ["course_id"]; isOneToOne: false; referencedRelation: "courses"; referencedColumns: ["id"] }, { foreignKeyName: "course_ratings_student_id_fkey"; columns: ["student_id"]; isOneToOne: false; referencedRelation: "profiles"; referencedColumns: ["id"] }];
      };
      lesson_comments: {
        Row: { id: string; lesson_id: string; author_id: string; parent_id: string | null; body: string; created_at: string };
        Insert: { lesson_id: string; parent_id?: string | null; body: string };
        Update: never;
        Relationships: [];
      };
      support_tickets: {
        Row: { id: string; ticket_number: number; user_id: string; subject: string; category: "general" | "course" | "payment" | "technical" | "certificate"; status: "open" | "answered" | "closed"; created_at: string; updated_at: string };
        Insert: { subject: string; category?: Database["public"]["Tables"]["support_tickets"]["Row"]["category"] };
        Update: { status?: "open" | "answered" | "closed" };
        Relationships: [{ foreignKeyName: "support_tickets_user_id_fkey"; columns: ["user_id"]; isOneToOne: false; referencedRelation: "profiles"; referencedColumns: ["id"] }];
      };
      support_messages: {
        Row: { id: string; ticket_id: string; author_id: string; body: string; is_staff: boolean; created_at: string };
        Insert: { ticket_id: string; body: string };
        Update: never;
        Relationships: [{ foreignKeyName: "support_messages_ticket_id_fkey"; columns: ["ticket_id"]; isOneToOne: false; referencedRelation: "support_tickets"; referencedColumns: ["id"] }, { foreignKeyName: "support_messages_author_id_fkey"; columns: ["author_id"]; isOneToOne: false; referencedRelation: "profiles"; referencedColumns: ["id"] }];
      };
      audit_logs: {
        Row: { id: string; actor_id: string | null; action: string; entity_type: string; entity_id: string | null; metadata_json: Json; created_at: string };
        Insert: never;
        Update: never;
        Relationships: [{ foreignKeyName: "audit_logs_actor_id_fkey"; columns: ["actor_id"]; isOneToOne: false; referencedRelation: "profiles"; referencedColumns: ["id"] }];
      };
      notifications: {
        Row: { id: string; user_id: string; type: string; title: string; body: string | null; action_url: string | null; read_at: string | null; created_at: string };
        Insert: { user_id: string; type: string; title: string; body?: string | null; action_url?: string | null };
        Update: { read_at?: string | null };
        Relationships: [];
      };
      assignments: {
        Row: {
          id: string; course_id: string; section_id: string | null; lesson_id: string | null; title: string; instructions: string;
          due_at: string | null; allow_late: boolean; max_score: number; allowed_file_types: string[]; max_file_size: number;
          allow_text: boolean; allow_resubmission: boolean; is_published: boolean; created_by: string | null; created_at: string; updated_at: string;
        };
        Insert: {
          id?: string; course_id: string; section_id?: string | null; lesson_id?: string | null; title: string; instructions?: string;
          due_at?: string | null; allow_late?: boolean; max_score?: number; allowed_file_types?: string[]; max_file_size?: number;
          allow_text?: boolean; allow_resubmission?: boolean; is_published?: boolean; created_by?: string | null;
        };
        Update: Partial<Database["public"]["Tables"]["assignments"]["Insert"]>;
        Relationships: [{ foreignKeyName: "assignments_course_id_fkey"; columns: ["course_id"]; isOneToOne: false; referencedRelation: "courses"; referencedColumns: ["id"] }];
      };
      assignment_submissions: {
        Row: {
          id: string; assignment_id: string; student_id: string; text_answer: string | null; file_path: string | null; file_name: string | null;
          file_size: number | null; status: Database["public"]["Enums"]["submission_status"]; is_late: boolean; submission_count: number; score: number | null;
          feedback: string | null; submitted_at: string; graded_by: string | null; graded_at: string | null; created_at: string; updated_at: string;
        };
        Insert: { assignment_id: string; text_answer?: string | null; file_path?: string | null; file_name?: string | null; file_size?: number | null };
        Update: { text_answer?: string | null; file_path?: string | null; file_name?: string | null; file_size?: number | null };
        Relationships: [{ foreignKeyName: "assignment_submissions_assignment_id_fkey"; columns: ["assignment_id"]; isOneToOne: false; referencedRelation: "assignments"; referencedColumns: ["id"] }, { foreignKeyName: "assignment_submissions_student_id_fkey"; columns: ["student_id"]; isOneToOne: false; referencedRelation: "profiles"; referencedColumns: ["id"] }];
      };
      quizzes: {
        Row: {
          id: string; course_id: string; lesson_id: string | null; title: string; instructions: string; time_limit_seconds: number | null;
          pass_percentage: number; max_attempts: number | null; shuffle_questions: boolean; is_published: boolean; created_by: string | null;
          created_at: string; updated_at: string;
        };
        Insert: {
          id?: string; course_id: string; lesson_id?: string | null; title: string; instructions?: string; time_limit_seconds?: number | null;
          pass_percentage?: number; max_attempts?: number | null; shuffle_questions?: boolean; is_published?: boolean; created_by?: string | null;
        };
        Update: Partial<Database["public"]["Tables"]["quizzes"]["Insert"]>;
        Relationships: [{ foreignKeyName: "quizzes_course_id_fkey"; columns: ["course_id"]; isOneToOne: false; referencedRelation: "courses"; referencedColumns: ["id"] }];
      };
      quiz_questions: {
        Row: {
          id: string; quiz_id: string; question_type: Database["public"]["Enums"]["question_type"]; prompt: string; options_json: Json; correct_answer_json: Json;
          explanation: string | null; points: number; sort_order: number; created_at: string; updated_at: string;
        };
        Insert: {
          id?: string; quiz_id: string; question_type?: Database["public"]["Enums"]["question_type"]; prompt: string; options_json?: Json; correct_answer_json?: Json;
          explanation?: string | null; points?: number; sort_order?: number;
        };
        Update: Partial<Database["public"]["Tables"]["quiz_questions"]["Insert"]>;
        Relationships: [{ foreignKeyName: "quiz_questions_quiz_id_fkey"; columns: ["quiz_id"]; isOneToOne: false; referencedRelation: "quizzes"; referencedColumns: ["id"] }];
      };
      quiz_attempts: {
        Row: {
          id: string; quiz_id: string; student_id: string; attempt_number: number; answers_json: Json; score: number | null;
          max_score: number | null; percentage: number | null; passed: boolean | null; started_at: string; expires_at: string | null;
          submitted_at: string | null;
        };
        Insert: never;
        Update: never;
        Relationships: [{ foreignKeyName: "quiz_attempts_quiz_id_fkey"; columns: ["quiz_id"]; isOneToOne: false; referencedRelation: "quizzes"; referencedColumns: ["id"] }, { foreignKeyName: "quiz_attempts_student_id_fkey"; columns: ["student_id"]; isOneToOne: false; referencedRelation: "profiles"; referencedColumns: ["id"] }];
      };
      live_classes: {
        Row: {
          id: string; course_id: string; instructor_id: string; title: string; description: string; starts_at: string; ends_at: string;
          timezone: string; meeting_provider: string; meeting_url: string; status: Database["public"]["Enums"]["live_class_status"]; recording_url: string | null; created_at: string; updated_at: string;
        };
        Insert: {
          course_id: string; title: string; description?: string; starts_at: string; ends_at: string; timezone?: string;
          meeting_provider?: string; meeting_url: string; status?: Database["public"]["Enums"]["live_class_status"];
        };
        Update: {
          title?: string; description?: string; starts_at?: string; ends_at?: string; timezone?: string; meeting_provider?: string;
          meeting_url?: string; status?: Database["public"]["Enums"]["live_class_status"]; recording_url?: string | null;
        };
        Relationships: [
          { foreignKeyName: "live_classes_course_id_fkey"; columns: ["course_id"]; isOneToOne: false; referencedRelation: "courses"; referencedColumns: ["id"] },
        ];
      };
      learning_paths: {
        Row: {
          id: string; slug: string; title: string; summary: string; description: string; skills: string[]; projects: string[]; careers: string[];
          duration_label: string | null; category_id: string | null; sort_order: number; is_published: boolean; created_at: string; updated_at: string;
        };
        Insert: {
          slug: string; title: string; summary?: string; description?: string; skills?: string[]; projects?: string[]; careers?: string[];
          duration_label?: string | null; category_id?: string | null; sort_order?: number; is_published?: boolean;
        };
        Update: Partial<Database["public"]["Tables"]["learning_paths"]["Insert"]>;
        Relationships: [];
      };
      learning_path_courses: {
        Row: { path_id: string; course_id: string; stage: Database["public"]["Enums"]["course_level"]; sort_order: number };
        Insert: { path_id: string; course_id: string; stage?: Database["public"]["Enums"]["course_level"]; sort_order?: number };
        Update: { stage?: Database["public"]["Enums"]["course_level"]; sort_order?: number };
        Relationships: [
          { foreignKeyName: "learning_path_courses_path_id_fkey"; columns: ["path_id"]; isOneToOne: false; referencedRelation: "learning_paths"; referencedColumns: ["id"] },
          { foreignKeyName: "learning_path_courses_course_id_fkey"; columns: ["course_id"]; isOneToOne: false; referencedRelation: "courses"; referencedColumns: ["id"] },
        ];
      };
      testimonials: {
        Row: { id: string; name: string; role: string; course_title: string; quote: string; rating: number | null; outcome: string; sort_order: number; is_published: boolean; created_at: string; updated_at: string };
        Insert: { name: string; role?: string; course_title?: string; quote: string; rating?: number | null; outcome?: string; sort_order?: number; is_published?: boolean };
        Update: Partial<Database["public"]["Tables"]["testimonials"]["Insert"]>;
        Relationships: [];
      };
      wishlists: {
        Row: { user_id: string; course_id: string; created_at: string };
        Insert: { user_id?: string; course_id: string };
        Update: never;
        Relationships: [{ foreignKeyName: "wishlists_course_id_fkey"; columns: ["course_id"]; isOneToOne: false; referencedRelation: "courses"; referencedColumns: ["id"] }];
      };
      live_class_attendance: {
        Row: { live_class_id: string; student_id: string; joined_at: string; join_count: number };
        Insert: never;
        Update: never;
        Relationships: [{ foreignKeyName: "live_class_attendance_live_class_id_fkey"; columns: ["live_class_id"]; isOneToOne: false; referencedRelation: "live_classes"; referencedColumns: ["id"] }];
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
          module_count: number;
          rating_avg: number | null;
          rating_count: number;
        };
        Relationships: [];
      };
    };
    Functions: {
      get_public_instructors: {
        Args: { _id?: string | null };
        Returns: { id: string; full_name: string; avatar_path: string | null; headline: string; bio: string; expertise: string[]; years_experience: number | null; course_count: number }[];
      };
      get_instructor_course_ids: { Args: { _instructor_id: string }; Returns: string[] };
      join_live_class: { Args: { _live_class_id: string }; Returns: string };
      get_public_upcoming_classes: {
        Args: { _limit?: number };
        Returns: { id: string; title: string; course_title: string; course_slug: string; instructor_name: string; starts_at: string; ends_at: string; meeting_provider: string }[];
      };
      get_platform_counts: { Args: Record<string, never>; Returns: { courses: number; instructors: number; learners: number; learning_hours: number }[] };
      admin_set_setting: { Args: { _key: string; _value: Json }; Returns: undefined };
      quote_course: {
        Args: { _student_id: string; _course_id: string; _coupon_code: string | null };
        Returns: { course_title: string; subtotal_minor: number; discount_minor: number; total_minor: number; currency: string; coupon_id: string | null; access_type: Database["public"]["Enums"]["access_type"]; validity_days: number | null }[];
      };
      create_course_order: {
        Args: { _student_id: string; _course_id: string; _coupon_code: string | null };
        Returns: { order_id: string; order_number: string; total_minor: number; currency: string; status: string }[];
      };
      fulfill_order: { Args: { _order_id: string; _provider_payment_id: string | null; _amount_minor: number; _method: string | null }; Returns: boolean };
      mark_order_failed: { Args: { _order_id: string; _provider_payment_id: string | null }; Returns: undefined };
      record_refund: {
        Args: { _admin_id: string; _order_id: string; _amount_minor: number; _reason: string; _revoke: boolean; _provider_refund_id: string | null };
        Returns: undefined;
      };
      claim_certificate: { Args: { _course_id: string }; Returns: string };
      verify_certificate: {
        Args: { _serial: string };
        Returns: { serial: string; student_name: string; course_title: string; issued_at: string; revoked: boolean }[];
      };
      admin_set_certificate_revoked: { Args: { _certificate_id: string; _revoked: boolean }; Returns: undefined };
      get_course_ratings: {
        Args: { _course_id: string; _limit?: number };
        Returns: { id: string; rating: number; body: string; reviewer: string; created_at: string }[];
      };
      get_course_rating_summary: { Args: { _course_id: string }; Returns: { average: number | null; total: number }[] };
      get_lesson_comments: {
        Args: { _lesson_id: string };
        Returns: { id: string; parent_id: string | null; body: string; author_id: string; author_name: string; is_instructor: boolean; created_at: string }[];
      };
      send_live_class_reminders: {
        Args: { _within_minutes?: number };
        Returns: { live_class_id: string; title: string; starts_at: string; meeting_url: string; student_id: string }[];
      };
      admin_daily_metrics: {
        Args: { _days?: number };
        Returns: { day: string; new_users: number; enrollments: number; revenue_minor: number }[];
      };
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
      grade_submission: { Args: { _submission_id: string; _score: number; _feedback: string }; Returns: undefined };
      can_access_quiz: { Args: { _quiz_id: string }; Returns: boolean };
      start_quiz_attempt: {
        Args: { _quiz_id: string };
        Returns: { attempt_id: string; attempt_number: number; expires_at: string | null; questions: Json; title: string; instructions: string }[];
      };
      submit_quiz_attempt: {
        Args: { _attempt_id: string; _answers: Json };
        Returns: { score: number; max_score: number; percentage: number; passed: boolean }[];
      };
      save_quiz_answers: { Args: { _attempt_id: string; _answers: Json }; Returns: undefined };
      get_open_attempt: {
        Args: { _attempt_id: string };
        Returns: {
          attempt_id: string; quiz_id: string; attempt_number: number; expires_at: string | null; questions: Json; answers: Json;
          title: string; instructions: string; submitted: boolean;
        }[];
      };
      get_attempt_review: {
        Args: { _attempt_id: string };
        Returns: {
          quiz_id: string; questions: Json; answers: Json; score: number; max_score: number; percentage: number; passed: boolean; submitted_at: string;
        }[];
      };
      create_course_draft: { Args: { _title: string; _category_id: string }; Returns: string };
      course_readiness: { Args: { _course_id: string }; Returns: string[] };
      submit_course_for_review: { Args: { _course_id: string }; Returns: undefined };
      review_course: { Args: { _course_id: string; _approve: boolean; _note: string }; Returns: undefined };
      get_course_roster: {
        Args: { _course_id: string };
        Returns: {
          student_id: string; full_name: string; enrollment_status: Database["public"]["Enums"]["enrollment_status"]; enrolled_at: string; expires_at: string | null;
          completed_lessons: number; total_lessons: number; progress_percent: number; last_activity: string | null;
        }[];
      };
      record_video_watch: {
        Args: { _lesson_id: string; _position: number; _duration: number };
        Returns: { watched_seconds: number; duration_seconds: number | null; max_position_seconds: number; can_complete: boolean; completed: boolean }[];
      };
      set_lesson_completed: { Args: { _lesson_id: string; _completed: boolean }; Returns: undefined };
      rate_limit_hit: { Args: { _key: string; _limit: number; _window_seconds: number }; Returns: boolean };
      admin_list_users: {
        Args: { _search?: string | null; _role?: Database["public"]["Enums"]["app_role"] | null; _status?: Database["public"]["Enums"]["profile_status"] | null; _limit?: number; _offset?: number };
        Returns: { id: string; email: string; full_name: string; status: Database["public"]["Enums"]["profile_status"]; roles: Database["public"]["Enums"]["app_role"][]; created_at: string; last_sign_in_at: string | null; total_count: number }[];
      };
      admin_get_user: {
        Args: { _user_id: string };
        Returns: { id: string; email: string; full_name: string; phone: string | null; timezone: string; status: Database["public"]["Enums"]["profile_status"]; roles: Database["public"]["Enums"]["app_role"][]; created_at: string; last_sign_in_at: string | null }[];
      };
      admin_set_role: { Args: { _user_id: string; _role: Database["public"]["Enums"]["app_role"]; _grant: boolean }; Returns: undefined };
      admin_set_user_status: { Args: { _user_id: string; _status: Database["public"]["Enums"]["profile_status"] }; Returns: undefined };
      admin_grant_enrollment: { Args: { _student_id: string; _course_id: string; _expires_at?: string | null }; Returns: string };
      admin_set_enrollment_status: { Args: { _enrollment_id: string; _status: Database["public"]["Enums"]["enrollment_status"] }; Returns: undefined };
      admin_set_course_status: { Args: { _course_id: string; _status: Database["public"]["Enums"]["course_status"] }; Returns: undefined };
      admin_set_course_instructor: { Args: { _course_id: string; _user_id: string; _add: boolean }; Returns: undefined };
      admin_send_announcement: { Args: { _title: string; _body: string; _audience?: Database["public"]["Enums"]["app_role"] | null }; Returns: number };
      admin_course_report: {
        Args: { _from?: string | null; _to?: string | null };
        Returns: {
          course_id: string; title: string; status: Database["public"]["Enums"]["course_status"]; instructors: string; new_enrollments: number; active_enrollments: number;
          avg_progress: number; completions: number; quiz_attempts: number; avg_quiz_percent: number; quiz_pass_rate: number;
          submissions: number; graded: number; pending_grading: number;
        }[];
      };
      admin_teacher_report: {
        Args: { _from?: string | null; _to?: string | null };
        Returns: {
          teacher_id: string; full_name: string; status: Database["public"]["Enums"]["profile_status"]; courses: number; published_courses: number;
          active_students: number; graded: number; pending_grading: number; live_classes: number;
        }[];
      };
      admin_get_stats: {
        Args: { _from?: string | null; _to?: string | null };
        Returns: {
          total_users: number; students: number; teachers: number; deactivated: number; active_learners: number; total_courses: number;
          published_courses: number; in_review: number; new_enrollments: number; active_enrollments: number; completion_rate: number;
        }[];
      };
      get_teacher_stats: {
        Args: Record<string, never>;
        Returns: { course_count: number; student_count: number; avg_completion: number | null; to_grade: number }[];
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
      submission_status: "submitted" | "graded";
      question_type: "single" | "multiple" | "true_false";
      live_class_status: "scheduled" | "cancelled" | "completed";
    };
    CompositeTypes: { [_ in never]: never };
  };
};

export type Enums<T extends keyof Database["public"]["Enums"]> = Database["public"]["Enums"][T];

export type Tables<T extends keyof Database["public"]["Tables"]> =
  Database["public"]["Tables"][T]["Row"];
