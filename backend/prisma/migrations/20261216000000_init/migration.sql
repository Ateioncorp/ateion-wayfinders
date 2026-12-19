-- Source: Wayfinder(1).sql, plus the parts its comments refer to as extras.sql (marked below).

CREATE EXTENSION IF NOT EXISTS citext;
CREATE EXTENSION IF NOT EXISTS pg_trgm;

CREATE TYPE "platform_role" AS ENUM (
  'learner',
  'editor',
  'reviewer',
  'admin',
  'super_admin'
);

CREATE TYPE "member_role" AS ENUM (
  'student',
  'teacher',
  'institution_admin'
);

CREATE TYPE "user_status" AS ENUM (
  'active',
  'suspended',
  'deleted'
);

CREATE TYPE "institution_status" AS ENUM (
  'active',
  'suspended'
);

CREATE TYPE "auth_token_purpose" AS ENUM (
  'email_verify',
  'password_reset'
);

CREATE TYPE "resource_format" AS ENUM (
  'video',
  'article',
  'book',
  'audiobook',
  'course',
  'paper',
  'podcast',
  'documentary',
  'tool',
  'other'
);

CREATE TYPE "difficulty_level" AS ENUM (
  'beginner',
  'intermediate',
  'advanced',
  'all_levels'
);

CREATE TYPE "content_provider" AS ENUM (
  'manual',
  'youtube',
  'openalex',
  'crossref',
  'arxiv',
  'open_library',
  'gutenberg',
  'librivox',
  'internet_archive',
  'rss'
);

CREATE TYPE "access_type" AS ENUM (
  'open',
  'account_required',
  'paywalled',
  'ateion_premium'
);

CREATE TYPE "content_tier" AS ENUM (
  'free',
  'premium'
);

CREATE TYPE "workflow_status" AS ENUM (
  'draft',
  'in_review',
  'rights_check',
  'approved',
  'published',
  'archived'
);

CREATE TYPE "rights_status" AS ENUM (
  'unchecked',
  'cleared',
  'restricted',
  'takedown'
);

CREATE TYPE "link_status" AS ENUM (
  'unknown',
  'ok',
  'broken',
  'redirected'
);

CREATE TYPE "relation_type" AS ENUM (
  'related',
  'interdisciplinary'
);

CREATE TYPE "report_type" AS ENUM (
  'takedown',
  'broken_link',
  'topic_request'
);

CREATE TYPE "report_status" AS ENUM (
  'open',
  'in_progress',
  'resolved',
  'rejected'
);

CREATE TYPE "collection_type" AS ENUM (
  'personal',
  'curated',
  'teacher'
);

CREATE TYPE "progress_status" AS ENUM (
  'not_started',
  'in_progress',
  'completed'
);

CREATE TYPE "billing_interval" AS ENUM (
  'month',
  'year'
);

CREATE TYPE "entitlement_source" AS ENUM (
  'payment',
  'beta_cohort',
  'institution_code',
  'admin_grant'
);

CREATE TYPE "entitlement_status" AS ENUM (
  'active',
  'expired',
  'revoked'
);

CREATE TYPE "code_status" AS ENUM (
  'issued',
  'redeemed',
  'expired',
  'revoked'
);

CREATE TYPE "payment_gateway" AS ENUM (
  'razorpay',
  'cashfree'
);

CREATE TYPE "payment_status" AS ENUM (
  'created',
  'paid',
  'failed',
  'refunded'
);

CREATE TYPE "subscription_status" AS ENUM (
  'pending',
  'active',
  'past_due',
  'cancelled',
  'expired'
);

CREATE TYPE "job_status" AS ENUM (
  'running',
  'succeeded',
  'failed'
);

CREATE TABLE "users" (
  "id" uuid PRIMARY KEY DEFAULT (gen_random_uuid()),
  "email" citext UNIQUE NOT NULL,
  "email_verified_at" timestamptz,
  "password_hash" text,
  "display_name" varchar(120) NOT NULL,
  "status" user_status NOT NULL DEFAULT 'active',
  "adult_declared_at" timestamptz,
  "terms_accepted_at" timestamptz,
  "terms_version" varchar(20),
  "last_login_at" timestamptz,
  "mfa_secret_encrypted" text,
  "mfa_enabled_at" timestamptz,
  "mfa_last_used_step" integer,
  "created_at" timestamptz NOT NULL DEFAULT (now()),
  "updated_at" timestamptz NOT NULL DEFAULT (now()),
  "deleted_at" timestamptz
);

CREATE TABLE "accounts" (
  "id" uuid PRIMARY KEY DEFAULT (gen_random_uuid()),
  "user_id" uuid NOT NULL,
  "provider" varchar(30) NOT NULL,
  "provider_account_id" varchar(255) NOT NULL,
  "created_at" timestamptz NOT NULL DEFAULT (now())
);

CREATE TABLE "auth_tokens" (
  "id" uuid PRIMARY KEY DEFAULT (gen_random_uuid()),
  "user_id" uuid NOT NULL,
  "purpose" auth_token_purpose NOT NULL,
  "token_hash" text UNIQUE NOT NULL,
  "expires_at" timestamptz NOT NULL,
  "used_at" timestamptz,
  "created_at" timestamptz NOT NULL DEFAULT (now())
);

CREATE TABLE "user_roles" (
  "user_id" uuid NOT NULL,
  "role" platform_role NOT NULL,
  "granted_by" uuid,
  "granted_at" timestamptz NOT NULL DEFAULT (now()),
  PRIMARY KEY ("user_id", "role")
);

CREATE TABLE "rate_limit_hits" (
  "bucket" varchar(40) NOT NULL,
  "key_hash" varchar(64) NOT NULL,
  "window_start" timestamptz NOT NULL,
  "hit_count" int NOT NULL DEFAULT 1,
  PRIMARY KEY ("bucket", "key_hash", "window_start")
);

CREATE TABLE "audit_logs" (
  "id" uuid PRIMARY KEY DEFAULT (gen_random_uuid()),
  "actor_user_id" uuid,
  "institution_id" uuid,
  "action" varchar(80) NOT NULL,
  "entity_type" varchar(40),
  "entity_id" uuid,
  "metadata" jsonb,
  "created_at" timestamptz NOT NULL DEFAULT (now())
);

