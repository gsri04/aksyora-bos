-- Marketing workspace foundation: approved brand context, campaign drafts and review history.
BEGIN;

CREATE TABLE IF NOT EXISTS marketing_brand_profiles (
  workspace_id UUID PRIMARY KEY REFERENCES workspaces(id) ON DELETE CASCADE,
  positioning TEXT NOT NULL DEFAULT '',
  tagline TEXT NOT NULL DEFAULT '',
  target_audience TEXT NOT NULL DEFAULT '',
  brand_voice TEXT NOT NULL DEFAULT 'Professional and clear',
  product_stage TEXT NOT NULL DEFAULT 'in_development'
    CHECK (product_stage IN ('in_development','private_pilot','generally_available')),
  approved_capabilities JSONB NOT NULL DEFAULT '[]'::jsonb
    CHECK (jsonb_typeof(approved_capabilities) = 'array'),
  prohibited_claims JSONB NOT NULL DEFAULT '[]'::jsonb
    CHECK (jsonb_typeof(prohibited_claims) = 'array'),
  version INTEGER NOT NULL DEFAULT 1 CHECK (version > 0),
  updated_by_membership_id UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  FOREIGN KEY (workspace_id, updated_by_membership_id)
    REFERENCES workspace_memberships(workspace_id, id) ON DELETE RESTRICT
);

CREATE TABLE IF NOT EXISTS marketing_campaigns (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  title TEXT NOT NULL CHECK (char_length(title) BETWEEN 1 AND 160),
  channel TEXT NOT NULL CHECK (channel IN ('linkedin','instagram','youtube','email','website')),
  objective TEXT NOT NULL DEFAULT 'awareness'
    CHECK (objective IN ('awareness','discovery','pilot','feature')),
  audience TEXT NOT NULL DEFAULT '',
  topic TEXT NOT NULL DEFAULT '',
  body TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'draft'
    CHECK (status IN ('draft','pending_review','approved','rejected')),
  brand_profile_version INTEGER,
  created_by_membership_id UUID NOT NULL,
  updated_by_membership_id UUID NOT NULL,
  reviewed_by_membership_id UUID,
  reviewed_at TIMESTAMPTZ,
  review_note TEXT,
  UNIQUE (workspace_id, id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  FOREIGN KEY (workspace_id, created_by_membership_id)
    REFERENCES workspace_memberships(workspace_id, id) ON DELETE RESTRICT,
  FOREIGN KEY (workspace_id, updated_by_membership_id)
    REFERENCES workspace_memberships(workspace_id, id) ON DELETE RESTRICT,
  FOREIGN KEY (workspace_id, reviewed_by_membership_id)
    REFERENCES workspace_memberships(workspace_id, id) ON DELETE RESTRICT
);
CREATE INDEX IF NOT EXISTS marketing_campaigns_workspace_status_idx
  ON marketing_campaigns(workspace_id, status, updated_at DESC);

CREATE TABLE IF NOT EXISTS marketing_campaign_reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID NOT NULL,
  campaign_id UUID NOT NULL,
  reviewer_membership_id UUID NOT NULL,
  decision TEXT NOT NULL CHECK (decision IN ('approved','rejected')),
  note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  FOREIGN KEY (workspace_id, campaign_id)
    REFERENCES marketing_campaigns(workspace_id, id) ON DELETE CASCADE,
  FOREIGN KEY (workspace_id, reviewer_membership_id)
    REFERENCES workspace_memberships(workspace_id, id) ON DELETE RESTRICT
);
CREATE INDEX IF NOT EXISTS marketing_campaign_reviews_campaign_idx
  ON marketing_campaign_reviews(workspace_id, campaign_id, created_at DESC);

COMMIT;
