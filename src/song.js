// Measured kick & snare times in the actual Suno MP3. The break at 60s
// advances slightly, so a single fixed BPM would drift across the track.
const anchors = [
  [0,1.282],[8,5.152],[17,9.507],[26,13.832],[34,17.687],
  [42,21.537],[50,25.387],[58,29.232],[66,33.082],[74,36.927],
  [81,40.287],[89,44.132],[97,47.972],[105,51.812],[113,55.647],
  [121,59.487],[125,61.332],[133,65.202],[142,69.552],[151,73.877],
  [159,77.732],[167,81.587],[175,85.432],[183,89.277],[191,93.127]
]

function interpolate(value,axis,grid=anchors) {
  let i=1
  while(i<grid.length-1 && grid[i][axis]<value) i++
  const a=grid[i-1], b=grid[i]
  return a[1-axis]+(value-a[axis])/(b[axis]-a[axis])*(b[1-axis]-a[1-axis])
}
export const atBeat=beat=>interpolate(beat,0)
export const beatAt=time=>interpolate(time,1)

// Each character is an eighth. '-' extends a hold. Leave room to lift
// before reusing a thumb. Chords always have one note on either side.
const chords = { A:[0,3], B:[1,2], C:[0,2], D:[1,3] }
const phrases = [
  ['........', '0...3...', '1...2...', '0.2.1.3.'],
  ['2-----..', '1.2.1...', '3...0...', '2.1.2...'],
  ['0.2.1.3.', '0.2.1...', '3.1.2.0.', '1----.3.'],
  ['0.3.0.3.', '1.2..1..', '3.0.3.0.', '3----.1.'],
  ['0.21..3.', '0.21..3.', '1.30..2.', '0----.2.'],
  ['0.2..13.', '1.3..02.', '3.10.2..', '2-----..'],
  ['A...1.2.', 'B...0.3.', 'A...1.2.', 'B...3...'],
  ['0.21A...', '3.12B...', '0.3..12.', '1----.2.'],
  ['C...1.30', 'D...0.21', 'C.1.3.0.', '3----.0.'],
  ['0.2.1.3.', '0213A...', '3.1.2.0.', '0----.3.'],
  ['0213A.1.', '3120B.3.', '0.21.30.', '2------.'],
  ['1302A.2.', '2031B.0.', '0.32.13.', 'B.0.A...']
]

// Muzzing 01. The opening drifts slightly until the first drop at
// 16.49 s. Keep the two buildups sparse enough to see the stage gags.
const raveGrid=[[0,.379],[2,1.2],[5,2.423],[8,3.64],[10,4.45],
  [16,6.875],[23,9.694],[26,10.896],[30,12.493],[36,14.895],
  [40,16.494],[48,19.695],[72,29.295],[96,38.894],[106,42.894],
  [120,48.496],[135,54.495],[144,58.098]]
const hardstyle=[
  ['........','0...3...','1...2...','0.3.1.2.'],
  ['0----.3.','1.2..0..','3.0.2.1.','3..0..2.'],
  ['1...3...','2------.','A...1.2.','2----.1.'],
  ['3.0.2.1.','A...B...','3-----..','0...2...'],
  ['A...1.2.','0.21..3.','B...0.3.','1.20..3.'],
  ['1.3.0.2.','1.30..2.','A...B...','0-----..'],
  ['3.1.2.0.','3.12..0.','D...0.2.','1----.3.'],
  ['C...1.3.','0.21..3.','B...0.3.','2-----..'],
  ['0.3.1.2.','0.31..2.','1.20..3.','B...A...']
]

export function song(rave=false) {
  const grid=rave?raveGrid:anchors
  const toTime=beat=>interpolate(beat,0,grid)
  const toBeat=time=>interpolate(time,1,grid)
  const notes=[]
  const bars=rave?hardstyle:phrases
  bars.flat().forEach((bar,i)=>{
    for(let slot=0;slot<bar.length;slot++) {
      const key=bar[slot]
      if(key==='.' || key==='-') continue
      const beat=i*4+slot/2
      let length=0
      while(bar[slot+1+length]==='-') length++
      for(const lane of chords[key] ?? [Number(key)]) {
        const note={time:toTime(beat),beat,lane}
        if(length) note.end=toTime(beat+length/2)
        notes.push(note)
      }
    }
  })
  return {notes,atBeat:toTime,beatAt:toBeat,duration:rave?60.0135:94.009}
}
