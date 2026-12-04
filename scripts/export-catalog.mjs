// Exports the product sheets and reviews used by the front end into
// backend/data/catalog.json, so the Rust API and the site share one source.
// Usage: node scripts/export-catalog.mjs
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { detailedProducts, productReviews, accessoryReasons } from '../src/productDetails.js'

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)))
const out = path.join(root, 'backend', 'data', 'catalog.json')
const catalog = { products: detailedProducts, reviews: productReviews, accessoryReasons }
fs.writeFileSync(out, JSON.stringify(catalog, null, 2) + '\n')
console.log(`Wrote ${path.relative(root, out)}: ${detailedProducts.length} products, ${Object.values(productReviews).flat().length} reviews`)
