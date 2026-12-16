import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Bone, Group, Vector3 } from 'three'
import { Rig } from '../src/rig.js'
import { names, choreography, accent, airborne } from '../src/moves.js'
import { flightPose, landingEnd } from '../src/flight.js'

// Read the production rig without needing a GPU or a texture decoder in Node.
function loadSkeleton() {
  const data=readFileSync(new URL('../public/model/chrille.glb',import.meta.url))
  const {nodes,skins}=JSON.parse(data.toString('utf8',20,20+data.readUInt32LE(12)))
  const model=new Group()
  const bones=new Map()
  for(const id of skins[0].joints) {
    const node=nodes[id], bone=new Bone()
    bone.name=node.name
    if(node.translation) bone.position.fromArray(node.translation)
    if(node.rotation) bone.quaternion.fromArray(node.rotation)
    if(node.scale) bone.scale.fromArray(node.scale)
    bones.set(id,bone)
    model.add(bone)
  }
  for(const [id,bone] of bones) for(const child of nodes[id].children??[]) {
    if(bones.has(child)) bone.add(bones.get(child))
  }
  return new Rig(model)
}

function compare(a,b,tolerance) {
  for(const key in a) {
    if(typeof a[key]==='object') compare(a[key],b[key],tolerance)
    else assert.ok(Math.abs(a[key]-b[key])<tolerance,key+' '+a[key]+' vs '+b[key])
  }
}


for (const [style,name] of names.entries()){
 const rig=loadSkeleton()
 const prev={},max={}
 for(let i=0;i<8*60;i++){
  const p=choreography(i/60,style)
  rig.dance(p)
  for(const [k,j] of Object.entries(rig.bones)) {
    const q=j.bone.quaternion
    if(prev[k]){
      const angle=q.angleTo(prev[k])*180/Math.PI
      if(!max[k]||angle>max[k].angle) max[k]={angle,beat:i/60}
    }
    prev[k]=q.clone()
  }
 }
 console.log('TURN_',name,JSON.stringify(Object.entries(max).sort((a,b)=>b[1].angle-a[1].angle).slice(0,6)))
}
