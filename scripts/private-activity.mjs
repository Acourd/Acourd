// Only aggregate statistics belong in the public cards. Keep identifiers in runner temp.
import {execFileSync} from 'node:child_process'
import {appendFileSync, readFileSync, readdirSync, writeFileSync, unlinkSync} from 'node:fs'
import {join} from 'node:path'

const {RUNNER_TEMP, GITHUB_OUTPUT, GH_TOKEN, GITHUB_REPOSITORY_OWNER} = process.env
const inventory = join(RUNNER_TEMP, 'private-repositories.json')
const api = (...args) => execFileSync('gh', ['api', ...args], {
  encoding:'utf8', stdio:['ignore','pipe','pipe']
}).trim()

function check() {
  if (!GH_TOKEN) return false
  let repos, viewer
  try {
    const login = api('user','--jq','.login')
    if (login.toLowerCase() !== GITHUB_REPOSITORY_OWNER.toLowerCase()) return false
    repos = api('--paginate','user/repos?visibility=private&per_page=100','--jq',
      '.[] | select(.private) | .full_name').split(/\r?\n/).filter(Boolean)
    if (!repos.length) return false
    viewer = JSON.parse(api('graphql','-f',`query=query {
      viewer {
        contributionsCollection {
          commitContributionsByRepository(maxRepositories:100) { repository { isPrivate } }
          pullRequestContributionsByRepository(maxRepositories:100) { repository { isPrivate } }
          issueContributionsByRepository(maxRepositories:100) { repository { isPrivate } }
          pullRequestReviewContributionsByRepository(maxRepositories:100) { repository { isPrivate } }
        }
      }
    }`,'--jq','.data.viewer'))
  } catch {
    return false
  }

  for (const name of repos) console.log('::add-mask::'+name)
  writeFileSync(inventory,JSON.stringify(repos),{mode:0o600})
  const evidence = Object.values(viewer.contributionsCollection).flat().some(r=>r.repository?.isPrivate)
  console.log(evidence ? 'Private contribution data confirmed.' :
    '::warning::Private repositories accessible but no private contributions confirmed by the annual query.')
  appendFileSync(GITHUB_OUTPUT,'extended=true\n')
  return true
}

function verify() {
  const repos = JSON.parse(readFileSync(inventory,'utf8'))
  unlinkSync(inventory)
  const dir = join(RUNNER_TEMP,'cards')
  for (const file of readdirSync(dir).filter(f=>f.endsWith('.svg'))) {
    const svg = readFileSync(join(dir,file),'utf8').toLowerCase()
    if (repos.some(repo=>svg.includes(repo.toLowerCase()))) {
      throw Error('Publication stopped: a private repository identifier appeared in a card.')
    }
  }
  console.log('No private repository paths found in the generated cards.')
}

switch (process.argv[2]) {
  case 'check':
    if (!check()) console.log('::warning::CARDS_TOKEN unavailable or missing private access. Using public activity only.')
    break
  case 'verify': verify(); break
  default: throw Error('Expected check or verify')
}
