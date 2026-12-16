import { readFile, mkdir, writeFile } from 'node:fs/promises'
import { unzipSync } from 'fflate'
import sharp from 'sharp'

// Only the three explicitly named assets ever get extracted.
const source = await readFile('assets/BajsChrille_OBJ.zip')
const files = unzipSync(source)
await mkdir('public/model', {recursive:true})
for (const name of ['BajsChrille.obj', 'BajsChrille.mtl', 'BC_BaseColor.png']) {
  if (!files[name]) throw Error('Saknas i modellarkivet: ' + name)
  await writeFile('public/model/' + name, files[name])
}
for (const width of [180, 192, 512]) {
  await sharp('public/icon.svg').resize(width, width).png().toFile('public/icon-' + width + '.png')
}
