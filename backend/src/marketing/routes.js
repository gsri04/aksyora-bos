import { Router } from 'express';
import { pool } from '../db/pool.js';
import { authenticate } from '../auth/auth.js';
import { requireWorkspacePermission } from '../authz/permissions.js';

const router = Router();
router.use(authenticate);
const channels = ['linkedin','instagram','youtube','email','website'];
const objectives = ['awareness','discovery','pilot','feature'];
const audit = (req, action, type, id, metadata = {}) => pool.query(
  'INSERT INTO security_audit_events(workspace_id, actor_user_id, action, target_type, target_id, metadata) VALUES ($1,$2,$3,$4,$5,$6)',
  [req.auth.workspaceId, req.auth.userId, action, type, String(id), JSON.stringify(metadata)]
);
const text = (value, max, fallback = '') => typeof value === 'string' ? value.trim().slice(0, max) : fallback;
const claimRules = [
  [/\b(guaranteed|100% accurate|zero errors|risk-free)\b/i, 'Avoid guarantees or absolute performance claims.'],
  [/\b(fully compliant|compliance certified|legally compliant)\b/i, 'Do not claim legal or statutory compliance without verified evidence.'],
  [/\b(available now|live for all|generally available)\b/i, 'Availability claims must match an actual released product.'],
  [/\b(trusted by|used by \d+|customers include)\b/i, 'Customer and adoption claims need documented permission and evidence.'],
  [/\b(automated payroll|automatic tax filing|instant bank payment)\b/i, 'These capabilities are not verified as released. Describe payroll preparation only.'],
  [/\b(AI-powered|autonomous AI|fully autonomous)\b/i, 'The current marketing prototype is template-based, not AI-connected.']
];
function findClaimIssues(value) {
  return claimRules.filter(([pattern]) => pattern.test(value)).map(([, message]) => message);
}

router.get('/brand-profile', requireWorkspacePermission('marketing.read'), async (req, res, next) => {
  try {
    const result = await pool.query(
      `SELECT positioning, tagline, target_audience AS "targetAudience", brand_voice AS "brandVoice",
        product_stage AS "productStage", approved_capabilities AS "approvedCapabilities",
        prohibited_claims AS "prohibitedClaims", version, updated_at AS "updatedAt"
       FROM marketing_brand_profiles WHERE workspace_id=$1`,
      [req.auth.workspaceId]
    );
    return res.json({ data: result.rows[0] || null });
  } catch (error) { return next(error); }
});

router.put('/brand-profile', requireWorkspacePermission('marketing.manage'), async (req, res, next) => {
  const body = req.body || {};
  const positioning = text(body.positioning, 1000);
  const tagline = text(body.tagline, 200);
  const targetAudience = text(body.targetAudience, 1000);
  const brandVoice = text(body.brandVoice, 200, 'Professional and clear');
  const productStage = String(body.productStage || 'in_development');
  const approvedCapabilities = body.approvedCapabilities ?? [];
  const prohibitedClaims = body.prohibitedClaims ?? [];
  const validList = (items) => Array.isArray(items) && items.length <= 50 &&
    items.every(item => typeof item === 'string' && item.trim().length > 0 && item.length <= 240);
  if (!positioning || !tagline || !targetAudience ||
      !['in_development','private_pilot','generally_available'].includes(productStage) ||
      !validList(approvedCapabilities) || !validList(prohibitedClaims)) {
    return res.status(400).json({ error: { code: 'INVALID_BRAND_PROFILE', message: 'Provide positioning, tagline, audience, a valid product stage and lists of up to 50 short capability/claim statements.' } });
  }
  try {
    const result = await pool.query(
      `INSERT INTO marketing_brand_profiles
       (workspace_id,positioning,tagline,target_audience,brand_voice,product_stage,approved_capabilities,prohibited_claims,updated_by_membership_id)
       VALUES($1,$2,$3,$4,$5,$6,$7::jsonb,$8::jsonb,$9)
       ON CONFLICT(workspace_id) DO UPDATE SET positioning=EXCLUDED.positioning,tagline=EXCLUDED.tagline,
        target_audience=EXCLUDED.target_audience,brand_voice=EXCLUDED.brand_voice,product_stage=EXCLUDED.product_stage,
        approved_capabilities=EXCLUDED.approved_capabilities,prohibited_claims=EXCLUDED.prohibited_claims,
        version=marketing_brand_profiles.version+1,updated_by_membership_id=EXCLUDED.updated_by_membership_id,updated_at=now()
       RETURNING positioning,tagline,target_audience AS "targetAudience",brand_voice AS "brandVoice",
        product_stage AS "productStage",approved_capabilities AS "approvedCapabilities",
        prohibited_claims AS "prohibitedClaims",version,updated_at AS "updatedAt"`,
      [req.auth.workspaceId,positioning,tagline,targetAudience,brandVoice,productStage,
       JSON.stringify(approvedCapabilities.map(x=>x.trim())),JSON.stringify(prohibitedClaims.map(x=>x.trim())),req.auth.membershipId]
    );
    await audit(req, 'marketing.brand_profile.update', 'brand_profile', req.auth.workspaceId, { version: result.rows[0].version });
    return res.json({ data: result.rows[0] });
  } catch (error) { return next(error); }
});

