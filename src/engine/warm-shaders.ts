const lightUniforms=/* glsl */ `
struct SceneLight {
 vec3 sun,sky,bounce,air;
 float haze,road,bloom,gloss,grade;
 bool interior,station;
};
uniform SceneLight look;
`

// Opaque surfaces write a coverage tag into the offscreen alpha channel.
// Characters stay sharp, foliage skips the architectural ink pass.
export const warmSurface=/* glsl */ `
${lightUniforms}
uniform vec3 keyDir;
uniform float coverageTag;
uniform vec3 lanterns[LAMP_COUNT];
uniform int litCount;
vec3 lacquer(vec3 albedo,vec3 base,vec3 direct,vec3 normal,vec3 viewPos){
 vec3 al=sRGBTransferOETF(vec4(max(albedo,vec3(0.)),1.)).rgb;
 vec3 wn=normalize(normal*mat3(viewMatrix));
 vec3 eye=normalize(viewPos*mat3(viewMatrix));
 float ndl=dot(wn,keyDir);
 // Retain visibility from the game's existing shadow map and direct light.
 vec3 power=vec3(.44,.43,.13);
 float flux=dot(direct,power)/max(.0006,dot(albedo,power));
 float edge=1.-abs(dot(wn,eye));
 float L=dot(al,vec3(.262,.655,.083));
 float blue=smoothstep(.004,.105,al.b-al.r);
 float red=smoothstep(.115,.3,al.r-al.g)*smoothstep(.12,.28,al.r-al.b);
 float green=smoothstep(.0,.062,al.g-al.r);
 float road=step(.1,coverageTag)*smoothstep(.35,.91,wn.y)*smoothstep(.34,.512,L)*(1.-smoothstep(.79,.9,L))*(1.-blue)*(1.-red);
 vec3 c=pow(max(albedo,vec3(.0001)),vec3(.886));
 c=mix(c,vec3(.582,.441,.277)*(.36+L),road*look.road);
 c*=mix(vec3(1.),vec3(.82,1.15,1.23),green);
 vec3 sky=mix(look.bounce,look.sky,wn.y*.5+.5);
 vec3 lighting=sky+look.sun*min(1.,flux*1.67);
 vec3 pool=vec3(0.);
 if(look.interior){
  vec3 p=cameraPosition-viewPos*mat3(viewMatrix);
  if(look.station){
   // The front hall opens onto the south gate. Daylight falls off inside
   // the six cells either side of the central passage, without a camera cut.
   vec2 gate=(p.xz-vec2(0.,24.18))*vec2(.27,.17);
   float cells=(1.-smoothstep(6.8,9.,abs(p.z)))*(.38+.62*smoothstep(1.2,3.9,abs(p.x)));
   float hall=smoothstep(6.8,9.,p.z)*(1.-smoothstep(23.7,25.,p.z));
   float side=smoothstep(1.3,8.,abs(p.x))*(1.-smoothstep(9.,13.,abs(p.x)));
   lighting*=1.-hall*(.07+.21*side);
   lighting*=mix(vec3(1.),vec3(.55,.63,.72),cells);
   lighting+=vec3(.33,.44,.55)*exp(-dot(gate,gate));
  }
  for(int i=0;i<LAMP_COUNT;i++){
   if(i>=litCount)break;
   vec3 toLamp=lanterns[i]-p;
   float d2=max(.01,dot(toLamp,toLamp));
   float falloff=1.-smoothstep(.02,12.,d2);
   float diffuse=.35+.65*max(0.,dot(wn,toLamp)*inversesqrt(d2));
   pool+=vec3(1.,.48,.17)*falloff*(diffuse*1.68*(c+.025)/(.88+d2)+.39*exp(-d2*7.));
  }
 }
 float spec=pow(max(0.,dot(wn,normalize(keyDir+eye))),23.);
 float rim=pow(max(.0,edge),3.3)*smoothstep(-.34,.68,ndl);
 vec3 result=c*lighting+pool+look.sun*look.gloss*(.15*rim+.128*spec*smoothstep(.01,.24,flux));
 return mix(base,result,look.grade);
}
`

