import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { Rig } from './rig.js'
import { choreography, accent } from './moves.js'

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

  reset() {
    this.event={t:-10}
    this.style=0
    this.zoom=1
  }

  async load() {
    const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
    const {scene}=await loader.loadAsync(import.meta.env.BASE_URL+'model/chrille.glb')
    scene.traverse(mesh=>{
      if(!mesh.isSkinnedMesh) return
      // Only one dancer is rendered. Avoid dynamic bounding spheres per limb.
      mesh.frustumCulled=false
      const {color,map,side}=mesh.material
      mesh.material=new THREE.MeshLambertMaterial({color,map,side})
    })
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

  pose(t,note,combo) {
    this.event={t,lane:note.lane,miss:note.result==='miss',spin:combo>0 && combo%8===0}
  }

  draw(t,beat,combo,playing,jet) {
    if(!this.rig) return
    const style=playing?this.style:Math.floor(beat/8)%4
    const p=choreography(beat,style)
    const k=playing?accent(p,this.event,t,style):0
    if(jet) {
      p.turn+=jet.turn
      p.down+=jet.squash*.22
      p.scale-=jet.squash*.12
      p.jump*=1-jet.arc
      p.bend+=jet.squash*.38
      for(const d of [-1,1]) {
        p.legs[d].up+=.21*jet.arc
        p.legs[d].kick-=.24*jet.arc
        p.arms[d].height+=jet.arc*(jet.lane%2?.28:.12)
      }
    }
    const arc=jet?.arc??0
    this.body.rotation.z=jet?Math.sin(jet.turn)*arc*(jet.lane%2?.75:-.5):0
    this.canvas.style.transform=jet?'translate3d('+jet.x*this.unit+'px,'+(-jet.up*this.unit)+'px,0) scale('+(1-.27*arc)+')':''
    this.rig.dance(p)
    this.body.scale.set(1-(p.scale-1)*.52,p.scale,1)
    this.body.rotation.y=p.turn+.115*Math.sin(beat*Math.PI)
    this.body.position.y=p.jump
    this.zoom+=((playing?1.045+Math.min(combo,30)*.003:1.04)-this.zoom)*.1
    const shake=k*.035
    this.camera.position.set(shake*Math.sin(t*84),1.63+shake*Math.cos(t*92),6.21/this.zoom+p.jump*.94)
    this.camera.lookAt(shake*Math.cos(t*68),.98+p.jump*.55+shake*Math.sin(t*73),0)
    this.renderer.render(this.scene,this.camera)
  }
}