router.get('/campaigns', requireWorkspacePermission('marketing.read'), async (req, res, next) => {
  const status = String(req.query.status || '');
  if (status && !['draft','pending_review','approved','rejected'].includes(status)) {
    return res.status(400).json({ error: { code: 'INVALID_CAMPAIGN_STATUS', message: 'Choose a valid campaign status.' } });
  }
  try {
    const result = await pool.query(
      `SELECT id,title,channel,objective,audience,topic,body,status,
        brand_profile_version AS "brandProfileVersion",created_at AS "createdAt",updated_at AS "updatedAt",
        reviewed_at AS "reviewedAt",review_note AS "reviewNote"
       FROM marketing_campaigns WHERE workspace_id=$1 AND ($2='' OR status=$2)
       ORDER BY updated_at DESC LIMIT 200`,
      [req.auth.workspaceId,status]
    );
    return res.json({ data: result.rows, meta: { count: result.rowCount, limit: 200 } });
  } catch (error) { return next(error); }
});

router.post('/campaigns', requireWorkspacePermission('marketing.manage'), async (req, res, next) => {
  const body = req.body || {};
  const title = text(body.title,160);
  const channel = String(body.channel || '');
  const objective = String(body.objective || 'awareness');
  const audience = text(body.audience,500);
  const topic = text(body.topic,300);
  const content = text(body.body,12000);
  if (!title || !channels.includes(channel) || !objectives.includes(objective) || !content) {
    return res.status(400).json({ error: { code: 'INVALID_CAMPAIGN', message: 'Provide a title, supported channel and objective, and campaign content.' } });
  }
  try {
    const brand = await pool.query('SELECT version FROM marketing_brand_profiles WHERE workspace_id=$1',[req.auth.workspaceId]);
    const result = await pool.query(
      `INSERT INTO marketing_campaigns
       (workspace_id,title,channel,objective,audience,topic,body,brand_profile_version,created_by_membership_id,updated_by_membership_id)
       VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$9)
       RETURNING id,title,channel,objective,audience,topic,body,status,brand_profile_version AS "brandProfileVersion",created_at AS "createdAt",updated_at AS "updatedAt"`,
      [req.auth.workspaceId,title,channel,objective,audience,topic,content,brand.rows[0]?.version ?? null,req.auth.membershipId]
    );
    await audit(req,'marketing.campaign.create','marketing_campaign',result.rows[0].id);
    return res.status(201).json({ data: result.rows[0] });
  } catch (error) { return next(error); }
});