// Depth and ink radii are measured in units of a 1080-wide portrait frame.
// Mip levels cover the bokeh disc and broad glow without extra render passes.
export const warmFinish=/* glsl */ `
${lightUniforms}
varying vec2 uv0;
uniform sampler2D frame;
uniform sampler2D depthTex;
uniform vec2 dims;
uniform float n,f,ortho,focusZ,span,aperture,sharp,radius;
float zAt(vec2 q){
 float d=texture2D(depthTex,q).r;
 return mix(n*f/((n-f)*d+f),mix(n,f,d),ortho);
}
float luma(vec3 c){return dot(c,vec3(.223,.695,.082));}
vec3 gammaRGB(vec3 c){return sRGBTransferOETF(vec4(max(c,vec3(.0)),1.)).rgb;}
float actorAt(float tag){return 1.-smoothstep(.19,.465,tag);}
float leafAt(float tag){return 1.-smoothstep(.07,.205,abs(.54-tag));}
float blurAt(float z){return smoothstep(sharp*.64,sharp*1.99,abs((z-focusZ)/span));}
float hash(vec2 p){
 vec3 h=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
 h+=dot(h,h.yzx+33.33);
 return fract((h.x+h.y)*h.z);
}
void main(){
 vec2 pos=uv0;
 float scale=dims.x/1080.;
 vec2 step1=scale/dims;
 vec4 orig=textureLod(frame,pos,0.);
 float actor=actorAt(orig.a),leaf=leafAt(orig.a);
 float z=zAt(pos);
 float localSpan=max(.001,span*mix(z/focusZ,1.,ortho));
 float aerial=smoothstep(.08,1.32,(z-focusZ)/span)*(1.-actor*.71);
 float edgeBlur=smoothstep(mix(.262,.325,ortho),.51,abs(pos.y-.52));
 float cir=aperture>0.?max(blurAt(z),edgeBlur*.94)*(1.-actor*.97):0.;
 vec3 c=orig.rgb;
 float ao=0.;
 for(int j=0;j<TAPS;j++){
  float t=float(j)+.5;
  vec2 dir=vec2(cos(2.39996*t),sin(2.39996*t));
  float r=t/float(TAPS);
  vec2 q=pos+dir*step1*(1.36+21.*r);
  float dz=(z-zAt(q))/localSpan;
  float occ=smoothstep(.003+.025*r,.014+.037*r,dz)*(1.-smoothstep(.044,.127,dz));
  // Sparse depth taps otherwise stamp copies of a moving character onto
  // the background. Keep the shadow map and the actual foot contact shadow.
  if(occ>0.&&actor<.5){
   // Depth is nearest-filtered. Read the tag of that exact texel so a
   // bilinear blend with the floor cannot leave dots along the silhouette.
   ivec2 pixel=ivec2(clamp(q*dims,vec2(0.),dims-1.));
   float tag=texelFetch(frame,pixel,0).a;
   occ*=smoothstep(.46,.92,tag);
  }
  ao+=occ;
 }
 ao=min(ao/float(TAPS),.65);
 if(cir>.035){
  vec3 sum=c;
  float total=1.;
  float lod=clamp(log2(scale*aperture*.36*cir),.0,3.6);
  for(int j=0;j<TAPS;j++){
   float t=float(j)+.5;
   vec2 dir=vec2(cos(2.39996*t),sin(2.39996*t));
   vec2 p=pos+dir*step1*cir*aperture*sqrt(t/float(TAPS));
   vec4 glimpse=textureLod(frame,p,lod);
   float w=1.-.95*actorAt(glimpse.a);
   sum+=glimpse.rgb*w;total+=w;
  }
  c=mix(c,sum/total,smoothstep(.015,.235,cir));
 }
 #if COMPACT
  vec3 edgeColour=vec3(0.);
 #endif
 // Draw most of the stroke outside the actor to preserve bright rims.
 float silhouette=0.,bodyLine=0.,corner=0.,crease=0.;
 float inFocus=1.-smoothstep(.035,.41,cir);
 float y0=luma(gammaRGB(orig.rgb));
 for(int j=0;j<EDGES;j++){
  float angle=float(j)*6.2831853/float(EDGES);
  vec2 dir=vec2(cos(angle),sin(angle))/dims;
  // At phone resolution the two rings cover almost the same texel.
  // Reuse the depth and colour of one neighbour for both strokes.
  #if COMPACT
   vec2 pt=pos+dir*max(.82,radius*scale*.82);
  #else
   vec2 pt=pos+dir*max(.86,radius*scale);
  #endif
  vec4 neighbour=textureLod(frame,pt,0.);
  float neighbourZ=zAt(pt);
  float subject=actorAt(neighbour.a);
  float d=(neighbourZ-z)/localSpan;
  float stroke=abs(subject-actor)*(1.-.70*actor)*smoothstep(.001,.014,abs(d));
  silhouette=max(silhouette,stroke);
  if(inFocus>0.){
   #if COMPACT
    vec4 a=neighbour;
    float otherZ=neighbourZ;
    float onSubject=subject;
   #else
    vec2 qt=pos+dir*max(.54,radius*scale*.56);
    vec4 a=textureLod(frame,qt,0.);
    float onSubject=actorAt(a.a);
    float otherZ=zAt(qt);
   #endif
   float dz=(otherZ-z)/localSpan;
   float farFocus=aperture>0.?1.-smoothstep(.034,.38,blurAt(otherZ)):1.;
   float edgeFocus=mix(farFocus,1.,smoothstep(-.015,.003,dz));
   float inkSide=1.-.55*smoothstep(.0,.006,dz);
   float adj=actor*onSubject;
   bodyLine=max(bodyLine,adj*smoothstep(.005,.026,abs(dz))*inkSide);
   if(adj>0.)crease=max(crease,adj*smoothstep(.11,.4,luma(gammaRGB(a.rgb))-y0));
   float wall=(1.-max(leafAt(a.a),leaf))*(1.-max(actor,onSubject));
   #if COMPACT
    // For thin rails on single-sampled phones, reuse only adjacent scenery.
    // Keep actors, smooth highlights and the floor texture out of the filter.
    if(look.station){
     vec3 delta=a.rgb-c;
     float contrast=smoothstep(.015,.085,abs(luma(delta)));
     edgeColour+=delta*wall*contrast;
    }
   #endif
   corner=max(corner,inkSide*edgeFocus*smoothstep(.011,.053,abs(dz))*wall);
  }
 }
 #if COMPACT
  c+=edgeColour*(.14*inFocus);
 #endif
 float level=log2(scale);
 vec3 soft=textureLod(frame,pos,4.35+level).rgb;
 vec3 halo=textureLod(frame,pos,6.12+level).rgb;
 c*=exp(-ao*2.97*(1.-cir*.63));
 c+=look.bloom*(max(vec3(.0),soft-.34)*.21+max(vec3(.0),halo-.3)*.125);
 c=mix(c,look.air,look.haze*aerial);
 vec3 rgb=gammaRGB(1.21*c/(1.+.38*c));
 rgb=mix(vec3(luma(rgb)),rgb,1.17);
 rgb=(rgb-.42)*1.092+.42;
 rgb*=1.-.215*dot(pos-.5,pos-.5);

 float inner=max(bodyLine*.42,crease*.14);
 float scenery=corner*.52*inFocus*(1.-.56*aerial);
 float strength=max(silhouette*.68,max(inner,scenery));
 vec3 pigment=vec3(.106,.052,.077)+min(rgb,vec3(.74))*vec3(.107,.071,.072);
 rgb=mix(rgb,min(rgb,pigment),strength);
 rgb+=(hash(floor(pos*dims))-.5)*.015;
 gl_FragColor=vec4(clamp(rgb,.0,1.),1.);
}
`
