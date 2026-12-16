import sharp from 'sharp'

for (const width of [180, 192, 512]) {
  await sharp('public/icon.svg').resize(width, width).png().toFile('public/icon-' + width + '.png')
}
