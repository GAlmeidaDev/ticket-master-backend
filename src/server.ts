import { buildApp } from './app.js'

const app = buildApp()

console.log('Starting backend skeleton:', app.name)
console.log('Loaded route groups:', app.routes.map((route) => route.basePath))
