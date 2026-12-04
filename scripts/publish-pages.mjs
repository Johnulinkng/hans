import { execFileSync } from 'node:child_process';
import { cp, mkdtemp, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const project = fileURLToPath(new URL('../', import.meta.url));
const branch = 'gh-pages';
const remote = 'origin';

function git(args, cwd = project, inherit = false) {
  const output = execFileSync('git', args, {
    cwd,
    encoding: 'utf8',
    stdio: inherit ? 'inherit' : ['ignore', 'pipe', 'inherit'],
  });
  return output?.trim() ?? '';
}

async function publish() {
  const npm = process.env.npm_execpath;
  if (!npm) throw new Error('Run npm run publish:pages from the project.');
  if (git(['branch', '--show-current']) !== 'main' || git(['status', '--porcelain'])) {
    throw new Error('Publish from a clean main checkout.');
  }
  const revision = git(['rev-parse', 'HEAD']);
  const main = git(['ls-remote', '--heads', remote, 'refs/heads/main']).split(/\s/)[0];
  if (revision !== main) throw new Error('Update main to the reviewed commit on the remote before publishing.');
  const name = git(['config', 'user.name']);
  const email = git(['config', 'user.email']);

  for (const script of ['typecheck', 'build']) {
    execFileSync(process.execPath, [npm, 'run', script], { cwd: project, stdio: 'inherit' });
  }

  const checkout = await mkdtemp(join(tmpdir(), 'ai-observatory-pages-'));
  try {
    const origin = git(['remote', 'get-url', remote]);
    const previous = git(['ls-remote', '--heads', remote, 'refs/heads/' + branch]);
    if (previous) {
      git(['clone', '--quiet', '--depth=1', '--single-branch', '--branch', branch, origin, checkout]);
    } else {
      git(['init', '--quiet', '--initial-branch=' + branch], checkout);
      git(['remote', 'add', remote, origin], checkout);
    }

    for (const item of await readdir(checkout)) {
      // Published previews are managed separately from the production build.
      if (item !== '.git' && item !== 'preview') await rm(join(checkout, item), { recursive: true, force: true });
    }
    await cp(join(project, 'dist'), checkout, { recursive: true });
    await writeFile(join(checkout, '.nojekyll'), '');
    await writeFile(join(checkout, 'source-commit.txt'), revision + '\n');
    git(['add', '--all'], checkout);
    if (!git(['status', '--porcelain'], checkout)) {
      console.log('This main revision already has an identical Pages build.');
      return;
    }
    git(['-c', 'user.name=' + name, '-c', 'user.email=' + email,
      'commit', '--quiet', '-m', 'Publish website from ' + revision.slice(0, 12)], checkout);
    git(['push', remote, 'HEAD:refs/heads/' + branch], checkout, true);
    console.log('Pushed Pages build ' + git(['rev-parse', 'HEAD'], checkout) + ' from source ' + revision + '.');
  } finally {
    await rm(checkout, { recursive: true, force: true });
  }
}

publish().catch(() => {
  console.error('Pages publication did not complete. Check Git access and use a clean main checkout at the reviewed remote commit.');
  process.exitCode = 1;
});
