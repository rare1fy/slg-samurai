import {fitSpeech} from './speech-fit.ts'
import {trialLines,type TrialLine} from './trial-lines.ts'
import {firstChapterPay,mineVictoryPay,mineCollectPay} from './quest-payout.ts'
import {escapeLine} from './lines.ts'
import {fx} from './foley.ts'
import {spokenLine,stopVoice} from './voice.ts'
import type {State} from './game.ts'
import {pict} from './hud.js'
import {busts,constableBust} from './cast-art.ts'
import './judgment.css'

type Phase='inspect'|'judge'|'pledge'|'scout'|'fight'|'repair'|'recruit'|'assign'|'collect'|'settled'
export type CaseState={
  firstUntil?:number
  phase:Phase, done:boolean, evidence:number, ruling:'escort'|'decoy'|'', lost:boolean, wrong:boolean, page?:number,chapterPaid?:boolean,defenseUntil?:number
  mineStop?:import('./mine-progress').MineStop,mineLine?:number,mineElapsed?:number
}
export function newCase():CaseState{
  return {phase:'inspect',done:false,evidence:0,ruling:'',lost:false,wrong:false}
}
type Player=Pick<State,'campaign'|'stock'|'land'> & {trial:CaseState}
// Restore the permanent mine from the last confirmed action. Settled
// saves already own the site and may have recalled the original worker.
export function syncMineProgress(s:Pick<State,'campaign'|'trial'>):void{
  const t=s.trial,c=s.campaign
  if(!t||t.done||!['recruit','assign','collect'].includes(t.phase))return
  if(!c.fixed.includes(0))c.fixed.push(0)
  c.levels[0]=Math.max(1,c.levels[0]||0)
  if(t.phase==='collect'){
    if(!c.workers.includes(0))c.workers.push(0)
    c.stored[0]??=0
  }
}
// Construction, assignment and the first receipt are separate actions.
export function caseAction(s:Player,act:string):boolean{
  const t=s.trial
  if(t.done)return false
  switch(t.phase){
    case 'inspect':{
      const bit=act==='seal'?1:act==='ledger'?2:0
      if(!bit||(t.evidence&bit))return false
      t.evidence|=bit
      if(t.evidence===3)t.phase='judge'
      break
    }
    case 'judge':
      if(act!=='escort'&&act!=='decoy'&&act!=='convict')return false
      t.ruling=act==='decoy'?'decoy':'escort'
      t.phase=act==='convict'||s.land?.active?'pledge':'scout'
      break
    case 'pledge':
      if(act!=='pledge'&&act!=='patrol')return false
      t.ruling=act==='patrol'?'decoy':'escort'
      if(s.land&&!s.land.members.includes(170))s.land.members.push(170)
      t.phase='scout'
      break
    case 'scout':
      if(act==='chapter'){
        if(t.chapterPaid||t.mineStop!=='tasks'||s.land&&!s.land.members.includes(170))return false
        t.chapterPaid=true
        t.mineStop='gifts'
        for(const [k,v] of Object.entries(firstChapterPay))s.stock[k as keyof typeof firstChapterPay]+=v
        return true
      }
      if(act!=='bridge'&&act!=='tunnel')return false
      t.wrong=act!==(t.ruling==='escort'?'bridge':'tunnel')
      if(!t.wrong){
        t.phase='fight'
        if(t.mineStop==='battle')t.mineStop='formation'
      }
      break
    case 'fight':
      if(act!=='victory'&&act!=='defeat')return false
      t.lost=act==='defeat'
      if(!t.lost){
        t.phase='repair'
        for(const [k,v] of Object.entries(mineVictoryPay))s.stock[k as keyof typeof mineVictoryPay]+=v
      }
      if(t.mineStop==='formation')t.mineStop=t.lost?'battle':'cart'
      break
    case 'repair':
      if(act!=='repair')return false
      if(t.mineStop==='build'){delete t.mineElapsed;t.mineStop='miner'}
      t.phase='recruit';syncMineProgress(s);break
    case 'recruit':
      if(act!=='recruit')return false
      if(t.mineStop==='card')t.mineStop='dispatch'
      t.phase='assign';syncMineProgress(s);break
    case 'assign':
      if(act!=='assign')return false
      if(t.mineStop==='slots')t.mineStop='assigned'
      t.phase='collect';syncMineProgress(s);break
    case 'collect':{
      if(act!=='collect')return false
      syncMineProgress(s)
      for(const [k,v] of Object.entries(mineCollectPay))s.stock[k as keyof typeof mineCollectPay]+=v
      t.phase='settled';t.done=true
      break
    }
    default:return false
  }
  delete t.page
  return true
}
const caseSounds:Partial<Record<string,Parameters<typeof fx>[0]>>={
  escort:'seal',decoy:'seal',pledge:'recruit',patrol:'recruit',
  bridge:'map',tunnel:'map',repair:'buildDone',recruit:'recruit',assign:'cardSet',collect:'collect'
}
const controls=(id:string,icon:string,caption:string,alt=false)=>
  `<button type="button" data-case="${id}" class="${alt?'jc-alt':''}">${pict(icon)}${caption}</button>`
