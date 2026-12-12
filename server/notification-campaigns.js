import { enqueueNotification, eligibleSubscriptions, userPreference } from './notification-store.js'
import { channelAllowed, parseJson } from './notification-policy.js'

export function audienceQuery({ audience, userIds, actorId, testOnly }) {
  if (testOnly) return { clause: 'u.id = ?', params: [actorId] }
  if (audience === 'ALL') return { clause: '1=1', params: [] }
  if (audience === 'SPECIFIC') return { clause: `u.id IN (${userIds.map(() => '?').join(',')})`, params: userIds }
  return { clause: 'u.role = ?', params: [audience] }
}

export async function estimateAudience(pool, { audience, userIds, actorId, testOnly, channels, category }) {
  const { clause, params } = audienceQuery({ audience, userIds, actorId, testOnly })
  const flag = (name, fallback) => `COALESCE(p.${name}, ${category === 'PROMOTIONS' ? 0 : fallback}) = 1`
  const filters = {
    INTERNAL: flag('internal_enabled', 1),
    EMAIL: `(u.email <> '' AND ${flag('email_enabled', 1)})`,
    PUSH: `(${flag('push_enabled', 0)} AND EXISTS (SELECT 1 FROM notification_subscriptions np
      JOIN sessions s ON s.id=np.session_id AND s.user_id=np.user_id
      WHERE np.user_id=u.id AND s.revoked_at IS NULL AND s.expires_at>UTC_TIMESTAMP()
        AND (np.expires_at IS NULL OR np.expires_at>UTC_TIMESTAMP())))`,
  }
  const [[row]] = await pool.execute(`SELECT COUNT(*) AS total FROM users u LEFT JOIN notification_preferences p
    ON p.user_id=u.id AND p.category=? WHERE u.status='ACTIVE' AND (${clause}) AND (${channels.map((channel) => filters[channel]).join(' OR ')})`, [category, ...params])
  return Number(row?.total || 0)
}

export async function expandCampaign(transaction) {
  await transaction(async (connection) => {
    const [[campaign]] = await connection.execute(`SELECT * FROM notification_campaigns WHERE expanded_at IS NULL
      ORDER BY created_at,id LIMIT 1 FOR UPDATE SKIP LOCKED`)
    if (!campaign) return
    const { clause, params } = audienceQuery({
      audience: campaign.audience, userIds: parseJson(campaign.selection, []),
      actorId: campaign.author_id, testOnly: campaign.test_only,
    })
    const [users] = await connection.execute(`SELECT u.id,u.role,u.status,u.email FROM users u
      WHERE (${clause}) AND u.status='ACTIVE' AND u.created_at <= ? AND u.id > ?
      ORDER BY u.id LIMIT 40`, [...params, campaign.created_at, campaign.cursor_user_id || ''])
    const event = {
      key: `campaign:${campaign.id}`, type: 'MANUAL', category: campaign.category, title: campaign.title, message: campaign.message,
      destination: campaign.destination, campaignId: campaign.id, testOnly: campaign.test_only,
    }
    for (const user of users) await enqueueNotification(connection, event, user, parseJson(campaign.channels, []))
    await connection.execute(`UPDATE notification_campaigns SET cursor_user_id=?, expanded_at=IF(?,UTC_TIMESTAMP(),NULL) WHERE id=?`,
      [users.at(-1)?.id || campaign.cursor_user_id, users.length < 40, campaign.id])
  })
}

export async function deviceEligible(pool, userId, deviceId, category) {
  return channelAllowed(category, 'PUSH', await userPreference(pool, userId, category)) &&
    (await eligibleSubscriptions(pool, userId)).some(({ id }) => id === deviceId)
}
