-- Phase 2: quality labels, learning goals, beta feedback and surveys.

CREATE TABLE "quality_labels" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "name" VARCHAR(120) NOT NULL,
    "slug" VARCHAR(140) NOT NULL,
    "description" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "quality_labels_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "quality_labels_name_key" ON "quality_labels"("name");
CREATE UNIQUE INDEX "quality_labels_slug_key" ON "quality_labels"("slug");

CREATE TABLE "resource_quality_labels" (
    "resource_id" UUID NOT NULL,
    "label_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "resource_quality_labels_pkey" PRIMARY KEY ("resource_id", "label_id")
);

CREATE INDEX "resource_quality_labels_label_id_idx" ON "resource_quality_labels"("label_id");

ALTER TABLE "resource_quality_labels" ADD CONSTRAINT "resource_quality_labels_resource_id_fkey" FOREIGN KEY ("resource_id") REFERENCES "resources"("id") ON DELETE CASCADE ON UPDATE NO ACTION;
ALTER TABLE "resource_quality_labels" ADD CONSTRAINT "resource_quality_labels_label_id_fkey" FOREIGN KEY ("label_id") REFERENCES "quality_labels"("id") ON DELETE CASCADE ON UPDATE NO ACTION;

CREATE TYPE "goal_status" AS ENUM ('active', 'achieved', 'archived');

CREATE TABLE "learning_goals" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" UUID NOT NULL,
    "title" VARCHAR(200) NOT NULL,
    "description" TEXT,
    "target_date" TIMESTAMPTZ(6),
    "status" "goal_status" NOT NULL DEFAULT 'active',
    "achieved_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "learning_goals_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "learning_goals_user_id_status_idx" ON "learning_goals"("user_id", "status");

ALTER TABLE "learning_goals" ADD CONSTRAINT "learning_goals_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION;

CREATE TYPE "beta_feedback_kind" AS ENUM ('idea', 'bug', 'other');

CREATE TABLE "beta_feedback" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" UUID NOT NULL,
    "cohort_id" UUID,
    "kind" "beta_feedback_kind" NOT NULL,
    "message" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "beta_feedback_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "beta_feedback_cohort_id_created_at_idx" ON "beta_feedback"("cohort_id", "created_at");
CREATE INDEX "beta_feedback_user_id_idx" ON "beta_feedback"("user_id");

ALTER TABLE "beta_feedback" ADD CONSTRAINT "beta_feedback_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION;
ALTER TABLE "beta_feedback" ADD CONSTRAINT "beta_feedback_cohort_id_fkey" FOREIGN KEY ("cohort_id") REFERENCES "beta_cohorts"("id") ON DELETE SET NULL ON UPDATE NO ACTION;

CREATE TABLE "beta_surveys" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "title" VARCHAR(200) NOT NULL,
    "description" TEXT,
    "questions" JSONB NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "closes_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "beta_surveys_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "beta_survey_responses" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "survey_id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "answers" JSONB NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "beta_survey_responses_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "beta_survey_responses_survey_id_user_id_idx" ON "beta_survey_responses"("survey_id", "user_id");
CREATE INDEX "beta_survey_responses_user_id_idx" ON "beta_survey_responses"("user_id");

ALTER TABLE "beta_survey_responses" ADD CONSTRAINT "beta_survey_responses_survey_id_fkey" FOREIGN KEY ("survey_id") REFERENCES "beta_surveys"("id") ON DELETE CASCADE ON UPDATE NO ACTION;
ALTER TABLE "beta_survey_responses" ADD CONSTRAINT "beta_survey_responses_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION;
