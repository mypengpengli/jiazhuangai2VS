// This Worker has a Cron Trigger only. It never publishes or modifies articles.
const versionURL = 'https://jiazhuangai.com/news-version.json';
const versionSQL = `
  SELECT COUNT(*) AS count, COALESCE(MAX(updated_at), '') AS lastUpdate
  FROM articles
  WHERE category_id IS NULL OR category_id NOT IN
    (SELECT id FROM categories WHERE slug = 'site-experience')
`;

export async function refresh(env, request = fetch) {
  const live = await request(versionURL, { cache: 'no-store' });
  if (!live.ok) throw new Error('Snapshot status: ' + live.status);
  const previous = await live.json();
  if (!Number.isSafeInteger(previous.count) || typeof previous.lastUpdate !== 'string') {
    throw new Error('Invalid snapshot status');
  }
  const current = await env.DB.prepare(versionSQL).first();
  if (!current?.count) throw new Error('Empty news feed');
  if (current.count === previous.count && current.lastUpdate === previous.lastUpdate) return false;

  // Some Workers runtimes reject redirect: 'error' before sending the POST.
  // Never follow a redirect from the secret hook; 3xx fails the ok check.
  const deploy = await request(env.DEPLOY_HOOK, { method: 'POST', redirect: 'manual' });
  if (!deploy.ok) throw new Error('Deploy hook failed: ' + deploy.status);
  return true;
}

export default {
  async scheduled(_event, env) {
    const changed = await refresh(env);
    console.log(changed ? 'Requested news snapshot' : 'News snapshot current');
  },
};
