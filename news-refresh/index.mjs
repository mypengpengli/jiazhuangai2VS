// This Worker has a Cron Trigger only. It never publishes or modifies articles.
const versionURL = 'https://jiazhuangai.com/news-version.json';
const versionSQL = `
  SELECT COUNT(*) FILTER (WHERE c.slug IS NULL OR c.slug != 'site-experience') AS count,
    COALESCE(MAX(a.updated_at) FILTER (WHERE c.slug IS NULL OR c.slug != 'site-experience'), '') AS lastUpdate,
    COUNT(*) FILTER (WHERE c.slug = 'site-experience') AS experienceCount,
    COALESCE(MAX(a.updated_at) FILTER (WHERE c.slug = 'site-experience'), '') AS experienceLastUpdate
  FROM articles a LEFT JOIN categories c ON a.category_id = c.id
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
  if (current.count === previous.count && current.lastUpdate === previous.lastUpdate &&
      current.experienceCount === previous.experienceCount &&
      current.experienceLastUpdate === previous.experienceLastUpdate) return false;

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
