import { Quaternion, Vector3, Euler } from 'three'

const vec = (x=0,y=0,z=0)=>new Vector3(x,y,z)
const rot = (x=0,y=0,z=0)=>new Quaternion().setFromEuler(new Euler(x,y,z,'YXZ'))
const inverse = q=>q.clone().invert()
const identity = rot()
const fingerAxis=vec(1,0,0)
const curl=new Quaternion()

// All targets are in model space. Solve in bind coordinates, then convert the
// rotations back to the local axes Blender chose for each bone.
export class Rig {
  constructor(model) {
    this.bones = {}
    model.updateMatrixWorld(true)
    model.traverse(bone => {
      if (!bone.isBone) return
      const name = bone.name.replaceAll('.','')
      this.bones[name] = {
        bone, rest:bone.getWorldQuaternion(new Quaternion()),
        origin:bone.getWorldPosition(vec()), rotation:identity,
        parent:this.bones[bone.parent.name.replaceAll('.','')]
      }
    })
    for (const joint of Object.values(this.bones)) {
      joint.pos = joint.origin.clone()
      if (joint.parent) joint.offset = joint.origin.clone().sub(joint.parent.origin)
    }
    const pelvis=this.bones.pelvis
    this.center = pelvis.bone.position.clone()
    this.digits={L:[],R:[]}
    for(const suffix of ['L','R']) {
      for(const finger of ['index','middle','ring','little','thumb']) {
        for(let i=1;i<=3;i++) {
          const joint=this.bones[finger+'0'+i+suffix]
          if(!joint) continue
          const amount=finger==='thumb'?.23:[0,.69,.97,.55][i]
          this.digits[suffix].push({bone:joint.bone,bind:joint.bone.quaternion.clone().normalize(),
            amount,index:finger==='index'})
        }
      }
    }
  }

  place(name,delta) {
    const j=this.bones[name], parent=j.parent
    j.rotation=delta
    if (parent) {
      j.pos.copy(j.offset).applyQuaternion(parent.rotation).add(parent.pos)
      j.bone.quaternion.copy(parent.rest).invert().multiply(inverse(parent.rotation))
        .multiply(delta).multiply(j.rest)
    }
  }

  // Intersect two spheres, choosing the bend direction with a pole vector.
  // Ankle and wrist targets are clamped to the length of the actual limb.
  limb(a,b,c,goal,pole,endRotation) {
    const A=this.bones[a], B=this.bones[b], C=this.bones[c]
    const start=A.offset.clone().applyQuaternion(A.parent.rotation).add(A.parent.pos)
    const u=B.offset.length(), v=C.offset.length()
    const axis=goal.clone().sub(start)
    const reach=u+v-.001
    let length=Math.max(Math.abs(u-v)+.002,axis.length())
    // Ease wrists into full extension instead of snapping the elbow straight.
    // Boots keep exact contact on the floor.
    if(!endRotation && length>reach-.055) {
      length=reach-.055*Math.exp((reach-.055-length)/.055)
    }
    length=Math.min(reach,length)
    axis.normalize()
    const along=(length*length+u*u-v*v)/(2*length)
    const out=Math.sqrt(Math.max(0,u*u-along*along))
    pole.addScaledVector(axis,-pole.dot(axis)).normalize()
    const first=axis.clone().multiplyScalar(along).addScaledVector(pole,out)
    const second=axis.multiplyScalar(length).sub(first)
    const orient=(rest,to)=>new Quaternion().setFromUnitVectors(rest.clone().normalize(),to.normalize())
    const upper=orient(B.offset,first)
    this.place(a,upper)
    // Let the forearm follow the upper arm before bending the elbow.
    // Rotating directly from bind pose can flip the wrist on cross-body hooks.
    const lower=endRotation ? orient(C.offset,second) :
      orient(C.offset.clone().applyQuaternion(upper),second).multiply(upper)
    this.place(b,lower)
    this.place(c,endRotation ?? this.bones[b].rotation)
  }

  dance(p) {
    const hip=this.bones.pelvis
    hip.bone.position.copy(this.center).add(vec(p.x,-p.down,p.z))
    this.place('pelvis',rot(0,p.twist,p.hip))
    hip.pos.copy(hip.origin).add(vec(p.x,-p.down,p.z))
    const torso=rot(p.bend,p.yaw,p.lean)
    this.place('spine',hip.rotation.clone().slerp(torso,.36))
    this.place('spine001',hip.rotation.clone().slerp(torso,.72))
    this.place('chest',torso)
    this.place('neck',rot(p.bend*.72,p.yaw*.7,p.lean*.8))
    this.place('head',rot(p.nod,p.look,p.lean*.45+p.tilt))
    for (const [d,suffix] of [[-1,'R'],[1,'L']]) {
      const leg=p.legs[d], arm=p.arms[d]
      const ankle=vec(d*leg.width,.159+leg.up,leg.kick)
      this.limb('thigh'+suffix,'shin'+suffix,'foot'+suffix,
        ankle,vec(d*leg.splay,0,1),rot(leg.toe,d*leg.splay*.65+leg.swivel,0))
      // Raise the collarbone on a high reach and roll it forward for a punch.
      const lift=Math.max(-.07,arm.height*.66)
      const reach=.62*(arm.front-.12)
      const clavicle=torso.clone().multiply(rot(0,-d*reach,d*lift))
      this.place('clavicle'+suffix,clavicle)
      const shoulder=this.bones['clavicle'+suffix].pos.clone()
        .add(this.bones['upper_arm'+suffix].offset.clone().applyQuaternion(clavicle))
      const wrist=vec(d*arm.out,arm.height,arm.front)
        .applyQuaternion(rot(p.bend*.55,p.yaw,p.lean)).add(shoulder)
      this.limb('upper_arm'+suffix,'forearm'+suffix,'hand'+suffix,
        wrist,vec(d,-.83+arm.elbow*.92,-.68+.46*arm.elbow).applyQuaternion(torso))
      for(const {bone,bind,amount,index} of this.digits[suffix]) {
        const closing=arm.grip*(index?1-arm.point:1)
        bone.quaternion.copy(bind).multiply(curl.setFromAxisAngle(fingerAxis,-amount*closing))
      }
    }
  }
}
