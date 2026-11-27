// Where the public website lives, for the admin's "View on website" links. The admin runs on Cloudflare and the
// public site on GitHub Pages (a different address), so links can't simply be relative there.
import { BASE } from './content';
import { env } from './env';
import { isWorkers } from './storage';

/** PUBLIC_SITE_URL if set (e.g. https://coogeepaints.com/), else the GitHub Pages preview of GITHUB_REPO, else this server. */
export function publicUrl(path = '/') {
  let base = env('PUBLIC_SITE_URL');
  if (!base && isWorkers()) {
    const [owner, repo] = (env('GITHUB_REPO') ?? '').split('/');
    if (owner && repo) base = `https://${owner.toLowerCase()}.github.io/${repo}/`;
  }
  return `${(base ?? BASE).replace(/\/?$/, '/')}${path.replace(/^\//, '')}`;
}