const dialogue=spokenLine('trial')
type Page={line:TrialLine,place:string,beat:string,action?:string}
const parts=(place:string,beat:string,...lines:TrialLine[]):Page[]=>lines.map(line=>({line,place,beat}))
// The last line of each group hands control back to the player.
// Use the existing station and evidence fields so old saves can resume mid-case.
const chapters:Record<Phase,Page[]>={
  inspect:[
    ...parts('奉行所','交接','trial_arrival','trial_scar','trial_court'),
    ...parts('公堂','验明正身','trial_poster')
  ],
  judge:parts('公堂','宣判','trial_verdict'),
  pledge:[
    {place:'奉行所',beat:'结赏',line:'trial_pay',action:'结清赏银'},
    ...parts('奉行所','佐助落网','trial_seven','trial_ronin','trial_bounty'),
    {place:'奉行所',beat:'招贤',line:'trial_notice',action:'张贴招贤榜'},
    ...parts('奉行所','揭榜','trial_aya','trial_challenge','trial_rule'),
    {place:'奉行所',beat:'试艺',line:'trial_range',action:'前往驯马场'},
    ...parts('驯马场','骑射','trial_shots','trial_applause','trial_offer','trial_welcome')
  ],
  scout:[
    ...parts('赤鬼众','密议','trial_meeting','trial_empty','trial_tough','trial_threat'),
    ...parts('奉行所','急报','trial_alarm','trial_depart'),
    ...parts('铁山','追踪','trial_bridge')
  ],
  fight:parts('铁山','迎战','trial_surprise','trial_stand','trial_chief'),
  repair:[
    ...parts('铁山','生擒','trial_caught'),
    {place:'铁山',beat:'生擒',line:'trial_custody',action:'押入重牢'},
    ...parts('奉行所','宣战','trial_reprisal','trial_rebuild')
  ],
  recruit:parts('铁山','招募','trial_miner'),
  assign:parts('铁山','派工','trial_assign'),
  collect:parts('铁山','过秤','trial_weigh'),
  settled:parts('铁山','复工','trial_harvest')
}
function currentPage(t:CaseState){
  const pages=chapters[t.phase]
  // Before page tracking existed, evidence and failed attempts already
  // implied the player had advanced to the interactive end of the chapter.
  const resume=(t.phase==='inspect'&&t.evidence)||(t.phase==='fight'&&t.lost)||(t.phase==='scout'&&t.wrong)
  const i=resume?pages.length-1:Math.min(pages.length-1,Math.max(0,t.page??0))
  const page=pages[i]
  const line=page.line==='trial_poster'&&t.evidence===1?'trial_match':
    page.line==='trial_bridge'?(t.wrong?'trial_retry':t.ruling==='decoy'?'trial_tunnel':page.line):
    page.line==='trial_chief'&&t.lost?'trial_retreat':page.line
  return {...page,line,index:i,next:i<pages.length-1}
}
function choices(t:CaseState,page:ReturnType<typeof currentPage>){
  if(page.next)return ['',controls('next','quest',page.action||'继续')]
  switch(t.phase){
    case 'inspect':return [t.evidence===1?'比对劫案铅弹和佐助火铳的样弹。':'翻开人相书，核对黑田佐助的相貌。','']
    case 'judge':return ['画像、弹痕均吻合。',controls('escort','fan','定罪收押')]
    case 'pledge':return ['任命关口绫为押运头领，选定她的首个差事。',controls('pledge','horse','巡守木桥')+controls('patrol','lantern','巡查山路',true)]
    case 'scout':return [t.ruling==='escort'?'沿桥板上的火药追。':'沿山路追进矿洞。',controls('bridge','wood','封锁木桥')+controls('tunnel','lantern','搜查矿洞',true)]
    case 'fight':return ['阻止赤鬼众炸毁铁山，生擒朝仓义胤。',controls('battle','sword',t.lost?'再打一次':'带队迎战')]
    case 'repair':return ['清理碎石，修复矿道和水轮。',controls('repair','build','修好铁山')]
    case 'recruit':return ['铁山复工还缺一位矿师。',controls('recruit','hero','招募金山井助')]
    case 'assign':return ['派他去铁山，就能持续产出铁砂。',controls('assign','quest','派往铁山')]
    case 'collect':return ['铁砂 +1000',controls('collect','bag','收取首批铁砂')]
    case 'settled':return ['矿师已上工，可以在主城收取铁砂。',controls('exit','city','返回城中')]
  }
}

