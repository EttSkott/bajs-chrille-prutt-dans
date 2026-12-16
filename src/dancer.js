import * as THREE from 'three'
import { OBJLoader } from 'three/addons/loaders/OBJLoader.js'
import { MTLLoader } from 'three/addons/loaders/MTLLoader.js'

const TAU = 2 * Math.PI
const path = import.meta.env.BASE_URL + 'model/'
const dances = ['SpongeBob Shuffle', 'Discoankan', 'Gummikycklingen', 'Helikoptern', 'Fisraketen']
export function danceName(combo) {
  return dances[Math.floor(combo / 8) % dances.length]
}

async function loadModel() {
  const [materials, map] = await Promise.all([
    new MTLLoader().setPath(path).loadAsync('BajsChrille.mtl'),
    new THREE.TextureLoader().setPath(path).loadAsync('BC_BaseColor.png')
  ])
  // The six textured materials share a single 2048px atlas.
  map.colorSpace = THREE.SRGBColorSpace
  materials.loadTexture = () => map
  materials.preload()
  for (const [name, mat] of Object.entries(materials.materials)) {
    const kd = materials.materialsInfo[name].kd
    // Blender wrote these coefficients in linear space.
    if (kd) mat.color.fromArray(kd)
    mat.specular.setScalar(.045)
    mat.shininess = 16
  }
  const model = await new OBJLoader().setMaterials(materials).setPath(path).loadAsync('BajsChrille.obj')
  const head = new THREE.Group()
  head.position.y = 1.64
  model.add(head)
  for (const child of [...model.children]) {
    if (/^BC_(Head|Hair|Beard|Red_nose|Eyes)$/.test(child.name)) head.attach(child)
  }
  model.position.y = -.975
  return {model, head}
}

// Rigid T-pose. Shift the body's center of mass to alternate the supporting foot.
function movement(name, beat) {
  const side = Math.floor(beat)%2 ? 1 : -1
  const p = beat%1, hop = 4*p*(1-p), wave = Math.sin(beat*Math.PI)
  let x=0, y=0, roll=0, turn=0, pitch=0, scale=1
  switch (name) {
    case 'SpongeBob Shuffle':
      x = side*hop*.155
      y = hop*.112
      turn = side*hop*.43
      roll = side*hop*.165
      pitch = .07 + Math.sin(p*TAU)*.08
      scale = .94+.07*hop
      break
    case 'Discoankan':
      scale = .83+.14*hop
      x = wave*.14
      roll = -.21*wave
      pitch = .26-.17*hop
      turn = Math.sin(beat*TAU)*.26
      break
    case 'Gummikycklingen':
      scale = .91+.12*Math.sin(beat*TAU)
      turn = .37*wave
      y = .095*hop
      pitch = -.22*Math.cos(beat*TAU)
      break
    case 'Helikoptern':
      turn = (beat%4)*Math.PI/2
      y = .12+.07*wave
      roll = .18*wave
      break
    case 'Fisraketen':
      y = hop*.31
      pitch = -.34*hop
      x = .1*wave
      roll = wave*.18
      scale = .82+.21*hop
  }
  return {x,y,roll,turn,pitch,scale}
}

export class Dancer {
  constructor(canvas) {
    this.canvas = canvas
    this.renderer = new THREE.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'low-power'})
    this.scene = new THREE.Scene()
    this.camera = new THREE.PerspectiveCamera(30,1,.1,20)
    this.body = new THREE.Group()
    const front = new THREE.DirectionalLight(0xffeddb,2.1)
    front.position.set(1.7,3,4)
    const rim = new THREE.DirectionalLight(0xff66cb,3)
    rim.position.set(1,2,-3)
    const blue = new THREE.DirectionalLight(0x74cfff,1.9)
    blue.position.set(-2,.5,-1)
    this.scene.add(this.body, new THREE.HemisphereLight(0xffefff,0x927acb,1.65),front,rim,blue)
    this.zoom = 1
    this.last = -5
  }

  async load() {
    const {model,head} = await loadModel()
    this.body.add(model)
    this.head = head
  }

  resize({cx,y,s}) {
    const side = Math.round(s*1.72)
    this.canvas.style.left = (cx-side/2)+'px'
    this.canvas.style.top = (y-s/2-side/2)+'px'
    this.renderer.setPixelRatio(Math.min(devicePixelRatio,1.55,1240/side))
    this.renderer.setSize(side,side)
  }

  pose(t, note, combo) {
    this.last=t
    this.poseType=note.result==='miss' ? 'miss' : combo%6===0 ? 'spin' : note.lane
  }

  draw(t,beat,combo,playing) {
    if (!this.head) return
    const m=movement(danceName(combo),beat)
    if (!playing) {
      m.turn += Math.sin(t*1.3)*.2
      m.x *= .55
      m.roll *= .65
      m.y *= .55
    }
    const age=t-this.last
    const f=Math.min(1,Math.max(0,age/(this.poseType==='spin'?.53:.39)))
    const bounce=Math.sin(f*Math.PI)
    this.head.rotation.y=0
    if (playing && f<1) {
      switch (this.poseType) {
        case 'miss':
          m.scale -= .18*bounce
          m.pitch += .44*bounce
          this.head.rotation.y = Math.sin(f*TAU*2)*bounce*.56
          break
        case 'spin': m.turn += TAU*f*f*(3-2*f); m.y += bounce*.2; break
        case 0: m.roll += bounce*.33; m.turn -= bounce*.45; break
        case 1: m.pitch += bounce*.58; m.scale -= .16*bounce; m.x += .048*Math.sin(f*TAU*3); break
        case 2: m.y += .31*4*f*(1-f); m.pitch -= bounce*.23; break
        case 3: m.roll -= bounce*.3; m.pitch -= bounce*.38; break
      }
    }
    this.body.scale.set(1+(1-m.scale)*.3,m.scale,1)
    this.body.rotation.set(m.pitch,m.turn,m.roll,'ZXY')
    this.body.position.set(m.x,.975*m.scale+m.y,0)
    this.zoom += ((playing?1+Math.min(combo,30)*.003:1)-this.zoom)*.1
    this.camera.position.set(0,1.63,6.21/this.zoom)
    this.camera.lookAt(0,.975,0)
    this.renderer.render(this.scene,this.camera)
  }
}