CREATE TABLE "institutions" (
  "id" uuid PRIMARY KEY DEFAULT (gen_random_uuid()),
  "name" varchar(200) NOT NULL,
  "slug" varchar(80) UNIQUE NOT NULL,
  "logo_url" text,
  "theme" jsonb,
  "welcome_message" text,
  "status" institution_status NOT NULL DEFAULT 'active',
  "created_at" timestamptz NOT NULL DEFAULT (now()),
  "updated_at" timestamptz NOT NULL DEFAULT (now())
);

CREATE TABLE "cohorts" (
  "id" uuid PRIMARY KEY DEFAULT (gen_random_uuid()),
  "institution_id" uuid NOT NULL,
  "name" varchar(120) NOT NULL,
  "created_at" timestamptz NOT NULL DEFAULT (now())
);

CREATE TABLE "institution_members" (
  "id" uuid PRIMARY KEY DEFAULT (gen_random_uuid()),
  "institution_id" uuid NOT NULL,
  "user_id" uuid NOT NULL,
  "member_role" member_role NOT NULL DEFAULT 'student',
  "cohort_id" uuid,
  "joined_at" timestamptz NOT NULL DEFAULT (now()),
  "expires_at" timestamptz
);

CREATE TABLE "institution_licences" (
  "id" uuid PRIMARY KEY DEFAULT (gen_random_uuid()),
  "institution_id" uuid NOT NULL,
  "plan_id" uuid NOT NULL,
  "seats" int NOT NULL,
  "starts_at" timestamptz NOT NULL,
  "ends_at" timestamptz NOT NULL,
  "created_at" timestamptz NOT NULL DEFAULT (now())
);

CREATE TABLE "access_codes" (
  "id" uuid PRIMARY KEY DEFAULT (gen_random_uuid()),
  "institution_id" uuid NOT NULL,
  "licence_id" uuid NOT NULL,
  "username" varchar(100) NOT NULL,
  "code_hash" text NOT NULL,
  "status" code_status NOT NULL DEFAULT 'issued',
  "failed_attempts" smallint NOT NULL DEFAULT 0,
  "locked_until" timestamptz,
  "redeemed_by" uuid,
  "redeemed_at" timestamptz,
  "expires_at" timestamptz,
  "created_at" timestamptz NOT NULL DEFAULT (now())
);

CREATE TABLE "categories" (
  "id" uuid PRIMARY KEY DEFAULT (gen_random_uuid()),
  "parent_id" uuid,
  "name" varchar(120) NOT NULL,
  "slug" varchar(140) UNIQUE NOT NULL,
  "description" text,
  "sort_order" int NOT NULL DEFAULT 0,
  "is_live" boolean NOT NULL DEFAULT true,
  "created_at" timestamptz NOT NULL DEFAULT (now())
);

CREATE TABLE "licences" (
  "id" uuid PRIMARY KEY DEFAULT (gen_random_uuid()),
  "code" varchar(40) UNIQUE NOT NULL,
  "name" varchar(120) NOT NULL,
  "url" text,
  "allows_commercial" boolean NOT NULL DEFAULT false,
  "requires_attribution" boolean NOT NULL DEFAULT true
);

CREATE TABLE "creators" (
  "id" uuid PRIMARY KEY DEFAULT (gen_random_uuid()),
  "name" varchar(200) NOT NULL,
  "slug" varchar(220) UNIQUE NOT NULL,
  "website_url" text,
  "created_at" timestamptz NOT NULL DEFAULT (now())
);

CREATE TABLE "tags" (
  "id" uuid PRIMARY KEY DEFAULT (gen_random_uuid()),
  "name" varchar(80) UNIQUE NOT NULL,
  "slug" varchar(100) UNIQUE NOT NULL
);

CREATE TABLE "resources" (
  "id" uuid PRIMARY KEY DEFAULT (gen_random_uuid()),
  "title" varchar(300) NOT NULL,
  "slug" varchar(220) UNIQUE NOT NULL,
  "summary" text,
  "format" resource_format NOT NULL,
  "difficulty" difficulty_level NOT NULL DEFAULT 'all_levels',
  "language" varchar(8) NOT NULL DEFAULT 'en',
  "provider" content_provider NOT NULL DEFAULT 'manual',
  "source_name" varchar(160),
  "external_url" text NOT NULL,
  "thumbnail_url" text,
  "access_type" access_type NOT NULL DEFAULT 'open',
  "tier" content_tier NOT NULL DEFAULT 'free',
  "licence_id" uuid,
  "rights_status" rights_status NOT NULL DEFAULT 'unchecked',
  "rights_notes" text,
  "workflow_status" workflow_status NOT NULL DEFAULT 'draft',
  "curation_score" numeric(4,2),
  "details" jsonb,
  "link_status" link_status NOT NULL DEFAULT 'unknown',
  "link_checked_at" timestamptz,
  "link_fail_count" smallint NOT NULL DEFAULT 0,
  "search_vector" tsvector GENERATED ALWAYS AS (
    setweight(to_tsvector('english', coalesce("title", '')), 'A') ||
    setweight(to_tsvector('english', coalesce("summary", '')), 'B')
  ) STORED,
  "created_by" uuid,
  "published_at" timestamptz,
  "created_at" timestamptz NOT NULL DEFAULT (now()),
  "updated_at" timestamptz NOT NULL DEFAULT (now())
);

CREATE TABLE "resource_categories" (
  "resource_id" uuid NOT NULL,
  "category_id" uuid NOT NULL,
  "is_primary" boolean NOT NULL DEFAULT false,
  PRIMARY KEY ("resource_id", "category_id")
);

CREATE TABLE "resource_tags" (
  "resource_id" uuid NOT NULL,
  "tag_id" uuid NOT NULL,
  PRIMARY KEY ("resource_id", "tag_id")
);

CREATE TABLE "resource_creators" (
  "resource_id" uuid NOT NULL,
  "creator_id" uuid NOT NULL,
  "position" smallint NOT NULL DEFAULT 0,
  PRIMARY KEY ("resource_id", "creator_id")
);

CREATE TABLE "resource_chapters" (
  "id" uuid PRIMARY KEY DEFAULT (gen_random_uuid()),
  "resource_id" uuid NOT NULL,
  "position" int NOT NULL,
  "title" varchar(300) NOT NULL,
  "audio_url" text NOT NULL,
  "duration_seconds" int
);