router.patch('/campaigns/:id', requireWorkspacePermission('marketing.manage'), async (req, res, next) => {
  const body = req.body || {};
  const title = text(body.title,160);
  const channel = String(body.channel || '');
  const objective = String(body.objective || 'awareness');
  const audience = text(body.audience,500);
  const topic = text(body.topic,300);
  const content = text(body.body,12000);
  if (!title || !channels.includes(channel) || !objectives.includes(objective) || !content) {
    return res.status(400).json({ error: { code: 'INVALID_CAMPAIGN', message: 'Provide a title, supported channel and objective, and campaign content.' } });
  }
  try {
    const brand = await pool.query('SELECT version FROM marketing_brand_profiles WHERE workspace_id=$1',[req.auth.workspaceId]);
    const result = await pool.query(
      `UPDATE marketing_campaigns SET title=$3,channel=$4,objective=$5,audience=$6,topic=$7,body=$8,
       status='draft',reviewed_by_membership_id=NULL,reviewed_at=NULL,review_note=NULL,
       brand_profile_version=$9,updated_by_membership_id=$10,updated_at=now()
       WHERE workspace_id=$1 AND id=$2 AND status IN ('draft','rejected')
       RETURNING id,title,channel,objective,audience,topic,body,status,brand_profile_version AS "brandProfileVersion",updated_at AS "updatedAt"`,
      [req.auth.workspaceId,req.params.id,title,channel,objective,audience,topic,content,brand.rows[0]?.version ?? null,req.auth.membershipId]
    );
    if (!result.rowCount) return res.status(409).json({ error: { code: 'CAMPAIGN_NOT_EDITABLE', message: 'Campaign was not found or is awaiting/has completed review. Only draft or rejected campaigns can be edited.' } });
    await audit(req,'marketing.campaign.update','marketing_campaign',req.params.id);
    return res.json({ data: result.rows[0] });
  } catch (error) { return next(error); }
});

router.post('/campaigns/:id/submit-review', requireWorkspacePermission('marketing.manage'), async (req, res, next) => {
  try {
    const found = await pool.query(
      'SELECT body FROM marketing_campaigns WHERE workspace_id=$1 AND id=$2 AND status IN (\'draft\',\'rejected\')',
      [req.auth.workspaceId,req.params.id]
    );
    if (!found.rowCount) return res.status(404).json({ error: { code: 'CAMPAIGN_NOT_FOUND', message: 'Editable campaign was not found.' } });
    const issues = findClaimIssues(found.rows[0].body);
    if (issues.length) return res.status(422).json({ error: { code: 'CLAIM_REVIEW_REQUIRED', message: 'Resolve flagged claims before submitting for human review.', issues } });
    const result = await pool.query(
      `UPDATE marketing_campaigns SET status='pending_review',updated_by_membership_id=$3,updated_at=now()
       WHERE workspace_id=$1 AND id=$2 AND status IN ('draft','rejected')
       RETURNING id,status,updated_at AS "updatedAt"`,
      [req.auth.workspaceId,req.params.id,req.auth.membershipId]
    );
    await audit(req,'marketing.campaign.submit_review','marketing_campaign',req.params.id);
    return res.json({ data: result.rows[0], meta: { humanApprovalRequired: true, publishingEnabled: false } });
  } catch (error) { return next(error); }
});

