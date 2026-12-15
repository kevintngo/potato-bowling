import { appendFileSync, existsSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'
import { fileURLToPath } from 'node:url'
process.chdir(fileURLToPath(new URL('../', import.meta.url)))
const dir = resolve('art')
mkdirSync(dir, { recursive: true })
const token = () => {
  let k = process.env.FAL_KEY || process.env.FAL_API_KEY
  for (const p of ['.env', '../.env']) {
    if (!k && existsSync(p))
      k = readFileSync(p, 'utf8')
        .match(/^FAL(?:_API)?_KEY\s*=\s*([^\n]+)/m)?.[1]
        .trim()
        .replace(/^["']|["']$/g, '')
  }
  if (!k) throw Error('Set FAL_KEY in the environment')
  return k
}
async function api(path, body) {
  const url = new URL(path)
  if (url.protocol !== 'https:' || url.hostname !== 'queue.fal.run') throw Error('Unexpected job host')
  const response = await fetch(url, {
    method: body ? 'POST' : 'GET',
    headers: { 'Content-Type': 'application/json', Authorization: 'Key ' + token() },
    body: body ? JSON.stringify(body) : undefined,
    redirect: 'error',
  })
  if (!response.ok) throw Error('fal ' + response.status + ' ' + (await response.text()).slice(0, 220))
  return response.json()
}
export async function make(name, model, input, estimate) {
  const path = 'art/' + name
  if (existsSync(path)) return console.log('Using cached ' + name)
  const ledger = 'art/jobs.jsonl'
  const jobs = existsSync(ledger)
    ? readFileSync(ledger, 'utf8')
        .trim()
        .split('\n')
        .filter(Boolean)
        .map((x) => JSON.parse(x))
    : []
  let job = jobs.findLast((j) => j.name === name)
  if (!job) {
    if (jobs.reduce((sum, j) => sum + j.estimate, 0) + estimate > 4.5)
      throw Error('Estimated project budget exhausted')
    const { request_id, status_url, response_url } = await api('https://queue.fal.run/' + model, input)
    job = { request_id, status_url, response_url, name, model, estimate }
    appendFileSync(ledger, JSON.stringify(job) + '\n')
    console.log('Queued ' + name)
  }
  for (let i = 0; i < 350; i++) {
    await delay(3000)
    const state = await api(job.status_url).catch(() => null)
    if (state?.status === 'COMPLETED') {
      const result = await api(job.response_url)
      const asset = (result.images?.[0] ?? result.model_mesh ?? result.audio).url
      const res = await fetch(asset)
      if (!res.ok) throw Error('Download failed ' + res.status)
      writeFileSync(path, Buffer.from(await res.arrayBuffer()))
      return console.log('Made ' + name)
    }
    if (state && !['IN_QUEUE', 'IN_PROGRESS'].includes(state.status)) throw Error('Job ' + state.status)
  }
  throw Error('Timed out. Re-run to resume.')
}
export const draw = (id, aspect_ratio, prompt) =>
  make(
    id + '.png',
    'google/nano-banana-3',
    { prompt, aspect_ratio, resolution: '2K', output_format: 'png', thinking_level: 'high' },
    0.2
  )
export async function uploadView(name, png) {
  const r = await fetch('https://rest.alpha.fal.ai/storage/upload/initiate', {
    method: 'POST',
    headers: { Authorization: 'Key ' + token(), 'Content-Type': 'application/json' },
    body: JSON.stringify({ file_name: name, content_type: 'image/png' }),
    redirect: 'error',
  })
  if (!r.ok) throw Error('Could not get an upload slot: ' + r.status)
  const slot = await r.json()
  const res = await fetch(slot.upload_url, {
    method: 'PUT',
    headers: { 'Content-Type': 'image/png' },
    body: png,
  })
  if (!res.ok) throw Error('Upload failed ' + res.status)
  return slot.file_url
}
if (process.argv[2] === 'status') {
  const jobs = readFileSync('art/jobs.jsonl', 'utf8')
    .trim()
    .split('\n')
    .map((line) => JSON.parse(line))
  for (const job of jobs.filter((job) => !existsSync('art/' + job.name))) {
    const { status, queue_position } = await api(job.status_url)
    console.log(job.name, status, queue_position ?? '')
  }
}