CREATE TABLE "resource_links" (
  "id" uuid PRIMARY KEY DEFAULT (gen_random_uuid()),
  "from_resource_id" uuid NOT NULL,
  "to_resource_id" uuid NOT NULL,
  "relation" relation_type NOT NULL DEFAULT 'related',
  "why_text" text,
  "created_by" uuid,
  "created_at" timestamptz NOT NULL DEFAULT (now())
);

CREATE TABLE "youtube_videos" (
  "id" uuid PRIMARY KEY DEFAULT (gen_random_uuid()),
  "resource_id" uuid UNIQUE NOT NULL,
  "video_id" varchar(11) UNIQUE NOT NULL,
  "last_requested_at" timestamptz,
  "created_at" timestamptz NOT NULL DEFAULT (now())
);

CREATE TABLE "youtube_metadata_cache" (
  "id" uuid PRIMARY KEY DEFAULT (gen_random_uuid()),
  "youtube_video_id" uuid UNIQUE NOT NULL,
  "snippet" jsonb,
  "content_details" jsonb,
  "status" jsonb,
  "etag" varchar(100),
  "fetched_at" timestamptz NOT NULL DEFAULT (now()),
  "expires_at" timestamptz NOT NULL,
  "refresh_failures" smallint NOT NULL DEFAULT 0
);

CREATE TABLE "resource_workflow_events" (
  "id" uuid PRIMARY KEY DEFAULT (gen_random_uuid()),
  "resource_id" uuid NOT NULL,
  "from_status" workflow_status,
  "to_status" workflow_status NOT NULL,
  "actor_user_id" uuid,
  "note" text,
  "created_at" timestamptz NOT NULL DEFAULT (now())
);

CREATE TABLE "reports" (
  "id" uuid PRIMARY KEY DEFAULT (gen_random_uuid()),
  "report_type" report_type NOT NULL,
  "resource_id" uuid,
  "reporter_user_id" uuid,
  "reporter_name" varchar(120),
  "reporter_email" citext,
  "message" text NOT NULL,
  "status" report_status NOT NULL DEFAULT 'open',
  "handled_by" uuid,
  "resolved_at" timestamptz,
  "created_at" timestamptz NOT NULL DEFAULT (now())
);

CREATE TABLE "user_resources" (
  "user_id" uuid NOT NULL,
  "resource_id" uuid NOT NULL,
  "is_saved" boolean NOT NULL DEFAULT false,
  "saved_at" timestamptz,
  "status" progress_status NOT NULL DEFAULT 'not_started',
  "completed_at" timestamptz,
  "note" text,
  "last_viewed_at" timestamptz,
  "resume_chapter_id" uuid,
  "resume_position_seconds" int,
  "created_at" timestamptz NOT NULL DEFAULT (now()),
  "updated_at" timestamptz NOT NULL DEFAULT (now()),
  PRIMARY KEY ("user_id", "resource_id")
);

CREATE TABLE "collections" (
  "id" uuid PRIMARY KEY DEFAULT (gen_random_uuid()),
  "owner_user_id" uuid NOT NULL,
  "institution_id" uuid,
  "collection_type" collection_type NOT NULL,
  "title" varchar(200) NOT NULL,
  "slug" varchar(220) UNIQUE,
  "description" text,
  "is_featured" boolean NOT NULL DEFAULT false,
  "featured_rank" smallint,
  "created_at" timestamptz NOT NULL DEFAULT (now()),
  "updated_at" timestamptz NOT NULL DEFAULT (now())
);

CREATE TABLE "collection_items" (
  "collection_id" uuid NOT NULL,
  "resource_id" uuid NOT NULL,
  "position" int NOT NULL DEFAULT 0,
  "note" text,
  "added_at" timestamptz NOT NULL DEFAULT (now()),
  PRIMARY KEY ("collection_id", "resource_id")
);

CREATE TABLE "collection_shares" (
  "collection_id" uuid NOT NULL,
  "cohort_id" uuid NOT NULL,
  "shared_by" uuid,
  "shared_at" timestamptz NOT NULL DEFAULT (now()),
  PRIMARY KEY ("collection_id", "cohort_id")
);

CREATE TABLE "pathways" (
  "id" uuid PRIMARY KEY DEFAULT (gen_random_uuid()),
  "title" varchar(200) NOT NULL,
  "slug" varchar(220) UNIQUE NOT NULL,
  "description" text,
  "category_id" uuid,
  "difficulty" difficulty_level NOT NULL DEFAULT 'all_levels',
  "workflow_status" workflow_status NOT NULL DEFAULT 'draft',
  "created_by" uuid,
  "created_at" timestamptz NOT NULL DEFAULT (now()),
  "updated_at" timestamptz NOT NULL DEFAULT (now())
);

CREATE TABLE "pathway_stages" (
  "id" uuid PRIMARY KEY DEFAULT (gen_random_uuid()),
  "pathway_id" uuid NOT NULL,
  "position" int NOT NULL,
  "title" varchar(200) NOT NULL,
  "description" text
);

CREATE TABLE "pathway_items" (
  "stage_id" uuid NOT NULL,
  "resource_id" uuid NOT NULL,
  "position" int NOT NULL DEFAULT 0,
  "is_optional" boolean NOT NULL DEFAULT false,
  PRIMARY KEY ("stage_id", "resource_id")
);

CREATE TABLE "pathway_enrollments" (
  "user_id" uuid NOT NULL,
  "pathway_id" uuid NOT NULL,
  "started_at" timestamptz NOT NULL DEFAULT (now()),
  "completed_at" timestamptz,
  PRIMARY KEY ("user_id", "pathway_id")
);

CREATE TABLE "user_interests" (
  "user_id" uuid NOT NULL,
  "category_id" uuid NOT NULL,
  "created_at" timestamptz NOT NULL DEFAULT (now()),
  PRIMARY KEY ("user_id", "category_id")
);

CREATE TABLE "search_synonyms" (
  "id" uuid PRIMARY KEY DEFAULT (gen_random_uuid()),
  "term" varchar(80) NOT NULL,
  "synonym" varchar(80) NOT NULL
);

CREATE TABLE "search_logs" (
  "id" uuid PRIMARY KEY DEFAULT (gen_random_uuid()),
  "user_id" uuid,
  "query_text" varchar(300) NOT NULL,
  "result_count" int NOT NULL,
  "created_at" timestamptz NOT NULL DEFAULT (now())
);