function stage(t:CaseState,{place,beat,line}:Page,person:number){
  const court=place!=='铁山'&&place!=='驯马场'
  const repaired=['recruit','assign','collect','settled'].includes(t.phase)
  const wheel=`<g fill="none" stroke="#422e24" stroke-width="6" class="jc-wheel">
    <circle cx="98" cy="213" r="46"/><circle cx="98" cy="213" r="40" stroke="#b8925a" stroke-width="4"/>
    ${Array.from({length:8},(_,i)=>`<path transform="rotate(${i*22.5} 98 213)" d="M98 170V256" stroke-width="4"/>`).join('')}
    <circle cx="98" cy="213" r="10" fill="#a57742"/><circle cx="98" cy="213" r="3" stroke="#ead495"/>
  </g>`
  const shoji=`<g>
    <path fill="#e4d5b3" d="M0 0H37V241H0Z"/>
    <path fill="none" stroke="#6b4231" stroke-width="2" d="M10 0V222M22 0V222M32 0V222${Array.from({length:10},(_,i)=>'M0 '+i*22+'H36').join('')}"/>
    <path d="M0 0H10V226H0ZM32 0H50V226H32Z" fill="#462e27"/>
    <path d="M36 3V223M45 3V223" stroke="#9d6042" stroke-width="3"/>
  </g>`
  const panorama=`<svg viewBox="0 0 400 300" aria-hidden="true">
    <defs>
      <linearGradient id="jc-sky" x2="0" y2="1"><stop stop-color="#819c9c"/><stop offset=".54" stop-color="#edd9ac"/><stop offset="1" stop-color="#dec498"/></linearGradient>
      <linearGradient id="jc-shade" x2="0" y2="1"><stop stop-color="#16323a" stop-opacity="0"/><stop offset="1" stop-color="#091a24" stop-opacity=".6"/></linearGradient>
    </defs>
    <path d="M0 0H400V300H0Z" fill="url(#jc-sky)"/>
    <circle cx="${court?206:150}" cy="87" r="36" fill="#fff3c9" opacity=".93"/>
    <path d="M0 120L47 91L68 94L114 67L133 81L146 79L192 119L251 88L275 91L336 49L375 83L400 71V300H0" fill="#728587"/>
    <path d="M0 118L38 99L99 144L142 130L191 154L236 121L272 114L302 100L349 119L400 101V300H0" fill="#49646a"/>
    <path d="M24 87H175L162 91H109L81 94H0ZM114 129H268L236 133H148ZM229 83H400V90H248Z" fill="#eee6c7" opacity=".4"/>
    <path d="M0 108L68 142L83 140L111 150L132 165L212 187L265 161L321 133L400 126V300H0" fill="#324e50"/>
    <g fill="#254043">${Array.from({length:14},(_,i)=>`<path transform="translate(${i*32-12} ${120+41*Math.sin(i*.248)+9*Math.cos(i*6.71)})" d="M0 0L-12 21L-3 18L-19 36L-7 34L-22 47H22L8 31L17 35L4 17L11 19Z"/>`).join('')}</g>
    ${court?`${shoji}<g transform="translate(400 0) scale(-1 1)">${shoji}</g>
      <path d="M0 0H400V30H0Z" fill="#573828"/><path d="M0 23H400" stroke="#b78854" stroke-width="3"/>
      <path d="M49 29H351V48L296 64L204 57V44H196V57L120 64L49 48Z" fill="#1b3141"/>
      <path d="M49 44L120 60L190 54M210 54L296 60L351 44" fill="none" stroke="#c6a478" stroke-width="1.3"/>
      <path d="M0 162H400V174H0ZM0 193H400V209H0Z" fill="#663f2d"/>
      <path d="M0 163H400M0 198H400" stroke="#b67c4b" stroke-width="2"/>`:
      place==='驯马场'?
      `<path d="M0 166H400V300H0Z" fill="#b79558"/>
        <path d="M0 156H400M0 175H400M28 143V192M183 143V192M351 143V192" stroke="#64412f" stroke-width="8"/>
        <path d="M99 147L69 257M99 147L129 257" stroke="#7d472b" stroke-width="11"/>
        <circle cx="99" cy="135" r="56" fill="#f9dfaf" stroke="#733e28" stroke-width="6"/>
        <circle cx="99" cy="135" r="32" fill="none" stroke="#992922" stroke-width="11"/>
        <circle cx="99" cy="135" r="13" fill="#992922"/>
        <path d="M99 135L56 162" stroke="#593722" stroke-width="5"/>`:
      `<path d="M0 137L100 87L151 100L204 80L300 126V300H0Z" fill="#43434a"/>
       <path d="M0 183L65 158L135 175L160 227L0 270Z" fill="#65666a"/>
       <path d="M135 220V119H232V220" fill="#121c26" stroke="#57392b" stroke-width="13"/>
       <path d="M122 109H246M135 148L164 118M232 148L203 118" stroke="#a67545" stroke-width="8"/>
       <path d="M0 205L168 175L205 197L0 258Z" fill="#835c3d" stroke="#3a2c26" stroke-width="4"/>
       <path d="M0 186L179 157M22 183V201M82 172V187M139 164V179" stroke="#c8a26c" stroke-width="4"/>
       <path d="M0 284L192 200L400 182V300H0Z" fill="#a37b4f"/>
       ${repaired?wheel:'<path d="M33 241L84 219M29 224L78 249M85 229L110 219" stroke="#594132" stroke-width="9"/>'}
       <path d="M215 118V134" stroke="#36241e" stroke-width="3"/>
       <g class="jc-lamp"><path d="M206 134H224V158H206Z" fill="#edb157"/><path d="M205 134H225M205 158H225" stroke="#652c24" stroke-width="4"/></g>`}
    <path d="M0 121H400V300H0Z" fill="url(#jc-shade)"/>
  </svg>`
  const bust=(id:number)=>line==='trial_retry'&&id===147?constableBust:busts[id]
  const figure=(id:number,place:string)=>`<div aria-hidden="true" class="jc-figure jc-${place} jc-actor-${id}${person===id?' jc-speaking':''}" style="background-image:url(${bust(id)})"></div>`
  if(!court)return panorama+figure(person,'solo')
  if(place!=='公堂'){
    const [left,right]=place==='赤鬼众'?[person===173?155:person,173]:
      t.phase==='inspect'?[person,171]:
      (beat==='揭榜'||beat==='试艺')?[person===170?141:person,170]:
      [141,person===141?139:person]
    return panorama+figure(left,'left')+figure(right,'right')+'<div class="jc-bench"></div>'
  }
  const shot=`<svg class="pict" viewBox="0 0 100 84" aria-hidden="true">
    <defs><radialGradient id="jc-lead" cx=".34" cy=".22" r=".8"><stop stop-color="#eff5ec"/>
      <stop offset=".34" stop-color="#91a4b0"/><stop offset=".79" stop-color="#465366"/><stop offset="1" stop-color="#263447"/></radialGradient></defs>
    <ellipse cx="53" cy="72" rx="40" ry="8" fill="#66472d55"/>
    <circle cx="50" cy="40" r="36" fill="url(#jc-lead)" stroke="#233544" stroke-width="2"/>
    <path d="M51 7Q38 38 57 73 M58 7Q46 38 64 70 M66 12Q56 36 71 65" fill="none" stroke="#30303e" stroke-width="4"/>
    <path d="M53 7Q40 38 59 73 M60 7Q48 38 66 70 M68 12Q58 36 73 65" fill="none" stroke="#e9c591" stroke-width="1.7"/>
  </svg>`
  const prop=(bit:number,key:string,icon:string,label:string)=>`<button data-case="${key}" class="jc-prop jc-p${bit}" ${t.evidence&bit?'disabled data-verified aria-label="'+label+'，已查验"':bit===2&&!t.evidence?'disabled':''}>${icon}${label}</button>`
  return panorama+figure(141,'left')+figure(171,'right')+'<div class="jc-bench"></div>'+
    prop(1,'seal',pict('quest'),'人相书')+prop(2,'ledger',shot,'铅弹')
}
export function openCase(parent:HTMLElement,s:State,launch:(won:(success:boolean)=>void)=>void,save:()=>void,close:()=>void,
  examine:(kind:'aya'|'marks'|'range'|'writ'|'report'|'cuffs',complete:()=>void)=>void,
  perform?:typeof import('./join-scene').openJoin,
  mine?:(host:HTMLElement,t:CaseState,apply:(key:string)=>void,finish:(battle:boolean)=>void,checkpoint:()=>void)=>void):void{
  const layer=document.createElement('section')
  layer.className='judgment'
  layer.setAttribute('role','dialog')
  const player=s as State & {trial:CaseState}
  const t=player.trial??=newCase()
  let busy=false
  function paint(){
    const page=currentPage(t),{beat,place,line}=page
    // Pages are also the save format of older builds. Use them as chapter
    // markers only. Never replay the page dialogue over the 3D performance.
    if(perform&&(t.phase==='inspect'&&page.index<3||t.phase==='pledge')){
      busy=true;stopVoice('trial');layer.hidden=true
      const start=t.phase==='inspect'?'entry':page.index<5?'pay':page.index<8?'post':page.index===8?'range':'join'
      perform(parent,start,n=>{t.page=n;save()},key=>{
        if(key==='inspect')t.page=3
        else if(!caseAction(player,key))return
        save();busy=false;layer.hidden=false;paint()
      },page.index)
      return
    }
    if(perform&&(t.phase==='inspect'||t.phase==='judge')){
      busy=true;stopVoice('trial');layer.hidden=true
      const action=t.phase==='judge'?'convict':(t.evidence&1)?'ledger':'seal'
      const inspect=()=>examine(action==='seal'?'aya':action==='ledger'?'report':'cuffs',()=>{
        if(!caseAction(player,action))return
        save();busy=false;paint()
      })
      if(action==='seal'&&!t.evidence)examine('writ',inspect)
      else inspect()
      return
    }
    if(mine&&!['inspect','judge','pledge'].includes(t.phase)){
      busy=true;stopVoice('trial');layer.hidden=true
      mine(parent,t,key=>{if(caseAction(player,key))save()},battle=>{
        if(!battle){layer.remove();close();return}
        let returned=false
        launch(success=>{
          if(returned)return
          returned=true
          if(caseAction(player,success?'victory':'defeat'))save()
          busy=false;paint()
        })
      },save)
      return
    }
    const {actor,who,zh}=trialLines[line]
    const body=dialogue(line,zh)
    const [hint,buttons]=choices(t,page)
    const title=t.phase==='inspect'||t.phase==='judge'?'黑田佐助案':t.phase==='pledge'?'招贤榜':
      t.phase==='scout'||t.phase==='fight'?'铁山告急':'重开铁山'
    layer.setAttribute('aria-label',title)
    layer.innerHTML=`<div class="jc-head">${pict(place==='铁山'?'city':'fan')}<div><small>赤松奉行所　第二幕</small><strong>${title}</strong></div><button data-case="exit" aria-label="暂时离开"></button></div>
      <div class="jc-scene">${stage(t,page,actor)}<b>${place} · ${beat}</b></div>
      <div class="jc-page"><div class="jc-line"><i class="jc-actor-${actor}" style="background-image:url(${line==='trial_retry'&&actor===147?constableBust:busts[actor]})" aria-hidden="true"></i><strong>${who}</strong><b>${beat}</b></div>
      <div class="jc-tale" aria-live="polite">${escapeLine(body)}</div>
      <div class="jc-note">${hint}</div>
      <div class="jc-choices">${buttons}</div></div>`
    fitSpeech(layer.querySelector<HTMLElement>('.jc-tale')!,body)
  }
  layer.onclick=event=>{
    event.stopPropagation()
    const key=(event.target as Element).closest<HTMLElement>('[data-case]')?.dataset.case
    if(!key||busy)return
    if(key==='exit'){stopVoice('trial');fx('uiBack');layer.remove();close();return}
    const page=currentPage(t)
    if(page.next){
      if(key!=='next')return
      const advance=()=>{
        t.page=page.index+1;save()
        busy=false;layer.hidden=false;paint()
      }
      if(page.line==='trial_range'){
        stopVoice('trial')
        busy=true;layer.hidden=true
        examine('range',advance)
      }else{
        fx(page.line==='trial_pay'?'coins':page.line==='trial_custody'?'rope':'page')
        advance()
      }
      return
    }
    if(t.phase==='inspect'&&(key==='seal'||key==='ledger')){
      // Keep the original two save bits. Older saves may have examined the ledger first.
      if(key==='seal'?(t.evidence&1):t.evidence!==1)return
      stopVoice('trial')
      busy=true;layer.hidden=true
      examine(key==='seal'?'aya':'marks',()=>{
        if(caseAction(player,key))save()
        busy=false;layer.hidden=false;paint()
      })
      return
    }
    if(key==='battle'&&t.phase==='fight'){
      stopVoice('trial')
      busy=true;layer.hidden=true
      let returned=false
      launch(success=>{
        if(returned)return
        returned=true
        busy=false
        if(caseAction(player,success?'victory':'defeat'))save()
        layer.hidden=false;paint()
      })
    }else if(caseAction(player,key==='escort'?'convict':key)){
      const cue=t.wrong?'uiDeny':caseSounds[key]
      if(cue)fx(cue)
      save();paint()
    }
  }
  parent.appendChild(layer)
  paint()
}
