-- Marketing intelligence: auditable, workspace-scoped campaign metric snapshots.
BEGIN;

CREATE TABLE IF NOT EXISTS marketing_campaign_metrics (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  campaign_id UUID,
  channel TEXT NOT NULL CHECK (channel IN ('linkedin','instagram','youtube','email','website')),
  source TEXT NOT NULL DEFAULT 'manual' CHECK (source IN ('manual','platform_import')),
  source_reference TEXT NOT NULL DEFAULT '',
  captured_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  impressions BIGINT NOT NULL DEFAULT 0 CHECK (impressions >= 0),
  reach BIGINT NOT NULL DEFAULT 0 CHECK (reach >= 0),
  clicks BIGINT NOT NULL DEFAULT 0 CHECK (clicks >= 0),
  reactions BIGINT NOT NULL DEFAULT 0 CHECK (reactions >= 0),
  comments BIGINT NOT NULL DEFAULT 0 CHECK (comments >= 0),
  shares BIGINT NOT NULL DEFAULT 0 CHECK (shares >= 0),
  conversions BIGINT NOT NULL DEFAULT 0 CHECK (conversions >= 0),
  spend_minor BIGINT NOT NULL DEFAULT 0 CHECK (spend_minor >= 0),
  currency CHAR(3) NOT NULL DEFAULT 'INR' CHECK (currency ~ '^[A-Z]{3}$'),
  notes TEXT NOT NULL DEFAULT '' CHECK (char_length(notes) <= 1000),
  recorded_by_membership_id UUID NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  FOREIGN KEY (workspace_id, campaign_id)
    REFERENCES marketing_campaigns(workspace_id, id) ON DELETE SET NULL (campaign_id),
  FOREIGN KEY (workspace_id, recorded_by_membership_id)
    REFERENCES workspace_memberships(workspace_id, id) ON DELETE RESTRICT
);

CREATE INDEX IF NOT EXISTS marketing_metrics_workspace_date_idx
  ON marketing_campaign_metrics(workspace_id, captured_at DESC);
CREATE INDEX IF NOT EXISTS marketing_metrics_campaign_date_idx
  ON marketing_campaign_metrics(workspace_id, campaign_id, captured_at DESC);

COMMIT;