CREATE TABLE "plans" (
  "id" uuid PRIMARY KEY DEFAULT (gen_random_uuid()),
  "code" varchar(40) UNIQUE NOT NULL,
  "name" varchar(120) NOT NULL,
  "description" text,
  "price_paise" int NOT NULL DEFAULT 0,
  "currency" char(3) NOT NULL DEFAULT 'INR',
  "billing_interval" billing_interval,
  "features" jsonb,
  "is_public" boolean NOT NULL DEFAULT true,
  "is_active" boolean NOT NULL DEFAULT true,
  "created_at" timestamptz NOT NULL DEFAULT (now()),
  "updated_at" timestamptz NOT NULL DEFAULT (now())
);

CREATE TABLE "beta_cohorts" (
  "id" uuid PRIMARY KEY DEFAULT (gen_random_uuid()),
  "name" varchar(120) NOT NULL,
  "plan_id" uuid NOT NULL,
  "access_ends_at" timestamptz NOT NULL,
  "max_members" int,
  "created_at" timestamptz NOT NULL DEFAULT (now())
);

CREATE TABLE "entitlements" (
  "id" uuid PRIMARY KEY DEFAULT (gen_random_uuid()),
  "user_id" uuid NOT NULL,
  "plan_id" uuid NOT NULL,
  "source" entitlement_source NOT NULL,
  "status" entitlement_status NOT NULL DEFAULT 'active',
  "starts_at" timestamptz NOT NULL DEFAULT (now()),
  "ends_at" timestamptz,
  "granted_by" uuid,
  "beta_cohort_id" uuid,
  "licence_id" uuid,
  "access_code_id" uuid UNIQUE,
  "subscription_id" uuid,
  "revoked_at" timestamptz,
  "created_at" timestamptz NOT NULL DEFAULT (now())
);

CREATE TABLE "subscriptions" (
  "id" uuid PRIMARY KEY DEFAULT (gen_random_uuid()),
  "user_id" uuid NOT NULL,
  "plan_id" uuid NOT NULL,
  "gateway" payment_gateway NOT NULL,
  "gateway_subscription_id" varchar(100) UNIQUE NOT NULL,
  "status" subscription_status NOT NULL DEFAULT 'pending',
  "current_period_start" timestamptz,
  "current_period_end" timestamptz,
  "cancel_at_period_end" boolean NOT NULL DEFAULT false,
  "created_at" timestamptz NOT NULL DEFAULT (now()),
  "updated_at" timestamptz NOT NULL DEFAULT (now())
);

CREATE TABLE "payments" (
  "id" uuid PRIMARY KEY DEFAULT (gen_random_uuid()),
  "user_id" uuid NOT NULL,
  "plan_id" uuid NOT NULL,
  "subscription_id" uuid,
  "gateway" payment_gateway NOT NULL,
  "gateway_order_id" varchar(100) UNIQUE NOT NULL,
  "gateway_payment_id" varchar(100) UNIQUE,
  "amount_paise" int NOT NULL,
  "gst_paise" int NOT NULL DEFAULT 0,
  "currency" char(3) NOT NULL DEFAULT 'INR',
  "status" payment_status NOT NULL DEFAULT 'created',
  "is_test" boolean NOT NULL DEFAULT true,
  "paid_at" timestamptz,
  "invoice_number" varchar(40) UNIQUE,
  "invoiced_at" timestamptz,
  "billing_name" varchar(200),
  "billing_gstin" varchar(15),
  "billing_address" jsonb,
  "created_at" timestamptz NOT NULL DEFAULT (now())
);

CREATE TABLE "payment_webhook_events" (
  "id" uuid PRIMARY KEY DEFAULT (gen_random_uuid()),
  "gateway" payment_gateway NOT NULL,
  "event_id" varchar(100) NOT NULL,
  "payload" jsonb NOT NULL,
  "received_at" timestamptz NOT NULL DEFAULT (now()),
  "processed_at" timestamptz,
  "error" text
);

CREATE TABLE "originals" (
  "id" uuid PRIMARY KEY DEFAULT (gen_random_uuid()),
  "title" varchar(300) NOT NULL,
  "slug" varchar(220) UNIQUE NOT NULL,
  "summary" text,
  "body" text,
  "cover_image_url" text,
  "embed_url" text,
  "tier" content_tier NOT NULL DEFAULT 'premium',
  "workflow_status" workflow_status NOT NULL DEFAULT 'draft',
  "author_user_id" uuid,
  "published_at" timestamptz,
  "created_at" timestamptz NOT NULL DEFAULT (now()),
  "updated_at" timestamptz NOT NULL DEFAULT (now())
);

CREATE TABLE "job_runs" (
  "id" uuid PRIMARY KEY DEFAULT (gen_random_uuid()),
  "job_name" varchar(60) NOT NULL,
  "status" job_status NOT NULL DEFAULT 'running',
  "started_at" timestamptz NOT NULL DEFAULT (now()),
  "finished_at" timestamptz,
  "stats" jsonb,
  "error" text
);

CREATE INDEX ON "users" ("status");

CREATE INDEX ON "users" ("created_at");

CREATE UNIQUE INDEX "uq_accounts_provider_account" ON "accounts" ("provider", "provider_account_id");

CREATE INDEX ON "accounts" ("user_id");

CREATE INDEX ON "auth_tokens" ("user_id", "purpose");

CREATE INDEX ON "auth_tokens" ("expires_at");

CREATE INDEX ON "user_roles" ("role");

CREATE INDEX ON "rate_limit_hits" ("window_start");

CREATE INDEX ON "audit_logs" ("actor_user_id", "created_at");

CREATE INDEX ON "audit_logs" ("entity_type", "entity_id");

CREATE INDEX ON "audit_logs" ("institution_id", "created_at");

CREATE INDEX ON "audit_logs" ("created_at");

CREATE UNIQUE INDEX ON "cohorts" ("institution_id", "name");

CREATE UNIQUE INDEX "uq_cohorts_institution_id_id" ON "cohorts" ("institution_id", "id");

CREATE UNIQUE INDEX ON "institution_members" ("institution_id", "user_id");

CREATE INDEX ON "institution_members" ("user_id");