router.post('/campaigns/:id/review', requireWorkspacePermission('marketing.review'), async (req, res, next) => {
  const decision = String(req.body?.decision || '');
  const note = text(req.body?.note,1000);
  if (!['approved','rejected'].includes(decision)) {
    return res.status(400).json({ error: { code: 'INVALID_REVIEW', message: 'Decision must be approved or rejected.' } });
  }
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const updated = await client.query(
      `UPDATE marketing_campaigns SET status=$3,reviewed_by_membership_id=$4,reviewed_at=now(),
       review_note=$5,updated_at=now()
       WHERE workspace_id=$1 AND id=$2 AND status='pending_review'
       RETURNING id,status,reviewed_at AS "reviewedAt",review_note AS "reviewNote"`,
      [req.auth.workspaceId,req.params.id,decision,req.auth.membershipId,note || null]
    );
    if (!updated.rowCount) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: { code: 'PENDING_CAMPAIGN_NOT_FOUND', message: 'Pending campaign was not found.' } });
    }
    await client.query(
      'INSERT INTO marketing_campaign_reviews(workspace_id,campaign_id,reviewer_membership_id,decision,note) VALUES($1,$2,$3,$4,$5)',
      [req.auth.workspaceId,req.params.id,req.auth.membershipId,decision,note || null]
    );
    await client.query(
      'INSERT INTO security_audit_events(workspace_id,actor_user_id,action,target_type,target_id,metadata) VALUES($1,$2,$3,$4,$5,$6::jsonb)',
      [req.auth.workspaceId,req.auth.userId,'marketing.campaign.review','marketing_campaign',req.params.id,JSON.stringify({decision})]
    );
    await client.query('COMMIT');
    return res.json({ data: updated.rows[0], meta: { publishingEnabled: false } });
  } catch (error) {
    await client.query('ROLLBACK');
    return next(error);
  } finally { client.release(); }
});

router.get('/campaigns/:id/reviews', requireWorkspacePermission('marketing.read'), async (req, res, next) => {
  try {
    const result = await pool.query(
      `SELECT id,decision,note,created_at AS "createdAt"
       FROM marketing_campaign_reviews WHERE workspace_id=$1 AND campaign_id=$2
       ORDER BY created_at DESC LIMIT 50`,
      [req.auth.workspaceId,req.params.id]
    );
    return res.json({ data: result.rows });
  } catch (error) { return next(error); }
});


const metricChannels = ['linkedin','instagram','youtube','email','website'];
const metricFields = ['impressions','reach','clicks','reactions','comments','shares','conversions','spendMinor'];
const metricSelect = `id,campaign_id AS "campaignId",channel,source,source_reference AS "sourceReference",
  captured_at AS "capturedAt",impressions,reach,clicks,reactions,comments,shares,conversions,
  spend_minor AS "spendMinor",currency,notes,created_at AS "createdAt"`;

router.post('/metrics', requireWorkspacePermission('marketing.manage'), async (req, res, next) => {
  const body = req.body || {};
  const channel = String(body.channel || '').toLowerCase();
  const source = String(body.source || 'manual');
  const currency = String(body.currency || 'INR').toUpperCase();
  const values = {};
  for (const field of metricFields) {
    const raw = body[field] ?? 0;
    if (!Number.isSafeInteger(raw) || raw < 0) {
      return res.status(400).json({ error: { code: 'INVALID_METRIC', message: field + ' must be a non-negative whole number.' } });
    }
    values[field] = raw;
  }
  const notes = text(body.notes, 1000);
  const sourceReference = text(body.sourceReference, 240);
  const capturedAt = body.capturedAt ? new Date(body.capturedAt) : new Date();
  if (!metricChannels.includes(channel) || !['manual','platform_import'].includes(source) ||
      !/^[A-Z]{3}$/.test(currency) || Number.isNaN(capturedAt.getTime()) ||
      capturedAt.getTime() > Date.now() + 5 * 60 * 1000 ||
      (source === 'platform_import' && !sourceReference)) {
    return res.status(400).json({ error: { code: 'INVALID_METRIC_SNAPSHOT', message: 'Provide a supported channel, source, valid currency and capture time. Platform imports require a source reference.' } });
  }
  try {
    if (body.campaignId) {
      const campaign = await pool.query(
        'SELECT id,channel FROM marketing_campaigns WHERE workspace_id=$1 AND id=$2',
        [req.auth.workspaceId, body.campaignId]
      );
      if (!campaign.rowCount) return res.status(404).json({ error: { code: 'CAMPAIGN_NOT_FOUND', message: 'Campaign was not found in this workspace.' } });
      if (campaign.rows[0].channel !== channel) return res.status(400).json({ error: { code: 'CHANNEL_MISMATCH', message: 'Metric channel must match the selected campaign channel.' } });
    }
    const result = await pool.query(
      `INSERT INTO marketing_campaign_metrics
       (workspace_id,campaign_id,channel,source,source_reference,captured_at,impressions,reach,clicks,reactions,comments,shares,conversions,spend_minor,currency,notes,recorded_by_membership_id)
       VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17)
       RETURNING ${metricSelect}`,
      [req.auth.workspaceId,body.campaignId || null,channel,source,sourceReference,capturedAt.toISOString(),
       values.impressions,values.reach,values.clicks,values.reactions,values.comments,values.shares,
       values.conversions,values.spendMinor,currency,notes,req.auth.membershipId]
    );
    await audit(req,'marketing.metrics.record','marketing_campaign_metrics',result.rows[0].id,{channel,source});
    return res.status(201).json({data:result.rows[0],meta:{snapshot:true,externallyVerified:false}});
  } catch (error) { return next(error); }
});

