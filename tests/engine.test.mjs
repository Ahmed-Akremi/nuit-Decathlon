// Tests of the in-browser smart engine (src/productDetails.js).
// Same expectations as the Rust engine in backend/src/engine.rs.
// Run: npm test
import test from 'node:test'
import assert from 'node:assert/strict'
import {
  analyseReview,
  detailedProducts,
  productReviews,
  rankReviews,
  recommendSize,
  summariseReviews,
} from '../src/productDetails.js'

const socks = detailedProducts.find((p) => p.id === 'run-socks-ankle')
const bike = detailedProducts.find((p) => p.id === 'gravel-gr520')
const review = (text, rating, level = 'beginner', use = 'running', date = '2026-11-01', helpful = 3) => ({
  id: 1, author: 'Test', rating, level, use, date, helpful, text,
})

test('catalogue has one simple and one technical product', () => {
  assert.equal(socks.complexity, 'simple')
  assert.equal(bike.complexity, 'technical')
  assert.ok(socks.packs.length >= 2)
  assert.ok(bike.geometry.rows.every((row) => row.values.length === bike.geometry.columns.length))
  assert.equal(bike.geometry.riderHeight.length, bike.geometry.columns.length)
})

test('pack prices get cheaper per pair', () => {
  const perPair = socks.packs.map((p) => p.price / p.qty)
  for (let i = 1; i < perPair.length; i += 1) assert.ok(perPair[i] < perPair[i - 1])
})

test('analyseReview finds topics and tone', () => {
  const good = analyseReview(review('Very comfortable, great value with the pack.', 5))
  assert.ok(good.topics.includes('comfort'))
  assert.ok(good.topics.includes('value'))
  assert.ok(good.sentiment > 0.5)
  const bad = analyseReview(review('Too tight, the sock slipped under the heel.', 2))
  assert.ok(bad.topics.includes('sizing'))
  assert.ok(bad.sentiment < 0)
})

test('sentiment is bounded to [-1, 1]', () => {
  assert.ok(analyseReview(review('great good excellent comfortable stable smooth', 5)).sentiment <= 1)
  assert.ok(analyseReview(review('too tight wore slipped slower heavier thin', 1)).sentiment >= -1)
})

test('rankReviews puts same level and use first, with reasons', () => {
  const ranked = rankReviews(
    [review('Fine for races.', 4, 'expert', 'road', '2026-10-01', 30), review('Comfortable for my first runs.', 4, 'beginner', 'running', '2026-10-01', 30)],
    { level: 'beginner', use: 'running' },
  )
  assert.equal(ranked[0].level, 'beginner')
  assert.ok(ranked[0].reasons.includes('Beginner like you'))
  assert.ok(ranked[0].reasons.includes('Same use: running'))
})

test('rankReviews filters by topic', () => {
  const ranked = rankReviews(productReviews['gravel-gr520'], { level: 'beginner', topic: 'service' })
  assert.ok(ranked.length > 0)
  assert.ok(ranked.every((r) => r.topics.includes('service')))
})

test('summary surfaces the workshop wait as a watch-out', () => {
  const summary = summariseReviews(productReviews['gravel-gr520'])
  assert.ok(summary.pros.includes('performance'))
  assert.ok(summary.cons.includes('service'))
  assert.equal(summariseReviews([]).topics.length, 0)
})

test('sock size from shoe size', () => {
  const twin = { height: 178, inseam: 82 }
  assert.equal(recommendSize(socks, twin, { shoeSize: 40 }).size, '39-42')
  const top = recommendSize(socks, twin, { shoeSize: 42 })
  assert.equal(top.size, '39-42')
  assert.match(top.note, /43-46/)
  assert.equal(recommendSize(socks, twin, { shoeSize: 44 }).size, '43-46')
})

test('frame size from height and inseam', () => {
  assert.equal(recommendSize(bike, { height: 178, inseam: 82 }).size, 'M')
  assert.equal(recommendSize(bike, { height: 155, inseam: 70 }).size, 'XS')
  assert.equal(recommendSize(bike, { height: 199, inseam: 95 }).size, 'XL')
  const short = recommendSize(bike, { height: 178, inseam: 79 })
  assert.equal(short.size, 'S')
  assert.match(short.note, /standover/)
})

test('backend catalogue export is up to date', async () => {
  const fs = await import('node:fs')
  const exported = JSON.parse(fs.readFileSync(new URL('../backend/data/catalog.json', import.meta.url), 'utf8'))
  assert.deepEqual(exported.products, JSON.parse(JSON.stringify(detailedProducts)), 'run: node scripts/export-catalog.mjs')
  assert.deepEqual(exported.reviews, productReviews)
})
