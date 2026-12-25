// Ground anchors in metres. Reflect Unity Z once, then fit the south road to
// the existing campaign crossing. Authored façades look down local +Z.
export const axis=-4.04,gateZ=10.65,bridgeZ=42.42,cityUnit=.32
export const originX=-4.9-axis*cityUnit,scale=45/114.17237
export const cityWidth=100*scale*cityUnit
export function cityAt(x:number,z:number):[number,number]{return [originX+cityUnit*x,cityUnit*z]}
export const landmarks:Record<number,[number,number]>={
 100:[axis,-7.82],200:[-40.223,-31.63],300:[42.44,-32.39],400:[16,18.7],500:[-25.4,21.49],
 600:[-74.09,6.62],700:[-52.4,22.22],800:[11.3,50.92],900:[30.55,.4],
 1200:[-27.121,44.9],1700:[-46.11,-8.3],1800:[-.23,-47.04],2200:[11.3,62.49]
}
const anchors:Record<number,[number,number]>={
 ...landmarks,201:[-56.52,-31.63],202:[-56.52,-48.33],203:[-40.22,-48.33],
 301:[30.5,-32.51],302:[17.41,-42],401:[33.8,18.7],402:[33.8,34.08],403:[16.1,34.08],
 1900:[28.47,50.83],1904:[28.47,62.77],2003:[-46.24,49.97],2101:[-44.8,62.4],2102:[-32.5,62.4],
 // The archive sits on the south quay of our river, clear of the water.
 1200:[-27.121,50.83]
}
export function siteAt(id:number){return cityAt(...anchors[id])}
export const lotYaw={castle:0,farm:0,house:-Math.PI/2,prison:0,mill:-Math.PI/2}
export function siteYaw(id:number){
 if(id===300||id===301)return Math.PI
 if(id===302||id===500)return Math.PI/2
 return [401,402,403,600,1900,1904,2003,2101,2102,2200].includes(id)?-Math.PI/2:0
}