router.get('/metrics', requireWorkspacePermission('marketing.read'), async (req, res, next) => {
  const campaignId = text(req.query.campaignId, 80);
  const channel = String(req.query.channel || '').toLowerCase();
  if (channel && !metricChannels.includes(channel)) return res.status(400).json({error:{code:'INVALID_CHANNEL',message:'Choose a supported channel.'}});
  try {
    const result = await pool.query(
      `SELECT ${metricSelect} FROM marketing_campaign_metrics
       WHERE workspace_id=$1 AND ($2='' OR campaign_id::text=$2) AND ($3='' OR channel=$3)
       ORDER BY captured_at DESC LIMIT 500`,
      [req.auth.workspaceId,campaignId,channel]
    );
    return res.json({data:result.rows,meta:{count:result.rowCount,limit:500,valuesAreSnapshots:true}});
  } catch (error) { return next(error); }
});

router.get('/analytics/summary', requireWorkspacePermission('marketing.read'), async (req, res, next) => {
  try {
    const [totals, channels, campaigns] = await Promise.all([
      pool.query(
        `SELECT count(*)::int AS "snapshotCount",coalesce(sum(impressions),0)::text AS impressions,
          coalesce(sum(reach),0)::text AS reach,coalesce(sum(clicks),0)::text AS clicks,
          coalesce(sum(reactions),0)::text AS reactions,coalesce(sum(comments),0)::text AS comments,
          coalesce(sum(shares),0)::text AS shares,coalesce(sum(conversions),0)::text AS conversions
         FROM marketing_campaign_metrics WHERE workspace_id=$1`,[req.auth.workspaceId]),
      pool.query(
        `SELECT channel,count(*)::int AS "snapshotCount",coalesce(sum(impressions),0)::text AS impressions,
          coalesce(sum(clicks),0)::text AS clicks,coalesce(sum(conversions),0)::text AS conversions
         FROM marketing_campaign_metrics WHERE workspace_id=$1 GROUP BY channel ORDER BY channel`,[req.auth.workspaceId]),
      pool.query(
        `SELECT c.id,c.title,c.channel,c.status,count(m.id)::int AS "snapshotCount",
          coalesce(sum(m.impressions),0)::text AS impressions,coalesce(sum(m.clicks),0)::text AS clicks,
          coalesce(sum(m.conversions),0)::text AS conversions
         FROM marketing_campaigns c LEFT JOIN marketing_campaign_metrics m
          ON m.workspace_id=c.workspace_id AND m.campaign_id=c.id
         WHERE c.workspace_id=$1 GROUP BY c.id ORDER BY c.updated_at DESC LIMIT 100`,[req.auth.workspaceId])
    ]);
    return res.json({data:{totals:totals.rows[0],byChannel:channels.rows,campaigns:campaigns.rows},
      meta:{valuesAreRecordedSnapshots:true,totalsMayIncludeMultipleSnapshotsPerCampaign:true,externalIntegrationsConnected:false}});
  } catch (error) { return next(error); }
});


export default router;
