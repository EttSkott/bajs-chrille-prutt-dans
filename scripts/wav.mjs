import { mkdirSync, writeFileSync } from 'node:fs'

export function save(name, rate, ...channels) {
  const size = channels[0].length * channels.length * 2
  const wav = Buffer.alloc(44 + size)
  wav.write('RIFF', 0)
  wav.writeUInt32LE(36 + size, 4)
  wav.write('WAVEfmt ', 8)
  wav.writeUInt32LE(16, 16)
  wav.writeUInt16LE(1, 20)
  wav.writeUInt16LE(channels.length, 22)
  wav.writeUInt32LE(rate, 24)
  wav.writeUInt32LE(rate * channels.length * 2, 28)
  wav.writeUInt16LE(channels.length * 2, 32)
  wav.writeUInt16LE(16, 34)
  wav.write('data', 36)
  wav.writeUInt32LE(size, 40)
  let peak = 0.001
  for (const track of channels) for (const x of track) peak = Math.max(peak, Math.abs(x))
  channels.forEach((track, c) => track.forEach((x,i) =>
    wav.writeInt16LE(Math.round(x * 30400 / peak), 44 + 2 * (i * channels.length + c))))
  mkdirSync('tmp', {recursive:true})
  writeFileSync('tmp/'+name+'.wav', wav)
}
