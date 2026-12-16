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

test('every loop wraps smoothly and the GLB remains posed at every subdivision',()=>{
  const rig=loadSkeleton()
  for(const [style,name] of names.entries()) {
    for(let i=0;i<256;i++) {
      const beat=i/32, p=choreography(beat,style)
      compare(p,choreography(beat+8,style),1e-6)
      compare(p,choreography(beat-.00001,style),.001)
      rig.dance(p)
      for(const {bone} of Object.values(rig.bones)) {
        assert.ok(Math.abs(bone.quaternion.length()-1)<.0001,name+' '+bone.name+' '+beat)
      }
    }
  }
})

test('muzz feet stay planted, the glide pivots, kicks alternate and the raised hand flexes',()=>{
  const rig=loadSkeleton()
  for(let i=0;i<48;i++) {
    rig.dance(choreography(i/32,0))
    for(const [sign,side] of [[-1,'R'],[1,'L']]) {
      const foot=rig.bones['foot'+side].bone.getWorldPosition(new Vector3())
      assert.ok(foot.distanceTo(new Vector3(sign*.255,.159,0))<.002,foot.toArray().join(','))
    }
  }
  assert.ok(choreography(2.25,0).legs[1].toe*choreography(2.75,0).legs[1].toe<0)
  assert.ok(choreography(4.5,0).legs[1].kick*choreography(5.5,0).legs[1].kick<0)
  const pose=choreography(6.5,0)
  assert.ok(pose.arms[-1].elbow>.9 && pose.arms[1].height>.37 && pose.arms[1].point===1)
  rig.dance(pose)
  const joint=rig.bones.middle02L.bone
  const offbeat=joint.quaternion.clone()
  rig.dance(choreography(7,0))
  assert.ok(offbeat.angleTo(joint.quaternion)>.38)
  rig.dance(pose)
  assert.ok(offbeat.equals(joint.quaternion))
})

test('later hits do not interrupt a combo turn, landing bends knees before resetting',()=>{
  for(const side of [-1,1]) {
    const f={side,mega:true,lane:1,start:0,duration:1,width:.43,height:.293}
    for(let i=2;i<=8;i++) {
      const jet=flightPose(f,i/10), p=choreography(i,0)
      accent(p,{lane:i%4,t:i/10-.06},i/10,0,jet)
      airborne(p,jet)
      assert.equal(p.turn,jet.turn)
      assert.ok(jet.up>.15)
    }
    const p=choreography(0,0)
    airborne(p,flightPose(f,1.135))
    assert.ok(p.down>.32 && p.scale<.86)
    const end=flightPose(f,landingEnd)
    assert.ok(Math.abs(end.turn-side*2*Math.PI)<1e-6)
    assert.ok(Math.abs(end.x)+end.up+end.squash+end.air+end.bank<1e-6)
  }
})

test('planted muzz, alternating slides, jump takeoffs and liquid locks',()=>{
  const rig=loadSkeleton()
  const sample=(name,b)=>choreography(b,names.indexOf(name))
  for(let i=0;i<256;i++) {
    rig.dance(sample('Mirin’ Muzz',i/32))
    for(const [d,side] of [[-1,'R'],[1,'L']]) {
      const foot=rig.bones['foot'+side].bone.getWorldPosition(new Vector3())
      assert.ok(foot.distanceTo(new Vector3(d*.274,.159,.052*d))<.003,'plant '+side+' '+i/32+' '+foot.toArray())
    }
    const run=sample('Running Man',i/32)
    assert.ok(Math.min(run.legs[-1].up,run.legs[1].up)<1e-6)
  }
  for(const d of [-1,1]) {
    const b=d<0?1:0
    assert.ok(sample('Running Man',b).legs[d].kick>.27)
    assert.ok(sample('Running Man',b+.99).legs[d].kick<-.28)
    assert.ok(sample('Running Man',b+1.5).legs[d].up>.38)
    assert.ok(sample('Liquid Lock',4).arms[d].height*sample('Liquid Lock',5).arms[d].height<0)
    assert.equal(sample('Jumpstyle',b).jump,0)
    assert.ok(sample('Jumpstyle',b+.5).jump>.14)
  }
  assert.ok(sample('Melbourne Shuffle',1).x-sample('Melbourne Shuffle',3).x>.5)
})

test('arm rotation stays continuous through every step and loop boundary',()=>{
  const rig=loadSkeleton()
  const arms=['forearmR','forearmL','upper_armR','upper_armL']
  for(const [style,name] of names.entries()){
    const last={}
    for(let i=0;i<=512;i++){
      rig.dance(choreography(i/64,style))
      for(const key of arms){
        const q=rig.bones[key].bone.quaternion
        if(i)assert.ok(q.angleTo(last[key])<.38,name+' '+key+' at '+i/64)
        last[key]=q.clone()
      }
    }
  }
})

test('motion report',()=>{
  const rig=loadSkeleton()
  for(const [style,name] of names.entries()){
    const last={},peaks={},at={}
    for(let i=0;i<=512;i++){
      rig.dance(choreography(i/64,style))
      for(const [key,{bone}] of Object.entries(rig.bones)){
        if(!/forearm|upper_arm|thigh|shin|foot/.test(key)) continue
        const a=i?bone.quaternion.angleTo(last[key]):0
        if(a>(peaks[key]||0)){peaks[key]=a;at[key]=i/64}
        last[key]=bone.quaternion.clone()
      }
    }
    console.log("ROT",name,...Object.entries(peaks).sort((a,b)=>b[1]-a[1]).slice(0,4).map(([k,v])=>k+'='+Math.round(v*57.296)+'@'+at[k]))
  }
})