// The face ink is drawn in a transparent 40 × 40 field, top scanline first.
// One set of UVs wraps the nose bridge and both cheek planes of the block head.
import * as T from 'three'

const SIZE=40
const mix=(a,b,t)=>{
  const channel=s=>Math.round(((a>>s)&255)*(1-t)+((b>>s)&255)*t)
  return channel(16)<<16 | channel(8)<<8 | channel(0)
}

// Outer edge, brow rise, inner edge, eye opening and upper eyelid slope.
// Each personality changes the silhouette of the brow and eyelids at rest.
const glances={
  stern:[5,5,10,4,2], warm:[9,5,7,5,0], fierce:[4,5,11,3,3],
  wary:[9,7,5,4,0], calm:[7,6,8,4,1], smug:[7,4,9,3,1]
}
const voice=[0,1,2,1,3,1,0,2,3,2,1,0,3,1]

export function facePixels(cfg,mood='idle',blink=0,mouth=0){
  const data=new Uint8Array(SIZE*SIZE*4)
  const {temper='stern',mark='none',age=30,skin=0xe2a47f,hair=0x312933,eyes=0x6a4130}=cfg
  const seed=(cfg.seed||0)>>>0
  const female=cfg.sex==='f',senior=age>=54,child=age<17
  const fierce=temper==='fierce',wary=temper==='wary',smug=temper==='smug'
  const soft=mood==='soft',battle=mood==='battle',hurt=mood==='hurt',talk=mood==='talk'
  const hard=battle || hurt,kind=soft||temper==='warm'
  const ink=mix(hair,0x180f1c,.87),brow=mix(hair,ink,senior?.09:.41)
  const dark=mix(skin,0x571f23,.54),line=mix(skin,0x551d1f,.73)
  const light=mix(skin,0xffeed5,.5),blush=mix(skin,0xdc4848,.72)
  const beard=mix(hair,ink,senior?.08:.29),beam=mix(beard,0xffdbad,senior?.36:.22)
  const side=seed%2, shift=((seed>>>1)%3)-1
  const lip=female?mix(skin,0x9b2037,.75):mix(skin,0x581e21,.76)
  function rect(x,y,w,h,col,opacity=1){
    if(!w || !h || !opacity)return
    for(let j=Math.max(y,0);j<Math.min(y+h,SIZE);j++){
      for(let i=Math.max(x,0);i<Math.min(x+w,SIZE);i++){
        const k=(j*SIZE+i)*4
        const under=data[k+3]/255*(1-opacity),a=under+opacity
        data[k]  =Math.round((((col>>>16)&255)*opacity+data[k]*under)/a)
        data[k+1]=Math.round((((col>>>8)&255)*opacity+data[k+1]*under)/a)
        data[k+2]=Math.round(((col&255)*opacity+data[k+2]*under)/a)
        data[k+3]=Math.round(a*255)
      }
    }
  }
  function lineTo(x,y,X,Y,col,alpha=1,bold=1){
    const steps=Math.max(1,Math.abs(x-X),Math.abs(y-Y))
    for(let i=0;i<=steps;i++){
      const a=i/steps
      rect(Math.round(x+(X-x)*a),Math.round(y+(Y-y)*a),bold,bold,col,alpha)
    }
  }
  // Shade the temples only. The fringe leaves a small strip of skin above
  // the decal, so a solid top edge would read as an extra forehead crease.
  for(const x of [0,34])rect(x,0,6,5,ink,.055)
  if(senior || age>41){
    rect(12,2,16,1,dark,.48);rect(15,3,9,1,light,.57)
    if(senior)rect(15,5,10,1,dark,.45)
  }
  const [outer,peak,inner,opening,slope]=glances[temper]||glances.stern
  const closed=hurt || blink===2 || (soft&&(senior||temper==='warm'))
  const eyeY=13+(seed%5===1?1:0)+(child?1:0)
  for(let s=0;s<2;s++){
    const pen=(x,y,w,h,c,a)=>rect(s?SIZE-x-w:x,y,w,h,c,a)
    const high=(s===side)&&(smug||wary)
    const top=eyeY+Number(s===side&&smug)-Number(child)
    // Warm lower lid, nasolabial plane and rim of the cheekbone.
    pen(0,5,2,16,dark,.18);pen(1,16,5,7,dark,.14)
    pen(4,19,7,2,light,.52)
    if(female||child||kind){
      pen(2,21,8,2,blush,.29);pen(4,22,5,2,blush,.24)
    }
    if(senior || fierce){
      pen(3,20,8,1,dark,.63);pen(1,18,3,1,dark,.64)
      pen(3,19,6,1,light,.4)
      pen(13,24,2,2,dark,.46);pen(12,26,2,3,dark,.44)
      if(senior)pen(11,28,1,4,dark,.52)
    }
    if(mark==='paint'){
      for(let k=0;k<8;k++){
        pen(k+1,24-(k>>1),2,3,0xa92223,.87)
        pen(k,29-(k>>1),1,2,0xb83222,.87)
      }
    }
    if(mark==='freckles'){
      for(const [x,y] of [[3,23],[6,21],[9,24],[11,22],[14,23],[7,25]])
        pen(x,y+Number(s===side),1,1,line,.79)
    }
    if(mark==='mole'&&s===side)pen(7,22,2,2,0x4d2825,.88)
    if(mark==='scar'&&seed===141&&s===1){
      lineTo(10,1,9,9,0x8e362d,.88)
      lineTo(11,2,10,8,light,.74)
    }else if(mark==='scar'&&seed!==141&&s===side){
      for(let y=1;y<=26;y++){
        const x=13-Math.floor(y*.36)
        pen(x,y,2,1,0x882627,.83);pen(x+2,y,1,1,light,.86)
      }
      pen(8,9,5,1,dark,.9);pen(3,21,5,1,dark,.9)
    }

    const left=3+shift,wide=child||female?13:12
    // Independent stepped brush strokes keep the brow readable edge on.
    const lift=(talk&&mouth===2&&s===side?1:0)+(high?2:0)
    const thick=female&&!senior?2:fierce||senior?4:3
    for(let i=0;i<15;i++){
      const t=i/14
      const a=hard?4:soft?8:outer,b=hard?5:soft?6:peak,c=hard?11:soft?7:inner
      const y=Math.round(t<.32?a+(b-a)*t/.32:b+(c-b)*(t-.32)/.68)-lift
      const h=Math.min(1+i,thick-Number(i===14))
      const x=left-1+i
      pen(x,y+h,1,2,dark,.39)
      pen(x,y,1,h,brow)
      if(senior&&i>3&&i<11)pen(x,y,1,1,beam)
    }
    if(hard)pen(17,10,1,3,dark,.69)
    if(mark==='patch'&&s===side)continue
    const h=blink===1?1:Math.max(2,opening+Number(female)+Number(child)*2-Number(senior)-Number(hard)-Number(smug&&s!==side))
    const k=hard?2:soft?0:slope
    const gaze=wary||smug?(s===side?-1:1):0
    const center=Math.floor((wide-1)/2)+gaze
    const sclera=fierce||senior?0xf6dfba:0xfff4dc
    const generous=child||female||kind
    const width=generous?3:2
    for(let i=0;i<wide;i++){
      const x=left+i,t=i/(wide-1)
      if(closed){
        const y=top+3+Math.round((t-.5)**2*(soft?7:-5))+(hurt?Math.round(t*2)-1:0)
        pen(x,y-1,1,1,dark,.45);pen(x,y,1,2,ink)
        if(hurt && i>3&&i<10)pen(x,y+3,1,1,dark,.72)
        continue
      }
      const rim=(i===0||i===wide-1)?1:0
      const lid=top+Math.round(t*k)+rim+Number(blink===1)
      const floor=top+k+h-rim
      pen(x,lid-2,1,2,dark,.34)
      pen(x,lid,1,Math.max(0,floor-lid)+1,sclera)
      if(Math.abs(i-center)<=width){
        pen(x,lid,1,floor-lid+1,ink)
        if(Math.abs(i-center)<width&&h>1){
          pen(x,floor-(h>=4?1:0),1,h>=4?2:1,eyes)
          pen(x,floor,1,1,mix(eyes,ochreTone,.42))
        }
        if(h>=4&&!fierce&&i===center+(s===1?1:-1))pen(x,lid+1,1,1,0xfff8da)
      }
      pen(x,lid-1,1,female||i<4?2:1,ink)
      if(i>=2&&i<=wide-3)pen(x,floor+1,1,1,line,.54)
    }
    if(!closed){
      pen(left-1,top-1,3,2,ink)
      if(female)pen(left-2,top-2,2,2,ink)
    }
  }
  if(mark==='glasses'){
    for(let side of [10,29])for(let a=0;a<44;a++){
      const t=Math.PI*a/22
      rect(Math.round(side+7*Math.cos(t)),Math.round(16+6*Math.sin(t)),1,1,0x69432d)
    }
    rect(17,15,5,1,0x714a2a);rect(0,14,4,1,0x835631);rect(36,14,4,1,0x835631)
  }
  if(mark==='patch'){
    const patch=(x,y,w,h,c)=>rect(side?40-x-w:x,y,w,h,c)
    for(let i=0;i<40;i++)patch(i,18-Math.floor(i*.406),1,2,ink)
    patch(2,10,14,9,0x271f22);patch(4,19,10,2,0x271f22)
    patch(3,11,11,6,0x443136);patch(4,11,9,1,0x785747)
    patch(4,13,2,2,0xe1ae5e);patch(12,13,2,2,0xd29b4d)
  }

  // Nose has no separate billboard. Its warm underside bridges the planes.
  rect(19,18,1,4,light,.77);rect(20,20,1,3,light,.72)
  rect(18,23,4,1,dark,.85);rect(21,22,1,1,dark,.84)
  if(!female&&!child)rect(18,24,3,1,line,.38)

  if(mark==='moustache'||mark==='beard'){
    for(let s=0;s<2;s++){
      const pen=(x,y,w,h,c)=>rect(s?40-x-w:x,y,w,h,c)
      for(let x=7;x<20;x++){
        const y=25+Math.round((19-x)**2*.029)
        pen(x,y,1,x<12?4:3,beard)
        if(x>10&&x<18)pen(x,y,1,1,beam)
      }
      if(mark==='beard'){
        for(let x=1;x<20;x++){
          const y=Math.min(34,21+Math.round((x-1)*1.17))
          pen(x,y,1,40-y,beard)
          if(x%5===0)pen(x,y+2,1,4,beam)
        }
      }
    }
  }else if(mark==='stubble'){
    for(let i=0;i<36;i++){
      const x=(i*19+seed)%36+2,y=36+((i*13+seed)%4)-Math.round((x-20)**2*.032)
      rect(x,y,1,1+i%2,beard,.57)
    }
  }

  const y=29-Number(child||female)+Number(mark==='moustache'||mark==='beard')
  const width=(female?8:child?8:12)+2*Number(fierce)-2*Number((seed&8)!==0)
  const x=20-width/2,gap=talk?[0,1,4,2][mouth%4]:battle?2:hurt?1:0
  if(gap){
    rect(x,y,width,gap+1,0x511c22)
    if(gap>1)rect(x+1,y+1,width-2,1,0xffedc7)
    if(gap>=3)rect(x+2,y+gap-1,width-4,2,0xd97862)
    if(hard)rect(x-1,y+1,2,2,lip)
  }else{
    const lift=kind?2:smug?1:wary||fierce?-1:0
    lineTo(x,y-lift,x+2,y,lip)
    rect(x+2,y,width-4,1,lip)
    lineTo(x+width-3,y,x+width-1,y-(smug?3:lift),lip)
    if(female||fierce)rect(x+1,y-1,width-2,1,lip,.53)
  }
  rect(18,y+gap+1,4,1,female?0xf38879:light,.79)
  if(mark!=='beard')rect(17,y+gap+3,6,1,dark,.36)
  return {data,width:SIZE,height:SIZE}
}

