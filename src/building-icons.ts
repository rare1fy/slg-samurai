// Original two-tone emblems. The same torii marks both routes into the office.
const marks:Record<string,string>={
 detail:'M5 8H18V20H5ZM24 8H59V20H24ZM5 26H18V38H5ZM24 26H59V38H24ZM5 44H18V56H5ZM24 44H59V56H24Z',
 speed:'M3 15L13 5L37 32L13 59L3 49L18 32ZM29 15L39 5L63 32L39 59L29 49L44 32Z',
 shield:'M32 2L58 13V29Q58 51 32 62Q6 51 6 29V13ZM14 19V29Q14 44 32 53Q50 44 50 29V19L32 11ZM17 29L32 17L47 29H44V42H35V34H29V42H20V29Z',
 paint:'M10 25L33 2L58 27L35 50ZM23 25L35 37L46 26ZM11 24L5 31L12 38L3 49Q-1 57 7 61Q11 63 16 57L26 45L19 38L24 34ZM51 38Q37 56 51 59Q66 58 51 38Z',
 upgrade:'M3 31 32 3 61 31H45V47H19V31ZM19 52H45V61H19Z',
 build:'M17 15 28 4 59 35 48 46ZM4 52 26 30 35 39 13 61ZM12 14 25 1 21 0 8 13ZM47 51 61 37 64 41 51 55Z',
 ronin:'M4 25Q8 19 18 14L28 5H36L46 14Q56 19 60 25Q32 21 4 25ZM14 29Q31 26 50 29L44 39 32 45 20 39ZM18 43 32 52 46 43Q57 46 60 60H4Q7 46 18 43Z',
 clinic:'M3 6Q32 10 61 6L58 16H6ZM13 16H21V23H43V16H51V23H59V30H51L54 59H44L43 30H21L20 59H10L13 30H5V23H13ZM32 33 42 45 38 49 35 46V55H29V46L26 49 22 45Z',
 time:'M29 16H35V31L46 37 43 42 29 35ZM32 3A29 29 0 1 1 31.99 3M32 10A22 22 0 1 0 32.01 10',
 sword:'M6 4 18 8 51 43 57 37 61 42 54 49 61 56 56 61 49 54 42 61 37 57 43 51 8 18ZM57 4 54 18 40 32 33 25 46 9ZM22 34 29 41 20 50 26 56 21 61 14 54 8 61 3 56 10 49 3 42 8 37 14 43Z',
 bag:'M3 22 32 4 61 22 57 27H7ZM9 31H55V58H46V36H18V58H9ZM22 40H42V47H22ZM22 51H42V58H22Z',
 horse:'M7 10H57L54 39Q50 51 32 59 14 51 10 39ZM32 15 15 29 19 35 32 25 45 35 49 29ZM32 31 19 41 23 46 32 40 41 46 45 41Z',
 book:'M3 10Q19 6 30 15V58Q18 50 3 53ZM35 15Q46 6 61 10V53Q46 50 35 58ZM10 22V27L24 29V24ZM10 33V38L24 40V35ZM42 24V29L55 27V22ZM42 35V40L55 38V33Z',
 tavern:'M22 4H42V12H22ZM25 16H39V22Q58 31 51 52L45 60H19L13 52Q6 31 25 22ZM32 27 20 39 32 51 44 39Z',
 radar:'M31 3A29 29 0 1 0 60 33H53A22 22 0 1 1 31 10ZM31 15A17 17 0 1 0 48 33H41A10 10 0 1 1 31 22ZM27 29 58 5 36 36 29 37Z'
}
function symbol(key:string){
 return '<path fill="currentColor" fill-rule="evenodd" d="'+marks[key]+'"/>'
}
export function wheelIcon(key:string){
 return '<svg viewBox="0 0 64 64" aria-hidden="true">'+symbol(key)+'</svg>'
}
export function guideBubble(key:'clinic'|'sword'|'ronin'){
 return '<g pointer-events="none" class="build-harvest" stroke-linejoin="round">'+
  '<path fill="#efd29a" stroke="#40251a" stroke-width="4" d="M-34 26A45 45 0 1 1-8 38L-44 59Z"/>'+
  '<path fill="#ffedc5" d="M-32 23A42 42 0 1 1-9 34L-40 53Z"/>'+
  '<path fill="none" stroke="#fff9dc" stroke-width="4" d="M-38-12Q-31-44 0-44Q22-43 32-28"/>'+
  '<g color="#933919" transform="translate(-30 -36) scale(.94)">'+symbol(key)+'</g></g>'
}
// The steel head rocks around the grip. The pointer and check stay still.
export const hammerBubble=
 '<g class="build-harvest" pointer-events="none" stroke-linejoin="round">'+
 '<path fill="#90a3b9" stroke="#263449" stroke-width="3" d="M-31-49H31Q47-49 47-33V21Q47 39 29 39H12L0 54-12 39H-29Q-47 39-47 21V-33Q-47-49-31-49Z"/>'+
 '<path fill="#d7e3ee" stroke="#f9ffff" stroke-width="4" d="M-29-46H29Q44-46 44-31V18Q44 33 28 33H10L0 46-10 33H-28Q-44 33-44 18V-31Q-44-46-29-46Z"/>'+
 '<path fill="#ffffff68" d="M-42 10V-31Q-42-44-29-44H30Q41-44 42-32Z"/>'+
 '<g class="hammer-swing" stroke-linecap="round">'+
 '<path fill="#c46c26" stroke="#532a14" stroke-width="4" d="M-33 15 3-24 14-13-21 25Q-25 30-33 21Z"/>'+
 '<path stroke="#ffbc53" stroke-width="4" d="M-28 17-3-10"/>'+
 '<path fill="#8899af" stroke="#26394c" stroke-width="4" d="M-21-23Q-5-43 10-33L23-21 26-24 36-14 21 1 11-9 14-12 7-19 2-14Q-4-27-21-23Z"/>'+
 '<path fill="#fafdff" d="M-14-26Q-3-37 8-31L20-20 17-17 5-26Q-3-29-14-26ZM18-10 26-19 32-14 23-5Z"/></g>'+
 '<path stroke="#235523" fill="#6cd434" stroke-width="3" d="M-3 16 4 9 12 16 30-4 38 3 13 30Z"/>'+
 '<path fill="none" stroke="#cbff87" stroke-width="2.4" d="M1 16 4 13 12 20 30 0"/></g>'
