// Tiny original arcade sprites. Build the textures once, then animate
// joints and the camera on a low-resolution canvas with nearest filtering.
const ink='#090820', shade='#171435', steel='#333363', edge='#6763a1'
const pink='#ff3796', ice='#42f8ff', lemon='#d7ff32', white='#fff6df'
const skin='#ffb073', light='#ffda91', shadow='#bc5362', beard='#381a32'

function tile(width,height,paint) {
  const sprite=document.createElement('canvas')
  sprite.width=width
  sprite.height=height
  const g=sprite.getContext('2d')
  const box=(x,y,w,h,color)=>{g.fillStyle=color;g.fillRect(x,y,w,h)}
  const steps=(x,y,w,heights,color)=>{
    for(const [inset,h] of heights) {
      box(x+inset,y,w-2*inset,h,color)
      y+=h
    }
  }
  paint(box,steps)
  return sprite
}

function hood(glint) {
  return tile(46,39,(r,steps)=>{
    // Chunky hood, blue rim light camera left and pink light camera right.
    const tiers=[[15,1],[11,2],[8,2],[6,2],[4,3],[3,4],[2,4],[1,5],[0,9],[2,3],[6,2],[10,2]]
    steps(0,0,46,tiers,ink)
    steps(2,2,42,[[12,1],[8,2],[5,3],[3,4],[2,6],[1,3],[0,9],[3,3],[7,2]],steel)
    r(13,2,18,1,edge);r(10,3,7,2,ice);r(7,5,5,2,'#44b9fc');r(5,8,4,4,edge)
    r(5,11,2,6,ice);r(3,18,2,8,ice);r(2,26,2,4,'#009ac9')
    r(31,4,4,2,pink);r(36,7,3,4,pink);r(39,12,2,7,'#b12278')
    r(41,20,2,9,pink);r(37,28,5,4,'#752369')
    steps(5,6,36,[[11,2],[7,2],[4,4],[2,5],[0,13],[5,4]],shade)
    steps(7,9,32,[[9,2],[4,3],[2,3],[0,11],[3,5],[7,4]],ink)
    // Jaw, hair, nose and a single crooked grin.
    steps(11,14,24,[[4,2],[1,3],[0,9],[2,3],[5,2],[8,1]],shadow)
    r(13,16,19,12,skin);r(15,26,14,4,skin);r(19,30,8,2,skin)
    r(14,24,5,2,light);r(22,25,3,1,shadow);r(13,15,19,2,beard)
    r(16,16,6,2,beard);r(15,16,3,3,beard);r(27,15,4,2,ink)
    r(20,28,8,1,ink);r(26,27,4,1,ink);r(21,27,6,1,white);r(28,26,2,1,ink)
    // Two neon lenses and moving specular stripe.
    r(7,17,32,4,ink);r(9,19,13,6,ink);r(24,19,13,6,ink)
    r(8,18,30,2,ice)
    for(const x of [10,25]) {
      r(x,19,11,4,'#1482c0');r(x+1,23,9,1,ice)
      r(x+1,19,9,3,'#201449');r(x,18,11,1,'#e1ffff')
      r(x,19,1,3,ice);r(x+10,19,1,3,ice)
      for(let y=0;y<4;y++) {
        const col=glint-y
        if(col>0&&col<10) r(x+col,19+y,2,1,white)
      }
      r(x+5,22,4,1,'#e557c4')
    }
    r(9,29,2,3,steel);r(11,31,3,3,steel);r(34,30,4,2,edge)
    r(13,34,4,2,edge);r(30,33,3,2,pink)
  })
}

function jacket() {
  return tile(44,34,(r,steps)=>{
    steps(0,0,44,[[8,2],[3,3],[1,4],[0,7],[4,4],[6,11],[7,3]],ink)
    r(5,5,34,10,steel);r(7,7,30,15,shade);r(8,19,28,12,shade)
    r(7,5,7,2,edge);r(5,7,4,9,ice);r(7,16,2,10,'#277ca7')
    r(33,6,5,3,'#aa3376');r(35,11,3,6,pink);r(33,18,3,9,'#932766')
    r(10,25,24,3,ink);r(11,24,20,2,steel);r(13,23,17,1,edge)
    r(10,29,24,2,steel);r(12,30,13,1,edge)
    for(const x of [12,30]) {r(x,7,1,11,edge);r(x,16,2,3,white)}
    r(14,9,16,6,ink);r(19,12,6,11,ink)
    r(15,9,14,4,lemon);r(20,11,4,11,lemon)
    r(15,9,14,1,white);r(20,13,1,7,white);r(20,21,4,1,'#6bc835')
  })
}

function chrille(clown) {
  return tile(36,44,(r,steps)=>{
    // Clown paint, slicked-back crest, red nose, thick brown beard.
    steps(1,5,34,[[10,2],[6,2],[3,4],[2,6],[0,8],[3,6],[5,4],[8,4],[13,3]],ink)
    steps(3,7,30,[[9,2],[6,3],[3,3],[1,5],[0,5],[3,5]],shadow)
    r(7,12,22,16,skin);r(3,20,4,5,skin);r(30,19,3,5,skin)
    r(4,21,2,2,shadow);r(30,20,2,2,shadow)
    steps(7,9,22,[[5,2],[2,2],[0,12],[3,4]],clown?white:skin)
    if(clown){r(7,21,5,4,'#e9adbd');r(24,21,5,4,'#e9adbd')}
    r(8,9,20,3,ink);r(9,4,18,5,ink);r(12,1,11,7,ink);r(15,0,5,5,beard)
    for(let i=0;i<5;i++) {r(10+i*3,6-i%3,3,5,beard);r(11+i*3,4-i%3,2,4,'#763348')}
    r(11,5,9,1,'#be6a55');r(5,12,3,6,beard);r(28,11,3,5,beard)
    for(const x of [9,20]) {
      r(x,15,7,5,ink);r(x+1,16,5,3,white);r(x+1,16,3,3,ink)
      r(x+1,16,1,1,white)
      if(clown){r(x+2,12,2,3,'#313368');r(x+3,20,2,3,'#313368')}
    }
    r(9,13,4,2,ink);r(23,13,4,2,ink)
    steps(5,25,26,[[0,6],[1,3],[2,3],[5,3],[9,2]],beard)
    for(const x of [7,11,17,22,25]) r(x,30+x%4,2,4,'#733346')
    r(14,37,2,4,ink);r(21,34,3,5,ink);r(15,40,5,3,ink)
    if(!clown) {
      r(15,20,4,3,light);r(14,22,6,2,shadow)
      r(12,26,12,4,ink);r(13,26,10,2,white)
      return
    }
    r(10,24,16,5,'#c71d55');r(12,26,12,5,ink);r(13,26,10,2,white)
    r(16,29,6,2,'#ff5773')
    steps(12,18,11,[[3,1],[1,1],[0,5],[2,2]],'#901044')
    r(13,20,9,4,'#ff163d');r(15,19,5,5,'#ff343c');r(14,20,3,2,white)
  })
}

export function sprites(clown=true) {
  return {hood:[4,7,10,13].map(hood),jacket:jacket(),head:chrille(clown)}
}
