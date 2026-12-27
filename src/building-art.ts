// Register each embedded bitmap once in #defs. Moving the camera only
// updates short <use> references in the markers layer, never data URLs.
import plate from '../ui/assets/b-mine-marker.webp?inline'
import ready from '../ui/assets/b-estate-collect.webp?inline'
import office from '../ui/assets/b-estate-office.webp?inline'
import edict from '../ui/assets/b-mine-tag.webp?inline'
import clock from '../ui/assets/b-mine-clock.webp?inline'
import food from '../ui/assets/b-icon-food.webp?inline'
import wood from '../ui/assets/b-icon-wood.webp?inline'
import iron from '../ui/assets/b-icon-iron.webp?inline'
import coin from '../ui/assets/coin.webp?inline'
import sword from '../ui/assets/sword.webp?inline'
import build from '../ui/assets/build.webp?inline'
import ronin from '../art/edo-ui/slices/webp/icon-ronin.webp?inline'
import clinic from '../art/edo-ui/slices/webp/icon-clinic.webp?inline'
import book from '../ui/assets/research.webp?inline'
import chest from '../ui/assets/chest.webp?inline'
import star from '../ui/assets/star.webp?inline'
import quest from '../ui/assets/b-icon-quest.webp?inline'
import world from '../ui/assets/b-icon-world.webp?inline'
import ticket from '../ui/assets/hero-slips.webp?inline'
import finish from '../ui/assets/b-icon-build.webp?inline'
import check from '../art/edo-ui/slices/webp/price-check.webp?inline'
import lock from '../ui/assets/hero-lock.webp?inline'
import stamp from '../art/edo-ui/slices/webp/icon-stamp.webp?inline'
import search from '../art/edo-ui/slices/webp/icon-search.webp?inline'
import tools from '../ui/assets/tools.webp?inline'
import ledger from '../ui/assets/daily.webp?inline'
import doctor from '../ui/assets/herb.webp?inline'
import chat from '../ui/assets/chat.webp?inline'
import speech from '../ui/assets/speech.webp?inline'
import seal from '../ui/assets/b-seal.webp?inline'
import next from '../ui/assets/arrow.webp?inline'
import down from '../ui/assets/b-mine-arrow.webp?inline'
import floor from '../art/edo-ui/slices/webp/price-dual.webp?inline'
import door from '../art/edo-ui/slices/webp/level.webp?inline'
import pine from '../ui/assets/b-pine.webp?inline'
import blade from '../ui/assets/hero-blade.webp?inline'

const sprites={plate,ready,edict,clock,food,wood,iron,coin,sword,build,ronin,clinic,book,chest,star,quest,world,office,ticket,finish,check,
 lock,stamp,tools,ledger,doctor,chat,speech,seal,next,down,floor,door,pine,search,blade}
export type CityArt=keyof typeof sprites
export const buildingSymbols=Object.entries(sprites).map(([id,src])=>{
 const fit=['edict','floor','speech','pine'].includes(id)?'none':'xMidYMid meet'
 return '<symbol id="site-img-'+id+'" viewBox="0 0 100 100" preserveAspectRatio="none">'+
  '<image width="100" height="100" preserveAspectRatio="'+fit+'" href="'+src+'"/></symbol>'
}).join('')
