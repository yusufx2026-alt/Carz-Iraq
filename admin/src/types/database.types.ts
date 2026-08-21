/**
 * Copy of the mobile app's src/types/database.types.ts (same repo, ../../..
 * from here) -- both clients read the same Supabase project, so they share
 * the same generated types rather than each hand-deriving their own. If this
 * ever drifts from the root copy, the root copy is the one to trust; re-copy
 * it here after regenerating.
 *
 * Hand-authored to match supabase/migrations/*.sql exactly (validated against
 * a live Postgres instance while writing those migrations).
 *
 * This is a *placeholder* for the real thing: once the project is linked to
 * an actual Supabase project, regenerate the root copy by running (from the
 * repo root):
 *
 *   npm run db:types
 *
 * (supabase gen types typescript --linked > src/types/database.types.ts)
 *
 * then copy it here again.
 *
 * Everything else in src/types/*.ts imports table shapes from here rather
 * than redeclaring them, so that regenerating this file is the only step
 * needed to pick up a schema change.
 *
 * Every table entry needs `Relationships: []` -- @supabase/postgrest-js's
 * GenericTable constraint requires it even though we never populate foreign-
 * key relationship metadata by hand. Where a table has no client-facing
 * insert/update path (payments, notifications, ...), the type is
 * `Record<string, never>` rather than `never`: postgrest-js requires
 * `Insert`/`Update` to be `Record<string, unknown>`-compatible for the
 * schema to type-check at all, but `Record<string, never>` still makes it
 * impossible to actually construct a valid call from application code.
 */