const ochreTone=0xe49c53
function stickerGeometry(){
  const pos=[],uv=[],ix=[]
  // Match the taper of the cheeks below the jaw hinge. Shared border vertices
  // avoid little gaps on the diagonal facial planes, even at full profile.
  for(const [y,half] of [[125,49],[214,49],[231,38]]){
    for(const x of [-half,-12,12,half]){
      const z=54-Math.max(0,Math.abs(x)-12)*.408
      pos.push(.002*x,.002*(235-y),.002*(z+.47))
      uv.push((x+49)/98,(y-125)/106)
    }
  }
  for(let j=0;j<2;j++)for(let i=0;i<3;i++){
    const a=j*4+i
    ix.push(a,a+4,a+1,a+1,a+4,a+5)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(ix)
  g.computeVertexNormals()
  return g
}

export function attachFace(head,cfg){
  const texture=new T.DataTexture(new Uint8Array(SIZE*SIZE*4),SIZE,SIZE,T.RGBAFormat)
  texture.name='Face_'+(cfg.id||'Actor')
  texture.colorSpace=T.SRGBColorSpace
  texture.magFilter=texture.minFilter=T.NearestFilter
  texture.flipY=false
  texture.generateMipmaps=false
  const mat=new T.MeshBasicMaterial({map:texture,transparent:true,depthWrite:false,alphaTest:.01})
  mat.name='FaceInk'
  const face=new T.Mesh(stickerGeometry(),mat)
  face.name='FaceSticker'
  face.renderOrder=1
  head.add(face)
  const cache=new Map(),offset=((cfg.seed||0)>>>0)%997/997*3.17
  let last=''
  function update(mood='idle',seconds=0){
    const t=Math.max(0,seconds),phase=(t+offset)%3.6
    const blink=(mood==='idle'||mood==='talk')&&phase>=3.44&&phase<3.59
      ?(phase>=3.48&&phase<3.55?2:1):0
    const mouth=mood==='talk'?voice[Math.floor(t*7.5)%voice.length]:0
    const key=mood+'/'+blink+'/'+mouth
    if(key===last)return
    last=key
    if(!cache.has(key))cache.set(key,facePixels(cfg,mood,blink,mouth).data)
    texture.image.data.set(cache.get(key))
    texture.needsUpdate=true
  }
  update()
  return update
}

