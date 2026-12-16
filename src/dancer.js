import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { Wardrobe } from './wardrobe.js'
import { Rig } from './rig.js'
import { choreography, accent, airborne, crowdDrop } from './moves.js'

export class Dancer {
  constructor(canvas) {
    this.canvas=canvas
    this.renderer=new THREE.WebGLRenderer({canvas,alpha:true,antialias:true})
    this.scene=new THREE.Scene()
    this.camera=new THREE.PerspectiveCamera(30,1,.1,20)
    this.body=new THREE.Group()
    const front=new THREE.DirectionalLight(0xffeedb,2.2)
    front.position.set(1.7,3,4)
    const rim=new THREE.DirectionalLight(0xff66cb,3)
    rim.position.set(1,2,-3)
    const blue=new THREE.DirectionalLight(0x74cfff,1.9)
    blue.position.set(-2,.5,-1)
    this.scene.add(this.body,new THREE.HemisphereLight(0xffefff,0x927acb,1.75),front,rim,blue)
    this.zoom=1
    this.reset()
  }

  reset(style=0,now) {
    this.event={t:-10}
    this.style=style
    this.firstBeat=0
    this.transition=this.lastPose && now!==undefined ? {pose:this.lastPose,start:now}:null
    this.zoom=1
  }

  async load() {
    const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
    const {scene}=await loader.loadAsync(import.meta.env.BASE_URL+'model/chrille.glb')
    this.wardrobe=new Wardrobe(scene)
    this.rig=new Rig(scene)
    this.body.add(scene)
  }

  resize({cx,y,s}) {
    this.unit=s
    const side=Math.round(s*1.72)
    this.canvas.style.left=(cx-side/2)+'px'
    this.canvas.style.top=(y-s/2-side/2)+'px'
    this.renderer.setPixelRatio(Math.min(devicePixelRatio,1.38,1000/side))
    this.renderer.setSize(side,side)
  }

  switchDance(style,t,beat,firstBeat) {
    this.transition={pose:this.lastPose??choreography(beat-this.firstBeat,this.style),start:t}
    this.style=style
    this.firstBeat=firstBeat
  }

  pose(t,note) {
    this.event={t,lane:note.lane,miss:note.result==='miss'}
  }

  draw(t,beat,combo,playing,jet) {
    if(!this.rig) return
    if(this.dressing) {
      // Hold still enough to see the face and print in the dressing room.
      const p=choreography(0,0)
      Object.assign(p,{x:0,hip:0,twist:0,yaw:0,lean:0,tilt:0,bend:.02,look:0,
        nod:.06*Math.sin(t*2),down:.084+.014*Math.sin(t*3)})
      for(const d of [-1,1]) Object.assign(p.arms[d],{out:.135,height:-.419,front:.12,elbow:.3})
      this.lastPose=p
      this.rig.dance(p)
      this.canvas.style.transform=''
      this.body.rotation.set(0,.29*Math.sin(t*1.6),0)
      this.body.position.set(0,0,0)
      this.body.scale.setScalar(1)
      this.camera.position.set(0,1.62,this.closeup?1.54:5.54)
      this.camera.lookAt(0,this.closeup?1.665:.917,0)
      this.renderer.render(this.scene,this.camera)
      return
    }
    if(this.transition && t-this.transition.start>=.24)this.transition=null
    if(this.transition) this.transition.age=t-this.transition.start
    const p=choreography(beat-this.firstBeat,this.style,this.transition)
    if(playing && this.rave) crowdDrop(p,beat)
    const k=playing?accent(p,this.event,t,this.style,jet):0
    if(jet) airborne(p,jet)

    // Roll around the belt instead of swinging the head outside the canvas.
    const bank=jet?.bank??0
    this.body.rotation.z=bank
    this.body.rotation.y=p.turn
    const waist=.94*p.scale
    this.body.position.set(waist*Math.sin(bank),p.jump+waist*(1-Math.cos(bank)),0)
    this.body.scale.set(1-(p.scale-1)*.52,p.scale,1)
    this.canvas.style.transform=jet?'translate3d('+jet.x*this.unit+'px,'+(-jet.up*this.unit)+'px,0) scale('+(1-.36*jet.arc)+')':''
    this.lastPose=p
    this.rig.dance(p)
    this.zoom+=((playing?1.03+Math.min(combo,30)*.002:1.04)-this.zoom)*.1
    const shake=k*.035+(jet?.squash??0)*.021
    this.camera.position.set(shake*Math.sin(t*84),1.63+shake*Math.cos(t*92),6.21/this.zoom+p.jump*.94)
    this.camera.lookAt(shake*Math.cos(t*68),.98+p.jump*.55+shake*Math.sin(t*73),0)
    this.renderer.render(this.scene,this.camera)
  }
}