export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export interface Database {
  public: {
    Tables: {
      roles: {
        Row: {
          code: UserRoleEnum;
          label_en: string;
          label_ar: string;
          description: string | null;
          created_at: string;
        };
        Insert: Partial<Database['public']['Tables']['roles']['Row']> & { code: UserRoleEnum };
        Update: Partial<Database['public']['Tables']['roles']['Row']>;
        Relationships: [];
      };
      profiles: {
        Row: {
          id: string;
          role: UserRoleEnum;
          email: string | null;
          full_name: string | null;
          phone: string | null;
          avatar_url: string | null;
          preferred_locale: string;
          preferred_currency: CurrencyEnum;
          status: ProfileStatusEnum;
          status_reason: string | null;
          last_seen_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: Pick<Database['public']['Tables']['profiles']['Row'], 'id'> &
          Partial<Database['public']['Tables']['profiles']['Row']>;
        Update: Partial<Database['public']['Tables']['profiles']['Row']>;
        Relationships: [];
      };
      dealers: {
        Row: {
          id: string;
          owner_id: string;
          business_name: string;
          business_registration_number: string | null;
          tax_number: string | null;
          verification_status: DealerVerificationStatusEnum;
          verification_notes: string | null;
          verified_by: string | null;
          verified_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: Pick<Database['public']['Tables']['dealers']['Row'], 'owner_id' | 'business_name'> &
          Partial<Database['public']['Tables']['dealers']['Row']>;
        Update: Partial<Database['public']['Tables']['dealers']['Row']>;
        Relationships: [];
      };
      showrooms: {
        Row: {
          id: string;
          dealer_id: string;
          name: string;
          slug: string;
          description: string | null;
          logo_url: string | null;
          cover_image_url: string | null;
          status: ShowroomStatusEnum;
          phone: string | null;
          whatsapp_number: string | null;
          email: string | null;
          rating_average: number;
          rating_count: number;
          is_featured: boolean;
          approved_by: string | null;
          approved_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: Pick<
          Database['public']['Tables']['showrooms']['Row'],
          'dealer_id' | 'name' | 'slug'
        > &
          Partial<Database['public']['Tables']['showrooms']['Row']>;
        Update: Partial<Database['public']['Tables']['showrooms']['Row']>;
        Relationships: [];
      };
      showroom_branches: {
        Row: {
          id: string;
          showroom_id: string;
          name: string;
          is_primary: boolean;
          governorate: string;
          address_line: string;
          latitude: number | null;
          longitude: number | null;
          phone: string | null;
          working_hours: Json;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: Pick<
          Database['public']['Tables']['showroom_branches']['Row'],
          'showroom_id' | 'name' | 'governorate' | 'address_line'
        > &
          Partial<Database['public']['Tables']['showroom_branches']['Row']>;
        Update: Partial<Database['public']['Tables']['showroom_branches']['Row']>;
        Relationships: [];
      };
      showroom_staff: {
        Row: {
          id: string;
          showroom_id: string;
          profile_id: string;
          staff_role: StaffRoleEnum;
          status: StaffStatusEnum;
          invited_by: string | null;
          invited_at: string;
          joined_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: Pick<
          Database['public']['Tables']['showroom_staff']['Row'],
          'showroom_id' | 'profile_id'
        > &
          Partial<Database['public']['Tables']['showroom_staff']['Row']>;
        Update: Partial<Database['public']['Tables']['showroom_staff']['Row']>;
        Relationships: [];
      };
      brands: {
        Row: {
          id: string;
          name: string;
          slug: string;
          logo_url: string | null;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: Pick<Database['public']['Tables']['brands']['Row'], 'name' | 'slug'> &
          Partial<Database['public']['Tables']['brands']['Row']>;
        Update: Partial<Database['public']['Tables']['brands']['Row']>;
        Relationships: [];
      };
      models: {
        Row: {
          id: string;
          brand_id: string;
          name: string;
          slug: string;
          body_type: BodyTypeEnum | null;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: Pick<Database['public']['Tables']['models']['Row'], 'brand_id' | 'name' | 'slug'> &
          Partial<Database['public']['Tables']['models']['Row']>;
        Update: Partial<Database['public']['Tables']['models']['Row']>;
        Relationships: [];
      };
      car_variants: {
        Row: {
          id: string;
          model_id: string;
          trim: string | null;
          year: number;
          engine_capacity_l: number | null;
          cylinders: number | null;
          fuel_type: FuelTypeEnum | null;
          transmission: TransmissionTypeEnum | null;
          drivetrain: DrivetrainTypeEnum | null;
          doors: number | null;
          seats: number | null;
          created_at: string;
          updated_at: string;
        };
        Insert: Pick<Database['public']['Tables']['car_variants']['Row'], 'model_id' | 'year'> &
          Partial<Database['public']['Tables']['car_variants']['Row']>;
        Update: Partial<Database['public']['Tables']['car_variants']['Row']>;
        Relationships: [];
      };
      car_features: {
        Row: {
          id: string;
          name_en: string;
          name_ar: string;
          category: CarFeatureCategoryEnum;
          icon: string | null;
          created_at: string;
        };
        Insert: Pick<Database['public']['Tables']['car_features']['Row'], 'name_en' | 'name_ar'> &
          Partial<Database['public']['Tables']['car_features']['Row']>;
        Update: Partial<Database['public']['Tables']['car_features']['Row']>;
        Relationships: [];
      };
      cars: {
        Row: {
          id: string;
          showroom_id: string;
          branch_id: string | null;
          created_by: string;
          variant_id: string | null;
          brand_id: string;
          model_id: string;
          title: string;
          description: string | null;
          condition: ConditionTypeEnum;
          year: number;
          mileage_km: number;
          price_amount: number;
          price_currency: CurrencyEnum;
          is_price_negotiable: boolean;
          exterior_color: string | null;
          interior_color: string | null;
          vin: string | null;
          fuel_type: FuelTypeEnum | null;
          transmission: TransmissionTypeEnum | null;
          drivetrain: DrivetrainTypeEnum | null;
          body_type: BodyTypeEnum | null;
          status: ListingStatusEnum;
          rejection_reason: string | null;
          reviewed_by: string | null;
          reviewed_at: string | null;
          published_at: string | null;
          sold_at: string | null;
          view_count: number;
          inquiry_count: number;
          favorite_count: number;
          is_featured: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: Pick<
          Database['public']['Tables']['cars']['Row'],
          'showroom_id' | 'created_by' | 'brand_id' | 'model_id' | 'title' | 'year' | 'price_amount'
        > &
          Partial<Database['public']['Tables']['cars']['Row']>;
        Update: Partial<Database['public']['Tables']['cars']['Row']>;
        Relationships: [];
      };
      car_images: {
        Row: {
          id: string;
          car_id: string;
          storage_path: string;
          position: number;
          is_cover: boolean;
          width: number | null;
          height: number | null;
          created_at: string;
        };
        Insert: Pick<Database['public']['Tables']['car_images']['Row'], 'car_id' | 'storage_path'> &
          Partial<Database['public']['Tables']['car_images']['Row']>;
        Update: Partial<Database['public']['Tables']['car_images']['Row']>;
        Relationships: [];
      };
      car_videos: {
        Row: {
          id: string;
          car_id: string;
          storage_path: string;
          thumbnail_path: string | null;
          duration_seconds: number | null;
          position: number;
          created_at: string;
        };
        Insert: Pick<Database['public']['Tables']['car_videos']['Row'], 'car_id' | 'storage_path'> &
          Partial<Database['public']['Tables']['car_videos']['Row']>;
        Update: Partial<Database['public']['Tables']['car_videos']['Row']>;
        Relationships: [];
      };
      car_feature_assignments: {
        Row: { car_id: string; feature_id: string };
        Insert: Database['public']['Tables']['car_feature_assignments']['Row'];
        Update: Partial<Database['public']['Tables']['car_feature_assignments']['Row']>;
        Relationships: [];
      };
      favorites: {
        Row: { profile_id: string; car_id: string; created_at: string };
        Insert: Pick<Database['public']['Tables']['favorites']['Row'], 'profile_id' | 'car_id'>;
        Update: Record<string, never>;
        Relationships: [];
      };
      comparisons: {
        Row: {
          id: string;
          profile_id: string;
          name: string;
          created_at: string;
          updated_at: string;
        };
        Insert: Pick<Database['public']['Tables']['comparisons']['Row'], 'profile_id'> &
          Partial<Database['public']['Tables']['comparisons']['Row']>;
        Update: Partial<Database['public']['Tables']['comparisons']['Row']>;
        Relationships: [];
      };
      comparison_items: {
        Row: { id: string; comparison_id: string; car_id: string; created_at: string };
        Insert: Pick<
          Database['public']['Tables']['comparison_items']['Row'],
          'comparison_id' | 'car_id'
        >;
        Update: Record<string, never>;
        Relationships: [];
      };
      conversations: {
        Row: {
          id: string;
          customer_id: string;
          showroom_id: string;
          car_id: string | null;
          last_message_at: string | null;
          customer_unread_count: number;
          showroom_unread_count: number;
          is_archived_by_customer: boolean;
          is_archived_by_showroom: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: Pick<
          Database['public']['Tables']['conversations']['Row'],
          'customer_id' | 'showroom_id'
        > &
          Partial<Database['public']['Tables']['conversations']['Row']>;
        Update: Partial<Database['public']['Tables']['conversations']['Row']>;
        Relationships: [];
      };
      messages: {
        Row: {
          id: string;
          conversation_id: string;
          sender_id: string;
          message_type: MessageTypeEnum;
          body: string | null;
          attachment_url: string | null;
          is_read: boolean;
          read_at: string | null;
          edited_at: string | null;
          deleted_at: string | null;
          created_at: string;
        };
        Insert: Pick<
          Database['public']['Tables']['messages']['Row'],
          'conversation_id' | 'sender_id'
        > &
          Partial<Database['public']['Tables']['messages']['Row']>;
        Update: Partial<Database['public']['Tables']['messages']['Row']>;
        Relationships: [];
      };
      appointments: {
        Row: {
          id: string;
          customer_id: string;
          showroom_id: string;
          branch_id: string | null;
          car_id: string | null;
          appointment_type: AppointmentTypeEnum;
          status: AppointmentStatusEnum;
          requested_at: string;
          scheduled_for: string;
          original_scheduled_for: string;
          confirmed_at: string | null;
          cancelled_at: string | null;
          cancelled_by: string | null;
          customer_cancel_reason: string | null;
          dealer_cancel_reason: string | null;
          admin_cancel_reason: string | null;
          notes: string | null;
          dealer_notes: string | null;
          handled_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: Pick<
          Database['public']['Tables']['appointments']['Row'],
          'customer_id' | 'showroom_id' | 'scheduled_for'
        > &
          Partial<Database['public']['Tables']['appointments']['Row']>;
        Update: Partial<Database['public']['Tables']['appointments']['Row']>;
        Relationships: [];
      };
      reviews: {
        Row: {
          id: string;
          showroom_id: string;
          customer_id: string;
          car_id: string | null;
          rating: number;
          title: string | null;
          body: string | null;
          is_published: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: Pick<
          Database['public']['Tables']['reviews']['Row'],
          'showroom_id' | 'customer_id' | 'rating'
        > &
          Partial<Database['public']['Tables']['reviews']['Row']>;
        Update: Partial<Database['public']['Tables']['reviews']['Row']>;
        Relationships: [];
      };
      car_requests: {
        Row: {
          id: string;
          customer_id: string;
          brand_id: string;
          model_id: string;
          min_year: number | null;
          max_year: number | null;
          min_price: number | null;
          max_price: number | null;
          currency: CurrencyEnum;
          condition: ConditionTypeEnum | null;
          body_type: BodyTypeEnum | null;
          fuel_type: FuelTypeEnum | null;
          transmission: TransmissionTypeEnum | null;
          exterior_color: string | null;
          min_mileage: number | null;
          max_mileage: number | null;
          governorate: string | null;
          description: string | null;
          reference_image_urls: string[];
          status: CarRequestStatusEnum;
          response_count: number;
          expires_at: string;
          created_at: string;
          updated_at: string;
        };
        Insert: Pick<
          Database['public']['Tables']['car_requests']['Row'],
          'customer_id' | 'brand_id' | 'model_id'
        > &
          Partial<Database['public']['Tables']['car_requests']['Row']>;
        Update: Partial<Database['public']['Tables']['car_requests']['Row']>;
        Relationships: [];
      };
      // Server-computed by run_car_request_matching() -- see
      // 20260816092000_car_requests.sql. No client insert/update path.
      car_request_matches: {
        Row: {
          id: string;
          request_id: string;
          showroom_id: string;
          matched_at: string;
        };
        Insert: Record<string, never>;
        Update: Record<string, never>;
        Relationships: [];
      };
      car_request_responses: {
        Row: {
          id: string;
          request_id: string;
          dealer_id: string;
          showroom_id: string;
          vehicle_id: string;
          message: string | null;
          status: CarRequestResponseStatusEnum;
          created_at: string;
          updated_at: string;
        };
        Insert: Pick<
          Database['public']['Tables']['car_request_responses']['Row'],
          'request_id' | 'dealer_id' | 'showroom_id' | 'vehicle_id'
        > &
          Partial<Database['public']['Tables']['car_request_responses']['Row']>;
        Update: Partial<Database['public']['Tables']['car_request_responses']['Row']>;
        Relationships: [];
      };
      notifications: {
        Row: {
          id: string;
          profile_id: string;
          type: NotificationTypeEnum;
          title: string;
          body: string | null;
          data: Json;
          priority: NotificationPriorityEnum;
          is_read: boolean;
          read_at: string | null;
          created_at: string;
        };
        Insert: Record<string, never>;
        Update: Pick<
          Partial<Database['public']['Tables']['notifications']['Row']>,
          'is_read' | 'read_at'
        >;
        Relationships: [];
      };
      system_notifications: {
        Row: {
          id: string;
          title_en: string;
          title_ar: string;
          message_en: string;
          message_ar: string;
          priority: NotificationPriorityEnum;
          audience: NotificationAudienceEnum;
          target_profile_id: string | null;
          target_dealer_id: string | null;
          scheduled_at: string | null;
          expires_at: string | null;
          published_at: string | null;
          created_by: string;
          created_at: string;
        };
        Insert: Pick<
          Database['public']['Tables']['system_notifications']['Row'],
          'title_en' | 'title_ar' | 'message_en' | 'message_ar' | 'created_by'
        > &
          Partial<Database['public']['Tables']['system_notifications']['Row']>;
        Update: Record<string, never>;
        Relationships: [];
      };
      reports: {
        Row: {
          id: string;
          reporter_id: string;
          target_type: ReportTargetTypeEnum;
          target_id: string;
          reason: ReportReasonEnum;
          details: string | null;
          status: ReportStatusEnum;
          priority: ReportPriorityEnum;
          assigned_to: string | null;
          resolved_by: string | null;
          resolution_notes: string | null;
          resolved_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: Pick<
          Database['public']['Tables']['reports']['Row'],
          'reporter_id' | 'target_type' | 'target_id' | 'reason'
        > &
          Partial<Database['public']['Tables']['reports']['Row']>;
        Update: Partial<Database['public']['Tables']['reports']['Row']>;
        Relationships: [];
      };
      report_notes: {
        Row: {
          id: string;
          report_id: string;
          author_id: string;
          note: string;
          created_at: string;
        };
        Insert: Pick<
          Database['public']['Tables']['report_notes']['Row'],
          'report_id' | 'author_id' | 'note'
        > &
          Partial<Database['public']['Tables']['report_notes']['Row']>;
        Update: Partial<Database['public']['Tables']['report_notes']['Row']>;
        Relationships: [];
      };
      subscription_plans: {
        Row: {
          id: string;
          code: string;
          name: string;
          description: string | null;
          price_amount: number;
          price_currency: CurrencyEnum;
          billing_interval: 'MONTHLY' | 'YEARLY';
          max_active_listings: number | null;
          max_branches: number | null;
          max_staff: number | null;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: Partial<Database['public']['Tables']['subscription_plans']['Row']>;
        Update: Partial<Database['public']['Tables']['subscription_plans']['Row']>;
        Relationships: [];
      };
      subscriptions: {
        Row: {
          id: string;
          showroom_id: string;
          plan_id: string;
          status: SubscriptionStatusEnum;
          current_period_start: string;
          current_period_end: string | null;
          cancel_at_period_end: boolean;
          canceled_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: Pick<
          Database['public']['Tables']['subscriptions']['Row'],
          'showroom_id' | 'plan_id'
        > &
          Partial<Database['public']['Tables']['subscriptions']['Row']>;
        Update: Partial<Database['public']['Tables']['subscriptions']['Row']>;
        Relationships: [];
      };
      payments: {
        Row: {
          id: string;
          subscription_id: string | null;
          showroom_id: string;
          amount: number;
          currency: CurrencyEnum;
          method: PaymentMethodEnum;
          status: PaymentStatusEnum;
          external_reference: string | null;
          paid_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: Record<string, never>;
        Update: Record<string, never>;
        Relationships: [];
      };
      audit_logs: {
        Row: {
          id: string;
          actor_id: string | null;
          action: string;
          entity_type: string;
          entity_id: string;
          metadata: Json;
          created_at: string;
        };
        // Written exclusively by write_audit_log() (SECURITY DEFINER) -- see
        // 20260816091200_audit_logs.sql. No client insert/update path.
        Insert: Record<string, never>;
        Update: Record<string, never>;
        Relationships: [];
      };
      platform_settings: {
        Row: {
          id: string;
          key: string;
          category: SettingCategoryEnum;
          setting_type: SettingTypeEnum;
          value: Json;
          default_value: Json;
          description: string;
          allowed_values: Json | null;
          version: number;
          updated_by: string | null;
          updated_at: string;
          created_at: string;
        };
        // Written exclusively by update_platform_settings()/
        // reset_platform_settings() (SECURITY DEFINER, SUPER_ADMIN-only) --
        // see 20260816092200_platform_settings.sql. No client insert/update path.
        Insert: Record<string, never>;
        Update: Record<string, never>;
        Relationships: [];
      };
<<<<<<< HEAD
      hero_slides: {
        Row: {
          id: string;
          title_en: string;
          title_ar: string;
          title_ku: string | null;
          subtitle_en: string | null;
          subtitle_ar: string | null;
          subtitle_ku: string | null;
          description_en: string | null;
          description_ar: string | null;
          description_ku: string | null;
          image_url: string;
          mobile_image_url: string | null;
          button_text_en: string | null;
          button_text_ar: string | null;
          button_text_ku: string | null;
          button_action: HeroButtonActionEnum;
          button_target_id: string | null;
          button_url: string | null;
          secondary_button_text_en: string | null;
          secondary_button_text_ar: string | null;
          secondary_button_text_ku: string | null;
          secondary_button_action: HeroButtonActionEnum;
          secondary_button_target_id: string | null;
          secondary_button_url: string | null;
          status: HeroSlideStatusEnum;
          display_order: number;
          start_at: string | null;
          end_at: string | null;
          impressions_count: number;
          clicks_count: number;
          created_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          title_en: string;
          title_ar: string;
          title_ku?: string | null;
          subtitle_en?: string | null;
          subtitle_ar?: string | null;
          subtitle_ku?: string | null;
          description_en?: string | null;
          description_ar?: string | null;
          description_ku?: string | null;
          image_url: string;
          mobile_image_url?: string | null;
          button_text_en?: string | null;
          button_text_ar?: string | null;
          button_text_ku?: string | null;
          button_action?: HeroButtonActionEnum;
          button_target_id?: string | null;
          button_url?: string | null;
          secondary_button_text_en?: string | null;
          secondary_button_text_ar?: string | null;
          secondary_button_text_ku?: string | null;
          secondary_button_action?: HeroButtonActionEnum;
          secondary_button_target_id?: string | null;
          secondary_button_url?: string | null;
          status?: HeroSlideStatusEnum;
          display_order?: number;
          start_at?: string | null;
          end_at?: string | null;
          impressions_count?: number;
          clicks_count?: number;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database['public']['Tables']['hero_slides']['Insert']>;
        Relationships: [];
      };
      hero_slide_events: {
        Row: {
          id: string;
          slide_id: string;
          event_type: 'IMPRESSION' | 'CLICK';
          user_id: string | null;
          metadata: Json;
          created_at: string;
        };
        Insert: {
          id?: string;
          slide_id: string;
          event_type: 'IMPRESSION' | 'CLICK';
          user_id?: string | null;
          metadata?: Json;
          created_at?: string;
        };
        Update: Partial<Database['public']['Tables']['hero_slide_events']['Insert']>;
=======
      promotions: {
        Row: {
          id: string;
          title: string;
          description: string | null;
          image_url: string;
          target_type: PromotionTargetTypeEnum;
          target_id: string | null;
          target_url: string | null;
          is_active: boolean;
          start_at: string | null;
          end_at: string | null;
          sort_order: number;
          created_at: string;
          updated_at: string;
        };
        // No admin authoring UI yet -- see 20260816092300_promotions_and_home.sql.
        // No client insert/update path (rows are seeded/managed directly).
        Insert: Record<string, never>;
        Update: Record<string, never>;
>>>>>>> 91d22c48b154b0f9280e8dedeaa983ed2e1d57eb
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: {
      get_active_hero_slides: {
        Args: { p_locale?: string };
        Returns: {
          id: string;
          title: string;
          subtitle: string | null;
          description: string | null;
          image_url: string;
          mobile_image_url: string | null;
          button_text: string | null;
          button_action: HeroButtonActionEnum;
          button_target_id: string | null;
          button_url: string | null;
          secondary_button_text: string | null;
          secondary_button_action: HeroButtonActionEnum;
          secondary_button_target_id: string | null;
          secondary_button_url: string | null;
          display_order: number;
          status: HeroSlideStatusEnum;
        }[];
      };
      record_hero_slide_event: {
        Args: {
          p_slide_id: string;
          p_event_type: string;
          p_user_id?: string | null;
          p_metadata?: Json;
        };
        Returns: void;
      };
      reorder_hero_slides: {
        Args: { p_slide_ids: string[] };
        Returns: void;
      };
      increment_car_view: {
        Args: { target_car_id: string };
        Returns: void;
      };
      log_admin_auth_event: {
        Args: { event_type: string };
        Returns: void;
      };
      publish_system_notification: {
        Args: { notification_id: string };
        Returns: void;
      };
      expire_due_car_requests: {
        Args: Record<string, never>;
        Returns: number;
      };
      analytics_user_stats: {
        Args: { date_from: string; date_to: string };
        Returns: Json;
      };
      analytics_dealer_stats: {
        Args: { date_from: string; date_to: string };
        Returns: Json;
      };
      analytics_showroom_stats: {
        Args: { date_from: string; date_to: string };
        Returns: Json;
      };
      analytics_vehicle_stats: {
        Args: { date_from: string; date_to: string };
        Returns: Json;
      };
      analytics_appointment_stats: {
        Args: { date_from: string; date_to: string };
        Returns: Json;
      };
      analytics_car_request_stats: {
        Args: { date_from: string; date_to: string };
        Returns: Json;
      };
      analytics_report_stats: {
        Args: { date_from: string; date_to: string };
        Returns: Json;
      };
      analytics_activity_stats: {
        Args: { date_from: string; date_to: string };
        Returns: Json;
      };
      analytics_kpi_summary: {
        Args: { date_from: string; date_to: string };
        Returns: Json;
      };
      update_platform_settings: {
        Args: { updates: Json };
        Returns: Json;
      };
      reset_platform_settings: {
        Args: { keys: string[] };
        Returns: Json;
      };
      popular_brands: {
        Args: { result_limit?: number };
        Returns: {
          brand_id: string;
          name: string;
          slug: string;
          logo_url: string | null;
          vehicle_count: number;
        }[];
      };
      get_appointment_type_duration_minutes: {
        Args: { target_type: AppointmentTypeEnum };
        Returns: number;
      };
      get_appointment_availability: {
        Args: { target_branch_id: string; target_date: string; target_type: AppointmentTypeEnum };
        Returns: { slot_start: string }[];
      };
      find_profile_for_staff_invite: {
        Args: { p_email: string };
        Returns: { id: string; full_name: string | null; role: UserRoleEnum }[];
      };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
}

export type UserRoleEnum = 'SUPER_ADMIN' | 'ADMIN' | 'DEALER_OWNER' | 'DEALER_STAFF' | 'CUSTOMER';
export type ProfileStatusEnum = 'ACTIVE' | 'PENDING' | 'SUSPENDED' | 'DEACTIVATED';
export type MessageTypeEnum = 'TEXT' | 'IMAGE' | 'FILE' | 'SYSTEM';
export type DealerVerificationStatusEnum = 'PENDING' | 'APPROVED' | 'REJECTED' | 'SUSPENDED';
export type ShowroomStatusEnum = 'DRAFT' | 'PENDING_REVIEW' | 'APPROVED' | 'REJECTED' | 'SUSPENDED';
export type StaffRoleEnum = 'MANAGER' | 'SALES_AGENT';
export type StaffStatusEnum = 'INVITED' | 'ACTIVE' | 'REMOVED';
export type ListingStatusEnum =
  | 'DRAFT'
  | 'PENDING_REVIEW'
  | 'APPROVED'
  | 'REJECTED'
  | 'PUBLISHED'
  | 'RESERVED'
  | 'SOLD'
  | 'SUSPENDED'
  | 'ARCHIVED';
export type ConditionTypeEnum = 'NEW' | 'USED' | 'CERTIFIED_PRE_OWNED';
export type FuelTypeEnum = 'PETROL' | 'DIESEL' | 'HYBRID' | 'ELECTRIC' | 'CNG' | 'OTHER';
export type TransmissionTypeEnum = 'MANUAL' | 'AUTOMATIC' | 'CVT' | 'SEMI_AUTOMATIC';
export type DrivetrainTypeEnum = 'FWD' | 'RWD' | 'AWD' | 'FOUR_WD';
export type BodyTypeEnum =
  | 'SEDAN'
  | 'SUV'
  | 'HATCHBACK'
  | 'COUPE'
  | 'CONVERTIBLE'
  | 'PICKUP'
  | 'VAN'
  | 'MINIVAN'
  | 'WAGON'
  | 'CROSSOVER'
  | 'OTHER';
export type CarFeatureCategoryEnum =
  'COMFORT' | 'SAFETY' | 'TECHNOLOGY' | 'EXTERIOR' | 'PERFORMANCE';
export type CurrencyEnum = 'IQD' | 'USD';
export type AppointmentTypeEnum =
  'SHOWROOM_VISIT' | 'TEST_DRIVE' | 'INSPECTION' | 'CONSULTATION' | 'OTHER';
export type AppointmentStatusEnum =
  'PENDING' | 'CONFIRMED' | 'RESCHEDULED' | 'COMPLETED' | 'CANCELLED' | 'DECLINED' | 'NO_SHOW';
export type NotificationTypeEnum =
  | 'MESSAGE'
  | 'APPOINTMENT'
  | 'LISTING_STATUS'
  | 'FAVORITE_PRICE_DROP'
  | 'REPORT_UPDATE'
  | 'VERIFICATION'
  | 'SYSTEM'
  | 'NEW_DEALER'
  | 'NEW_SHOWROOM'
  | 'NEW_VEHICLE_SUBMISSION'
  | 'NEW_REPORT'
  | 'CRITICAL_REPORT'
  | 'APPOINTMENT_CONFLICT'
  | 'SYSTEM_ALERT'
  | 'SYSTEM_ANNOUNCEMENT'
  | 'NEW_CAR_REQUEST'
  | 'NEW_CAR_REQUEST_RESPONSE'
  | 'CAR_REQUEST_STATUS';
export type NotificationPriorityEnum = 'LOW' | 'NORMAL' | 'HIGH' | 'CRITICAL';
export type NotificationAudienceEnum =
  'ALL_USERS' | 'CUSTOMERS' | 'DEALERS' | 'SPECIFIC_USER' | 'SPECIFIC_DEALER';
export type CarRequestStatusEnum =
  'OPEN' | 'MATCHING' | 'RESPONSES_AVAILABLE' | 'CLOSED' | 'EXPIRED' | 'CANCELLED';
export type CarRequestResponseStatusEnum =
  'SENT' | 'VIEWED' | 'ACCEPTED' | 'DECLINED' | 'WITHDRAWN';
export type ReportTargetTypeEnum =
  'VEHICLE' | 'DEALER' | 'SHOWROOM' | 'REVIEW' | 'USER' | 'MESSAGE' | 'APPOINTMENT' | 'OTHER';
export type ReportReasonEnum =
  | 'SPAM'
  | 'FRAUD'
  | 'MISLEADING'
  | 'INAPPROPRIATE_CONTENT'
  | 'DUPLICATE'
  | 'ALREADY_SOLD'
  | 'INCORRECT_INFORMATION'
  | 'FAKE_LISTING'
  | 'WRONG_PRICE'
  | 'SUSPICIOUS_ACTIVITY'
  | 'HARASSMENT'
  | 'UNAUTHORIZED_ACTIVITY'
  | 'FAKE_BUSINESS'
  | 'POOR_CONDUCT'
  | 'SCAM'
  | 'OTHER';
export type ReportStatusEnum =
  'OPEN' | 'UNDER_REVIEW' | 'INVESTIGATING' | 'RESOLVED' | 'REJECTED' | 'ESCALATED' | 'REOPENED';
export type ReportPriorityEnum = 'LOW' | 'NORMAL' | 'HIGH' | 'CRITICAL';
export type SubscriptionStatusEnum = 'TRIALING' | 'ACTIVE' | 'PAST_DUE' | 'CANCELED' | 'EXPIRED';
export type PaymentStatusEnum = 'PENDING' | 'SUCCEEDED' | 'FAILED' | 'REFUNDED';
export type PaymentMethodEnum =
  'CREDIT_CARD' | 'DEBIT_CARD' | 'BANK_TRANSFER' | 'ZAIN_CASH' | 'QI_CARD' | 'CASH' | 'OTHER';
export type SettingTypeEnum = 'BOOLEAN' | 'NUMBER' | 'STRING' | 'ENUM' | 'JSON';
export type SettingCategoryEnum =
  | 'GENERAL'
  | 'MARKETPLACE'
  | 'VEHICLES'
  | 'DEALERS'
  | 'SHOWROOMS'
  | 'APPOINTMENTS'
  | 'CAR_REQUESTS'
  | 'NOTIFICATIONS'
  | 'LOCALIZATION'
  | 'SECURITY';
<<<<<<< HEAD
export type HeroSlideStatusEnum = 'DRAFT' | 'ACTIVE' | 'INACTIVE' | 'SCHEDULED' | 'EXPIRED';
export type HeroButtonActionEnum =
  | 'VIEW_VEHICLE'
  | 'VIEW_SHOWROOM'
  | 'VIEW_BRAND'
  | 'VIEW_SEARCH'
  | 'VIEW_COLLECTION'
  | 'OPEN_URL'
  | 'NONE';

=======
export type PromotionTargetTypeEnum = 'CAR' | 'SHOWROOM' | 'BRAND' | 'URL' | 'NONE';
>>>>>>> 91d22c48b154b0f9280e8dedeaa983ed2e1d57eb
