import { randomBytes } from 'node:crypto'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const envPath = resolve(root, '.env')
if (existsSync(envPath)) {
  throw new Error('.env already exists. It was left unchanged; edit it directly if needed.')
}

const replacements = [
  ['POSTGRES_PASSWORD=replace-with-a-long-random-database-password', `POSTGRES_PASSWORD=${randomBytes(24).toString('hex')}`],
  ['JWT_SECRET=replace-with-at-least-32-random-characters-before-deploy', `JWT_SECRET=${randomBytes(32).toString('hex')}`],
  ['AI_SERVICE_API_KEY=replace-with-a-different-long-random-service-key', `AI_SERVICE_API_KEY=${randomBytes(32).toString('hex')}`],
  ['BOOTSTRAP_OWNER_PASSWORD=replace-with-a-unique-password-12-chars-minimum', `BOOTSTRAP_OWNER_PASSWORD=${randomBytes(24).toString('hex')}`],
]

let contents = readFileSync(resolve(root, '.env.example'), 'utf8')
for (const [placeholder, secret] of replacements) contents = contents.replace(placeholder, secret)
writeFileSync(envPath, contents, { encoding: 'utf8', flag: 'wx', mode: 0o600 })
console.log('Created .env with unique random secrets. Review BOOTSTRAP_OWNER_EMAIL before deployment.')
