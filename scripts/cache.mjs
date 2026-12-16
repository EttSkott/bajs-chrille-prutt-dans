import { readFile, readdir, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'

// Include Vite's hashed output in the offline cache, even on first install.
const paths=['./', './manifest.webmanifest','./icon-192.png','./icon-512.png']
for (const dir of ['assets','model','audio']) {
  for (const name of await readdir('dist/'+dir)) paths.push('./'+dir+'/'+name)
}
const hash=createHash('sha256')
for (const url of paths) hash.update(await readFile(url==='./'?'dist/index.html':'dist/'+url.slice(2)))
const sw=await readFile('dist/sw.js','utf8')
await writeFile('dist/sw.js',sw.replace('BUILD_ID',hash.digest('hex').slice(0,12)).replace('/*ASSETS*/[]',JSON.stringify(paths)))
