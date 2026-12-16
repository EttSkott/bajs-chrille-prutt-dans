import * as THREE from 'three'

export const looks=[
  {name:'Original',edge:'#e0d4ff',base:'#201934'},
  {name:'Bassdasset',edge:'#bcff26',base:'#161022',denim:'#241a35'},
  {name:'Neonkräks',edge:'#ff3598',base:'#26e2ff',denim:'#54268b'},
  {name:'Folkhemsfis',edge:'#ffdc35',base:'#116be2',denim:'#122b60'},
  {name:'Kalsongkungen',edge:'#ffbe36',base:'#c06321',denim:'#391c26'}
]

// Draw the print once per outfit. Positions are normalized bind-pose
// coordinates in the supplied, quantized GLB. The print moves with the skin.
function jersey(index) {
  const {base,edge}=looks[index]
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=256
  const g=canvas.getContext('2d')
  g.fillStyle=base
  g.fillRect(0,0,256,256)
  function poly(color,...xy) {
    g.beginPath()
    for(let i=0;i<xy.length;i+=2)g.lineTo(xy[i],xy[i+1])
    g.closePath()
    g.fillStyle=color
    g.fill()
  }
  if(index===1) {
    for(let i=0;i<4;i++) {
      const y=118+23*i
      poly(i%2?edge:'#7657fa',0,y,128,y+55,256,y,256,y+12,128,y+67,0,y+12)
    }
    g.font='1000 65px Arial, sans-serif'
    g.fillStyle=edge
    g.textAlign='center'
    g.fillText('WC',128,129,120)
    g.fillRect(77,139,102,7)
  } else if(index===2) {
    for(let y=-70;y<340;y+=39)poly('#41269a',0,y,256,y-120,256,y-105,0,y+15)
    poly('#190f3f',114,47,194,47,144,107,186,107,80,224,112,147,72,147)
    poly(edge,119,53,181,53,131,114,170,114,97,195,123,141,83,141)
  } else if(index===3) {
    g.fillStyle=edge
    g.fillRect(91,0,32,256)
    g.fillRect(0,97,256,34)
  } else {
    let seed=814
    const random=()=>((seed=seed*16807%2147483647)/2147483647)
    for(let i=0;i<85;i++) {
      const x=random()*256,y=random()*256
      g.beginPath()
      g.ellipse(x,y,7+random()*11,6+random()*6,random()*3,0,Math.PI*2)
      g.fillStyle=edge
      g.fill()
      g.lineWidth=5
      g.strokeStyle='#351426'
      g.stroke()
    }
    poly('#fff3bc',92,82,111,98,128,64,145,98,164,82,152,132,104,132)
  }
  const map=new THREE.CanvasTexture(canvas)
  map.colorSpace=THREE.SRGBColorSpace
  return map
}

function bareFace(mesh) {
  const p=mesh.geometry.attributes.position
  const colors=[]
  for(let i=0;i<p.count;i++) {
    const x=Math.abs(p.getX(i)), y=p.getY(i), z=p.getZ(i)
    const eye=Math.exp(-((x-.29)**2/.033+(y+.035)**2/.024))
    const cheek=Math.exp(-((x-.38)**2/.045+(y+.28)**2/.062))
    const shade=(.88+.12*Math.max(0,z))*(1-.38*eye)
    colors.push(.48*shade,(.208-.036*cheek)*shade,(.132-.017*cheek)*shade)
  }
  mesh.geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3))
  return new THREE.MeshLambertMaterial({vertexColors:true,side:mesh.material.side})
}

// All changes are reversible. Never replace the shared atlas for unaffected
// body parts, beard or tattoos. Reuse the same skinned meshes and skeleton.
export class Wardrobe {
  constructor(model) {
    this.parts=[]
    this.prints=[]
    model.traverse(mesh=>{
      if(!mesh.isSkinnedMesh)return
      const {name,color,map,side}=mesh.material
      const original=new THREE.MeshLambertMaterial({color,map,side})
      mesh.material=original
      mesh.frustumCulled=false
      const part=mesh.name+' '+mesh.parent.name
      const flag=fragment=>part.includes('BC_'+fragment)
      const shirt=name==='Jersey_Albedo'
      const face=name==='Paint_Albedo'
      if(!face && !shirt && !['PaintWhite','Kohl','Carmine','Crimson','Denim_Albedo','Silver','Trim','Lace','Jersey','Stitch'].includes(name))return
      const item={mesh,original,name,flag,shirt,face,alt:face?bareFace(mesh):original.clone()}
      if(shirt) {
        // Use the opposite horizontal direction on the back of the top.
        // Flip per pixel so triangles at the side seams never stretch the logo.
        item.alt.onBeforeCompile=shader=>{
          shader.vertexShader='varying float printDepth;\n'+shader.vertexShader.replace(
            '#include <begin_vertex>','#include <begin_vertex>\nprintDepth = position.z;')
          const print=THREE.ShaderChunk.map_fragment.replaceAll('vMapUv','printUV')
          shader.fragmentShader='varying float printDepth;\n'+shader.fragmentShader.replace(
            '#include <map_fragment>', 'vec2 printUV = vec2(printDepth < 0. ? 1.-vMapUv.x : vMapUv.x, vMapUv.y);\n'+print)
        }
        const pos=mesh.geometry.attributes.position
        const coords=[]
        for(let i=0;i<pos.count;i++) coords.push(.5+.5*pos.getX(i),.5+.5*pos.getY(i))
        item.uv=mesh.geometry.attributes.uv
        item.printUV=new THREE.Float32BufferAttribute(coords,2)
      }
      this.parts.push(item)
    })
  }

  apply(index,clown) {
    const outfit=looks[index]
    for(const {mesh,original,name,flag,shirt,face,alt,uv,printUV} of this.parts) {
      mesh.material=original
      if(name==='Crimson' || name==='Carmine') mesh.visible=clown
      if(!clown && name==='Kohl' && flag('Eyes')) {
        alt.color.setRGB(.102,.039,.025)
        mesh.material=alt
      }
      if(!clown && (face || name==='PaintWhite')) {
        if(!face) alt.color.setRGB(.47,.19,.12)
        mesh.material=alt
      }
      if(shirt) {
        mesh.geometry.setAttribute('uv',index?printUV:uv)
        if(index) {
          this.prints[index]??=jersey(index)
          alt.map=this.prints[index]
          alt.color.set(0xffffff)
          mesh.material=alt
        }
      }
      if(!index || shirt || face) continue
      if(name==='Denim_Albedo') {
        alt.map=null
        alt.color.set(outfit.denim)
        mesh.material=alt
      } else if(name==='Trim'||name==='Lace'||name==='Silver'||name==='Stitch'||name==='Jersey') {
        alt.color.set(name==='Jersey'?outfit.base:outfit.edge)
        if(flag('Tank_top') && index===2) alt.color.set(0x291238)
        alt.emissive.copy(alt.color).multiplyScalar(.16)
        mesh.material=alt
      }
    }
  }
}