CREATE INDEX ON "institution_members" ("institution_id", "member_role");

CREATE INDEX ON "institution_members" ("cohort_id");

CREATE INDEX ON "institution_members" ("expires_at");

CREATE INDEX ON "institution_licences" ("institution_id", "ends_at");

CREATE INDEX ON "institution_licences" ("plan_id");

CREATE UNIQUE INDEX "uq_access_codes_institution_username" ON "access_codes" ("institution_id", "username");

CREATE INDEX ON "access_codes" ("licence_id", "status");

CREATE INDEX ON "access_codes" ("redeemed_by");

CREATE INDEX ON "access_codes" ("expires_at");

CREATE INDEX ON "categories" ("parent_id", "sort_order");

CREATE UNIQUE INDEX "uq_resources_external_url" ON "resources" ("external_url");

CREATE INDEX ON "resources" ("workflow_status", "published_at");

CREATE INDEX ON "resources" ("format");

CREATE INDEX ON "resources" ("difficulty");

CREATE INDEX ON "resources" ("provider");

CREATE INDEX ON "resources" ("tier");

CREATE INDEX ON "resources" ("licence_id");

CREATE INDEX ON "resources" ("link_status", "link_checked_at");

CREATE INDEX ON "resources" ("curation_score");

CREATE INDEX ON "resources" ("created_by");

CREATE INDEX ON "resource_categories" ("category_id");

CREATE INDEX ON "resource_tags" ("tag_id");

CREATE INDEX ON "resource_creators" ("creator_id");

CREATE UNIQUE INDEX ON "resource_chapters" ("resource_id", "position");

CREATE UNIQUE INDEX ON "resource_links" ("from_resource_id", "to_resource_id", "relation");

CREATE INDEX ON "resource_links" ("to_resource_id");

CREATE INDEX ON "youtube_videos" ("last_requested_at");

CREATE INDEX ON "youtube_metadata_cache" ("fetched_at");

CREATE INDEX ON "youtube_metadata_cache" ("expires_at");

CREATE INDEX ON "resource_workflow_events" ("resource_id", "created_at");

CREATE INDEX ON "resource_workflow_events" ("actor_user_id");

CREATE INDEX ON "reports" ("status", "report_type", "created_at");

CREATE INDEX ON "reports" ("resource_id");

CREATE INDEX ON "reports" ("reporter_user_id");

CREATE INDEX ON "user_resources" ("user_id", "last_viewed_at");

CREATE INDEX ON "user_resources" ("resource_id", "status");

CREATE INDEX ON "collections" ("owner_user_id", "collection_type");

CREATE INDEX ON "collections" ("institution_id");

CREATE INDEX ON "collections" ("is_featured", "featured_rank");

CREATE INDEX ON "collection_items" ("resource_id");

CREATE INDEX ON "collection_shares" ("cohort_id");

CREATE INDEX ON "pathways" ("workflow_status");

CREATE INDEX ON "pathways" ("category_id");

CREATE UNIQUE INDEX ON "pathway_stages" ("pathway_id", "position");

CREATE INDEX ON "pathway_items" ("resource_id");

CREATE INDEX ON "pathway_enrollments" ("pathway_id");

CREATE INDEX ON "user_interests" ("category_id");

CREATE UNIQUE INDEX ON "search_synonyms" ("term", "synonym");

CREATE INDEX ON "search_synonyms" ("synonym");

CREATE INDEX ON "search_logs" ("created_at");

CREATE INDEX ON "search_logs" ("result_count", "created_at");

CREATE INDEX "idx_entitlements_gate_check" ON "entitlements" ("user_id", "status", "ends_at");

CREATE INDEX ON "entitlements" ("ends_at");

CREATE INDEX ON "entitlements" ("beta_cohort_id");

CREATE INDEX ON "entitlements" ("licence_id");

CREATE INDEX ON "entitlements" ("subscription_id");

CREATE INDEX ON "entitlements" ("plan_id");

CREATE INDEX ON "subscriptions" ("user_id", "status");

CREATE INDEX ON "subscriptions" ("status", "current_period_end");

CREATE INDEX ON "subscriptions" ("plan_id");

CREATE INDEX ON "payments" ("user_id", "created_at");

CREATE INDEX ON "payments" ("subscription_id");

CREATE INDEX ON "payments" ("status");

CREATE INDEX ON "payments" ("plan_id");

CREATE UNIQUE INDEX "uq_webhook_gateway_event" ON "payment_webhook_events" ("gateway", "event_id");

CREATE INDEX ON "originals" ("workflow_status", "published_at");

CREATE INDEX ON "originals" ("author_user_id");

CREATE INDEX ON "job_runs" ("job_name", "started_at");

COMMENT ON COLUMN "users"."email" IS 'case-insensitive; requires citext extension';

COMMENT ON COLUMN "users"."password_hash" IS 'argon2/bcrypt hash; NULL for Google-only accounts';

COMMENT ON COLUMN "users"."adult_declared_at" IS '18+ declaration time; required for individual sign-up';

COMMENT ON COLUMN "users"."deleted_at" IS 'soft delete; anonymise personal fields when set';

COMMENT ON TABLE "accounts" IS 'Auth.js OAuth link. Sessions use JWT, so no sessions table.';

COMMENT ON COLUMN "accounts"."provider" IS 'google (credentials login needs no row)';

COMMENT ON COLUMN "auth_tokens"."token_hash" IS 'store only a hash, never the raw token';

COMMENT ON TABLE "user_roles" IS 'Platform-wide roles. A user can hold several. Every user gets learner at sign-up.';

COMMENT ON TABLE "rate_limit_hits" IS 'Postgres rate limiting (no Redis). Upsert and increment; delete rows older than 1 day.';

COMMENT ON COLUMN "rate_limit_hits"."bucket" IS 'e.g. login, waitlist, code_redeem';

COMMENT ON COLUMN "rate_limit_hits"."key_hash" IS 'hash of ip or username, never raw';

COMMENT ON COLUMN "audit_logs"."action" IS 'role.grant, entitlement.grant, code.issue, report.export ...';

COMMENT ON COLUMN "institutions"."theme" IS 'co-branding colours';

COMMENT ON TABLE "institution_members" IS 'Institution-scoped role. cohort must belong to the same institution (composite FK).';

