import { execFileSync } from 'node:child_process'
import { mkdtempSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'

const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trim()
const site = resolve('dist')
const repo = git('rev-parse', '--absolute-git-dir')
const revision = git('rev-parse', '--short', 'HEAD')
const ref = 'refs/heads/gh-pages'
const parent = git('ls-remote', 'origin', ref).split(/\s/)[0]
if (parent) git('fetch', '--no-tags', 'origin', ref)
for (const path of ['index.html', 'social.jpg', 'spud.svg', 'captain.glb']) {
  if (!statSync(join(site, path)).size) throw Error('Missing build asset ' + path)
}
writeFileSync(join(site, '.nojekyll'), '')
const temp = mkdtempSync(join(tmpdir(), 'bowling-pages-'))
try {
  const stage = (...args) =>
    execFileSync('git', args, {
      cwd: site,
      encoding: 'utf8',
      env: { ...process.env, GIT_DIR: repo, GIT_WORK_TREE: site, GIT_INDEX_FILE: join(temp, 'index') },
    }).trim()
  stage('add', '--force', '--', '.')
  const tree = stage('write-tree')
  if (parent && git('rev-parse', parent + '^{tree}') === tree) {
    console.log('Pages already contains this build.')
  } else {
    const commit = git(
      '-c',
      'user.name=Potato Bowling',
      '-c',
      'user.email=potato-bowling@localhost.invalid',
      'commit-tree',
      tree,
      ...(parent ? ['-p', parent] : []),
      '-m',
      'Publish Potato Bowling ' + revision
    )
    git('push', 'origin', commit + ':' + ref)
    console.log('Published ' + revision + ' to gh-pages')
  }
} finally {
  rmSync(temp, { recursive: true, force: true })
}