COMMENT ON COLUMN "institution_members"."expires_at" IS 'account expiry job ends access';

COMMENT ON TABLE "institution_licences" IS 'Seats used = active entitlements with this licence_id.';

COMMENT ON TABLE "access_codes" IS 'One-time, per-username. A code only validates together with its own username.';

COMMENT ON COLUMN "access_codes"."username" IS 'roster username this code belongs to';

COMMENT ON COLUMN "access_codes"."code_hash" IS 'hashed; shown once at generation';

COMMENT ON COLUMN "categories"."parent_id" IS 'NULL = top level; two levels only';

COMMENT ON COLUMN "categories"."is_live" IS 'false = shown as coming soon';

COMMENT ON COLUMN "licences"."code" IS 'e.g. CC-BY-4.0, public-domain, all-rights-reserved';

COMMENT ON COLUMN "licences"."allows_commercial" IS 'false blocks the item from premium bundles';

COMMENT ON TABLE "creators" IS 'Editor-entered authors and creators. Do not copy YouTube channel names here; they live only in the cache.';

COMMENT ON COLUMN "resources"."title" IS 'OUR title. For YouTube items it is editor-written, never copied from the API';

COMMENT ON COLUMN "resources"."summary" IS 'OUR editorial summary; never an API description';

COMMENT ON COLUMN "resources"."source_name" IS 'publisher or site name, e.g. MIT OpenCourseWare';

COMMENT ON COLUMN "resources"."external_url" IS 'link to the original; the access button target';

COMMENT ON COLUMN "resources"."thumbnail_url" IS 'own or non-YouTube image only. Must be NULL for YouTube (see CHECK in extras.sql)';

COMMENT ON COLUMN "resources"."access_type" IS 'drives the honest access buttons';

COMMENT ON COLUMN "resources"."tier" IS 'premium = server-side entitlement gate';

COMMENT ON COLUMN "resources"."details" IS 'format extras we own: doi, isbn, page count, duration. Never YouTube API data';

COMMENT ON COLUMN "resources"."search_vector" IS 'GENERATED from title + summary; GIN index in extras.sql';

COMMENT ON TABLE "resource_categories" IS 'Many categories per resource enables interdisciplinary browsing. One primary per resource (partial unique index in extras.sql).';

COMMENT ON TABLE "resource_chapters" IS 'Audiobook chapters only. Not used for video.';

COMMENT ON COLUMN "resource_chapters"."audio_url" IS 'external permitted source (LibriVox, Internet Archive); we do not host media';

COMMENT ON COLUMN "resource_links"."why_text" IS 'the "why this" line for interdisciplinary links';

COMMENT ON TABLE "youtube_videos" IS 'PERMANENT side. Only the ID and our mapping to our own resource. Playback = official IFrame Player embed built from video_id.';

COMMENT ON COLUMN "youtube_videos"."video_id" IS 'raw YouTube video ID: an identifier, stored permanently';

COMMENT ON COLUMN "youtube_videos"."last_requested_at" IS 'set when a user or feed asks for this video; drives lazy refresh';

COMMENT ON TABLE "youtube_metadata_cache" IS 'EXPIRING side. Refresh rows older than 29 days (lazily, batches of 50 IDs per videos.list call)
or delete at 30 days. Never copy these fields into resources, search_vector, exports or backups
that outlive 30 days. View counts are deliberately not stored.
';

COMMENT ON COLUMN "youtube_metadata_cache"."snippet" IS 'title, description, channel, thumbnails';

COMMENT ON COLUMN "youtube_metadata_cache"."expires_at" IS 'fetched_at + 30 days at most (CHECK in extras.sql)';

COMMENT ON TABLE "resource_workflow_events" IS 'Audit trail for Draft, Review, Rights check, Approve, Publish.';

COMMENT ON TABLE "reports" IS 'Takedown complaints, broken-link reports and topic requests in one queue.';

COMMENT ON COLUMN "reports"."resource_id" IS 'NULL for topic requests';

COMMENT ON TABLE "user_resources" IS 'One row per user per resource: saved list, recently viewed, progress, note and audiobook resume point.';

COMMENT ON TABLE "collections" IS 'personal = learner folders, curated = editorial/homepage, teacher = shared to cohorts.';

COMMENT ON COLUMN "collections"."institution_id" IS 'set for teacher collections';

COMMENT ON COLUMN "collections"."slug" IS 'curated collections only';

COMMENT ON TABLE "pathway_items" IS 'User progress is derived from user_resources.status; no separate progress table.';

COMMENT ON TABLE "user_interests" IS 'Adjustable interests for rule-based recommendations.';

COMMENT ON TABLE "search_logs" IS 'Zero-result log and basic analytics. Delete rows after about 90 days.';

COMMENT ON COLUMN "plans"."price_paise" IS 'GST-inclusive, in paise';

COMMENT ON COLUMN "plans"."billing_interval" IS 'NULL for free or institution plans';

COMMENT ON COLUMN "plans"."features" IS 'perks flags incl. Media House and Journalism ecosystem perks';

COMMENT ON COLUMN "plans"."is_public" IS 'false = institution or beta only';

COMMENT ON TABLE "entitlements" IS 'Single source of truth for premium access. Server-side gate: any row with status active and starts_at <= now() < ends_at.';

COMMENT ON COLUMN "entitlements"."access_code_id" IS 'one code grants at most one entitlement';

COMMENT ON COLUMN "payments"."is_test" IS 'sandbox until go-live';

COMMENT ON COLUMN "payments"."invoice_number" IS 'GST invoice number; PDF is generated on demand, not stored';

COMMENT ON TABLE "payment_webhook_events" IS 'Idempotency: insert first, process once.';

COMMENT ON TABLE "originals" IS 'ATEION Originals: separate model, hidden until published rows exist.';

COMMENT ON COLUMN "originals"."body" IS 'our own markdown content';

COMMENT ON COLUMN "originals"."embed_url" IS 'external embed only (YouTube IFrame etc.); nothing hosted by us';

COMMENT ON TABLE "job_runs" IS 'Run log. Doubles as evidence that the 30-day YouTube purge actually ran.';

COMMENT ON COLUMN "job_runs"."job_name" IS 'youtube_cache_purge, youtube_cache_refresh, link_health, entitlement_expiry';

ALTER TABLE "accounts" ADD FOREIGN KEY ("user_id") REFERENCES "users" ("id") ON DELETE CASCADE DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "auth_tokens" ADD FOREIGN KEY ("user_id") REFERENCES "users" ("id") ON DELETE CASCADE DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "user_roles" ADD FOREIGN KEY ("user_id") REFERENCES "users" ("id") ON DELETE CASCADE DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "user_roles" ADD FOREIGN KEY ("granted_by") REFERENCES "users" ("id") ON DELETE SET NULL DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "audit_logs" ADD FOREIGN KEY ("actor_user_id") REFERENCES "users" ("id") ON DELETE SET NULL DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "audit_logs" ADD FOREIGN KEY ("institution_id") REFERENCES "institutions" ("id") ON DELETE SET NULL DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "cohorts" ADD FOREIGN KEY ("institution_id") REFERENCES "institutions" ("id") ON DELETE CASCADE DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "institution_members" ADD FOREIGN KEY ("institution_id") REFERENCES "institutions" ("id") ON DELETE CASCADE DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "institution_members" ADD FOREIGN KEY ("user_id") REFERENCES "users" ("id") ON DELETE CASCADE DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "institution_members" ADD FOREIGN KEY ("institution_id", "cohort_id") REFERENCES "cohorts" ("institution_id", "id") ON DELETE NO ACTION DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "institution_licences" ADD FOREIGN KEY ("institution_id") REFERENCES "institutions" ("id") ON DELETE CASCADE DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "institution_licences" ADD FOREIGN KEY ("plan_id") REFERENCES "plans" ("id") ON DELETE RESTRICT DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "access_codes" ADD FOREIGN KEY ("institution_id") REFERENCES "institutions" ("id") ON DELETE CASCADE DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "access_codes" ADD FOREIGN KEY ("licence_id") REFERENCES "institution_licences" ("id") ON DELETE CASCADE DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "access_codes" ADD FOREIGN KEY ("redeemed_by") REFERENCES "users" ("id") ON DELETE SET NULL DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "categories" ADD FOREIGN KEY ("parent_id") REFERENCES "categories" ("id") ON DELETE RESTRICT DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "resources" ADD FOREIGN KEY ("licence_id") REFERENCES "licences" ("id") ON DELETE RESTRICT DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "resources" ADD FOREIGN KEY ("created_by") REFERENCES "users" ("id") ON DELETE SET NULL DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "resource_categories" ADD FOREIGN KEY ("resource_id") REFERENCES "resources" ("id") ON DELETE CASCADE DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "resource_categories" ADD FOREIGN KEY ("category_id") REFERENCES "categories" ("id") ON DELETE CASCADE DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "resource_tags" ADD FOREIGN KEY ("resource_id") REFERENCES "resources" ("id") ON DELETE CASCADE DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "resource_tags" ADD FOREIGN KEY ("tag_id") REFERENCES "tags" ("id") ON DELETE CASCADE DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "resource_creators" ADD FOREIGN KEY ("resource_id") REFERENCES "resources" ("id") ON DELETE CASCADE DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "resource_creators" ADD FOREIGN KEY ("creator_id") REFERENCES "creators" ("id") ON DELETE CASCADE DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "resource_chapters" ADD FOREIGN KEY ("resource_id") REFERENCES "resources" ("id") ON DELETE CASCADE DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "resource_links" ADD FOREIGN KEY ("from_resource_id") REFERENCES "resources" ("id") ON DELETE CASCADE DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "resource_links" ADD FOREIGN KEY ("to_resource_id") REFERENCES "resources" ("id") ON DELETE CASCADE DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "resource_links" ADD FOREIGN KEY ("created_by") REFERENCES "users" ("id") ON DELETE SET NULL DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "youtube_videos" ADD FOREIGN KEY ("resource_id") REFERENCES "resources" ("id") ON DELETE CASCADE DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "youtube_metadata_cache" ADD FOREIGN KEY ("youtube_video_id") REFERENCES "youtube_videos" ("id") ON DELETE CASCADE DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "resource_workflow_events" ADD FOREIGN KEY ("resource_id") REFERENCES "resources" ("id") ON DELETE CASCADE DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "resource_workflow_events" ADD FOREIGN KEY ("actor_user_id") REFERENCES "users" ("id") ON DELETE SET NULL DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "reports" ADD FOREIGN KEY ("resource_id") REFERENCES "resources" ("id") ON DELETE SET NULL DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "reports" ADD FOREIGN KEY ("reporter_user_id") REFERENCES "users" ("id") ON DELETE SET NULL DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "reports" ADD FOREIGN KEY ("handled_by") REFERENCES "users" ("id") ON DELETE SET NULL DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "user_resources" ADD FOREIGN KEY ("user_id") REFERENCES "users" ("id") ON DELETE CASCADE DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "user_resources" ADD FOREIGN KEY ("resource_id") REFERENCES "resources" ("id") ON DELETE CASCADE DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "user_resources" ADD FOREIGN KEY ("resume_chapter_id") REFERENCES "resource_chapters" ("id") ON DELETE SET NULL DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "collections" ADD FOREIGN KEY ("owner_user_id") REFERENCES "users" ("id") ON DELETE CASCADE DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "collections" ADD FOREIGN KEY ("institution_id") REFERENCES "institutions" ("id") ON DELETE CASCADE DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "collection_items" ADD FOREIGN KEY ("collection_id") REFERENCES "collections" ("id") ON DELETE CASCADE DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "collection_items" ADD FOREIGN KEY ("resource_id") REFERENCES "resources" ("id") ON DELETE CASCADE DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "collection_shares" ADD FOREIGN KEY ("collection_id") REFERENCES "collections" ("id") ON DELETE CASCADE DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "collection_shares" ADD FOREIGN KEY ("cohort_id") REFERENCES "cohorts" ("id") ON DELETE CASCADE DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "collection_shares" ADD FOREIGN KEY ("shared_by") REFERENCES "users" ("id") ON DELETE SET NULL DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "pathways" ADD FOREIGN KEY ("category_id") REFERENCES "categories" ("id") ON DELETE SET NULL DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "pathways" ADD FOREIGN KEY ("created_by") REFERENCES "users" ("id") ON DELETE SET NULL DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "pathway_stages" ADD FOREIGN KEY ("pathway_id") REFERENCES "pathways" ("id") ON DELETE CASCADE DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "pathway_items" ADD FOREIGN KEY ("stage_id") REFERENCES "pathway_stages" ("id") ON DELETE CASCADE DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "pathway_items" ADD FOREIGN KEY ("resource_id") REFERENCES "resources" ("id") ON DELETE CASCADE DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "pathway_enrollments" ADD FOREIGN KEY ("user_id") REFERENCES "users" ("id") ON DELETE CASCADE DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "pathway_enrollments" ADD FOREIGN KEY ("pathway_id") REFERENCES "pathways" ("id") ON DELETE CASCADE DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "user_interests" ADD FOREIGN KEY ("user_id") REFERENCES "users" ("id") ON DELETE CASCADE DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "user_interests" ADD FOREIGN KEY ("category_id") REFERENCES "categories" ("id") ON DELETE CASCADE DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "search_logs" ADD FOREIGN KEY ("user_id") REFERENCES "users" ("id") ON DELETE SET NULL DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "beta_cohorts" ADD FOREIGN KEY ("plan_id") REFERENCES "plans" ("id") ON DELETE RESTRICT DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "entitlements" ADD FOREIGN KEY ("user_id") REFERENCES "users" ("id") ON DELETE CASCADE DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "entitlements" ADD FOREIGN KEY ("plan_id") REFERENCES "plans" ("id") ON DELETE RESTRICT DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "entitlements" ADD FOREIGN KEY ("granted_by") REFERENCES "users" ("id") ON DELETE SET NULL DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "entitlements" ADD FOREIGN KEY ("beta_cohort_id") REFERENCES "beta_cohorts" ("id") ON DELETE SET NULL DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "entitlements" ADD FOREIGN KEY ("licence_id") REFERENCES "institution_licences" ("id") ON DELETE SET NULL DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "entitlements" ADD FOREIGN KEY ("access_code_id") REFERENCES "access_codes" ("id") ON DELETE SET NULL DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "entitlements" ADD FOREIGN KEY ("subscription_id") REFERENCES "subscriptions" ("id") ON DELETE SET NULL DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "subscriptions" ADD FOREIGN KEY ("user_id") REFERENCES "users" ("id") ON DELETE CASCADE DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "subscriptions" ADD FOREIGN KEY ("plan_id") REFERENCES "plans" ("id") ON DELETE RESTRICT DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "payments" ADD FOREIGN KEY ("user_id") REFERENCES "users" ("id") ON DELETE RESTRICT DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "payments" ADD FOREIGN KEY ("plan_id") REFERENCES "plans" ("id") ON DELETE RESTRICT DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "payments" ADD FOREIGN KEY ("subscription_id") REFERENCES "subscriptions" ("id") ON DELETE SET NULL DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "originals" ADD FOREIGN KEY ("author_user_id") REFERENCES "users" ("id") ON DELETE SET NULL DEFERRABLE INITIALLY IMMEDIATE;

-- extras: search indexes and rules described in the column comments above

CREATE INDEX "idx_resources_search_vector" ON "resources" USING gin ("search_vector");

CREATE INDEX "idx_resources_title_trgm" ON "resources" USING gin ("title" gin_trgm_ops);

CREATE UNIQUE INDEX "uq_resource_primary_category" ON "resource_categories" ("resource_id") WHERE "is_primary";

ALTER TABLE "resources" ADD CONSTRAINT "ck_resources_youtube_no_thumbnail"
  CHECK ("provider" <> 'youtube' OR "thumbnail_url" IS NULL);

ALTER TABLE "youtube_metadata_cache" ADD CONSTRAINT "ck_youtube_cache_max_30_days"
  CHECK ("expires_at" <= "fetched_at" + interval '30 days');

-- Tables added to the original schema

CREATE TABLE "auth_sessions" (
  "id" uuid PRIMARY KEY DEFAULT (gen_random_uuid()),
  "user_id" uuid NOT NULL REFERENCES "users" ("id") ON DELETE CASCADE,
  "refresh_token_hash" text UNIQUE NOT NULL,
  "expires_at" timestamptz NOT NULL,
  "revoked_at" timestamptz,
  "created_at" timestamptz NOT NULL DEFAULT (now())
);

CREATE INDEX ON "auth_sessions" ("user_id");

CREATE INDEX ON "auth_sessions" ("expires_at");

COMMENT ON COLUMN "users"."mfa_secret_encrypted" IS 'authenticator secret, AES-256-GCM encrypted; set during setup, active once mfa_enabled_at is set';

COMMENT ON COLUMN "users"."mfa_last_used_step" IS 'last accepted 30-second time step, so a code cannot be used twice';

CREATE TABLE "mfa_recovery_codes" (
  "id" uuid PRIMARY KEY DEFAULT (gen_random_uuid()),
  "user_id" uuid NOT NULL REFERENCES "users" ("id") ON DELETE CASCADE,
  "code_hash" text NOT NULL,
  "used_at" timestamptz,
  "created_at" timestamptz NOT NULL DEFAULT (now())
);

CREATE UNIQUE INDEX "uq_mfa_recovery_codes_user_code" ON "mfa_recovery_codes" ("user_id", "code_hash");

COMMENT ON TABLE "mfa_recovery_codes" IS 'One-time codes for signing in without the authenticator app. Only hashes are stored; the codes are shown once.';

COMMENT ON TABLE "auth_sessions" IS 'One row per sign-in. Only a hash of the rotating refresh token is stored; revoked_at ends the session at once.';

CREATE TABLE "waitlist_entries" (
  "id" uuid PRIMARY KEY DEFAULT (gen_random_uuid()),
  "email" citext UNIQUE NOT NULL,
  "user_id" uuid REFERENCES "users" ("id") ON DELETE CASCADE,
  "plan_id" uuid NOT NULL REFERENCES "plans" ("id") ON DELETE RESTRICT,
  "adult_declared_at" timestamptz NOT NULL,
  "invited_at" timestamptz,
  "created_at" timestamptz NOT NULL DEFAULT (now())
);

CREATE INDEX ON "waitlist_entries" ("user_id");

CREATE INDEX ON "waitlist_entries" ("plan_id");

CREATE INDEX ON "waitlist_entries" ("created_at");

COMMENT ON TABLE "waitlist_entries" IS 'Email and plan interest only. Leaving the waitlist deletes the row.';
