// The award is an overlay on the town or paused battlefield.
const ink = '#173048', cream = '#fff5dd', gold = '#ffde94', pale = '#cfe5fa'
const bottom = { ay: 'bottom' }
const many = (n, fn) => Array.from({length:n}, (_, i) => fn(i))

function create(area) {
  const id = 'ceremony_' + area + '_'
  const box = (key, type, x, y, w, h, props) => ({ id: id + key, type, x, y, w, h, ...props })
  const group = (k,x,y,w,h,children,props) => box(k,'group',x,y,w,h,{children,...props})
  const block = (k,x,y,w,h,fill,props) => box(k,'group',x,y,w,h,{fill,...props})
  const art = (k,x,y,w,h,key,props) => box(k,'image',x,y,w,h,{src:'assets/'+key+'.webp',fit:'contain',...props})
  const tint = (k,x,y,w,h,key,tint,props) => box(k,'image',x,y,w,h,{src:'assets/'+key+'.png',tint,...props})
  const text = (k,x,y,w,h,text,fontSize=12,color=cream,props) => box(k,'text',x,y,w,h,{
    text,fontSize,color,align:'center',valign:'center',outline:'#14192d',...props,
  })
  const value = (k,x,y,w,h,value,fontSize=12,color=cream,props) =>
    text(k,x,y,w,h,'{value}',fontSize,color,{mock:{value},...props})
  const btn = (k,x,y,w,h,value,frame='gold',props) => box(k,'button',x,y,w,h,{
    label:'{value}',mock:{value},fontSize:24,frame,color:cream,outline:'#251c2a',...props,
  })
  const screen = children => ({visible:false,z:70,attach:'column',children})
  const shade = [
    block('backdrop',0,0,'fill','fill','#0d1c31ae',{pe:true}),
    tint('shadow',0,0,'fill','fill','hero-fade','#0c1d33b7'),
  ]
  function crest(y, key, label) {
    const blue = key === 'loss'
    return group('crest',0,y,412,206,[
      tint('glow',0,-90,412,398,'hero-glow',blue?'#a6d5ff7e':'#ffb54878'),
      tint('rays',-100,-200,612,612,'ceremony-rays',blue?'#d0eeff66':'#ffdd807b'),
      art('emblem',87,0,238,158,'ceremony-'+key),
      tint('ribbon',8,146,396,51,'hero-band',blue?'#254263':key==='built'?'#145144':'#8a241a'),
      tint('rim_top',10,146,392,1,'hero-band',blue?pale:gold),
      tint('rim_bottom',10,196,392,1,'hero-band',blue?pale:gold),
      value('title',28,149,356,45,label,36,blue?'#dff3ff':'#ffe6a6',{outline:blue?'#15263f':'#5b1e0b'}),
      text('mark_left',31,147,26,49,'◆',12,blue?pale:gold),
      text('mark_right',355,147,26,49,'◆',12,blue?pale:gold),
    ])
  }
  function grid(y, battle=false) {
    const icons = battle ? ['star','hero-face-0','wild','book','hero-face-0','mono-hammer','hero-face-5','wild','book','hero-face-4'] : ['coin','gem','food','iron','herb','wood']
    const labels = battle ? ['修行经验','景久专属碎片','通用碎片','技能书','景久觉醒碎片','工匠','弥七专属碎片','通用碎片','技能书','玄次碎片'] : ['铜钱','勾玉','稻米','铁砂','药草','木材']
    const tones = battle ? ['green','gold','gold','green','gold','blue','blue','blue','green','gold'] : ['silver','purple','silver','green','silver','silver']
    const size = battle ? 67 : 83, width = size + 7
    return group('prizes_grid',10,y,392,225,many(icons.length, i => {
      const k = 'prize_'+i
      return group(k,0,0,width,size+33,[
        group(k+'_frame',3,0,size,size,[
          art(k+'_icon',4,4,size-8,size-8,icons[i]),
          value(k+'_rank',4,0,size-8,16,battle&&(i===1||i===2)?'UR':'',12,cream,{align:'left'}),
          value(k+'_mark',4,size-19,28,16,battle&&i===1?'专属':''),
          value(k+'_qty',4,size-19,size-9,16,battle?[151,6,6,300,10,3,6,6,300,12][i]:[300,10,120,300,10,500][i],12,cream,{align:'right'}),
        ],{frame:'item_'+tones[i]}),
        value(k+'_label',0,size+5,width,26,labels[i],12,cream,{wrap:true,valign:'top'}),
      ],{pe:true,visible:i<(battle?4:2)})
    }), {layout:{dir:'row',wrap:true,gap:5,justify:'center'}})
  }
  const next = (label,visible=true) => btn('next',40,26,332,50,label,'',{...bottom,visible,color:pale})
  const actions = (visible=false) => group('actions',10,22,392,115,many(4,i=>
    btn('go_'+i,0,0,187,50,i?'返回':'领取',i?'blue':'gold',{visible:i<2})),
  {...bottom,visible,layout:{dir:'row',wrap:true,gap:8,justify:'center'}})
  if(area==='reward')return screen([
    ...shade, crest(24,'chest','恭喜获得'),
    ...[49,104,177,325,358].map((x,i)=>text('spark_'+i,x,203+i%3*40,16,18,'◆',12,gold,{anim:i%2?'pulse':'bob'})),
    grid(253), value('note',26,478,360,44,'消耗稻米 20',12,gold,{wrap:true,visible:false}),
    actions(), next('点击屏幕继续'),
  ])
  if(area==='built')return screen([
    ...shade, crest(104,'built','升级成功'),
    value('subtitle',20,326,372,46,'天守阁',24,gold),
    text('peace',28,326,356,46,'宗兵卫落网，银川通水。赤松和银川的乡亲从此守望相助。',12,gold,{wrap:true,visible:false}),
    group('rows',28,389,356,144,many(4,i=>group('row_'+i,0,0,356,35,[
      value('label_'+i,14,1,141,33,['建筑等级','战力','街区建筑等级上限','暂存上限'][i],12,ink,{align:'left',outline:null}),
      value('old_'+i,148,1,77,33,[4,191,4,100][i],12,ink,{outline:null}),
      text('arrow_'+i,227,0,28,34,'→',24,'#cd7920',{outline:null}),
      value('new_'+i,258,1,89,33,[5,216,5,130][i],12,'#145632',{outline:null}),
    ],{fill:i%2?'#d6e1ec':'#c3d2e0',visible:i<3})),{layout:{dir:'column'}}),
    next('点击空白处继续'), actions(),
  ])
  if(area==='hire')return screen([
    ...shade,crest(55,'chest','恭喜获得'),
    group('staff',9,302,394,210,many(4,i=>group('worker_'+i,0,0,122,190,[
      art('portrait_'+i,3,6,116,120,'ceremony-'+[122,124,125,123][i]),
      value('worker_name_'+i,4,128,114,52,['仓田宗安','仓桥新八','米山吉乃','益田萩'][i],12,cream,{wrap:true}),
    ],{frame:'nav',...i===3?{visible:false}:{}})),{layout:{dir:'row',gap:6,justify:'center'}}),
    value('contract_title',30,-222,352,48,'新职人',36,gold,{ay:'center',visible:false}),
    group('contract',84,2,244,318,[
      art('contract_portrait',10,6,224,213,'ceremony-104'),
      block('contract_paper',6,217,232,94,'#f4e4bf'),
      value('contract_name',6,219,232,36,'桧山幸',24,ink,{outline:null}),
      value('contract_job',6,255,232,24,'制材所 · 锯匠',12,ink,{outline:null}),
      value('contract_bonus',6,279,232,25,'木材基础产量翻倍',12,'#146342',{outline:null}),
    ],{frame:'nav',ay:'center',visible:false}),
    btn('claim',105,58,202,54,'领取','gold',bottom),
  ])
  const win = area==='win'
  return screen([
    ...shade, crest(43,area,win?'战斗胜利':'战斗失败'),
    value('mission',20,245,372,43,'宿场街 · 1-4　7.6 秒',12,cream,{wrap:true}),
    ...['prizes','stats','taken'].map((name,i)=>btn(name,20+i*124,296,123,47,[win?'奖励':'变强','输出','承伤'][i],i?'nav':win?'red':'blue')),
    block('tabs_edge',20,341,371,1,'#dfbd7f'),
    ...(win?[
      grid(378,true),
      // A noninteractive row requests the reward textures while the opening
      // report shows the rider's damage. Hidden again on the first tab press.
      value('prizes_preload',0,0,120,12,'',12,cream,{opacity:0,visible:false,outline:null}),
    ]:[
      group('options',22,368,368,188,[
        group('tavern',0,0,368,86,[
          tint('tavern_band',1,2,366,82,'hero-band','#b4701a'),
          art('host',1,-9,85,94,'ceremony-aya'),
          text('recruit_title',88,12,164,62,'酒屋招募',24,cream,{align:'left'}),
          btn('recruit',259,19,98,47,'前往','gold',{visible:true}),
        ],{frame:'nav'}),
        group('improve',0,0,368,86,[
          art('teacher',12,9,66,66,'star'),
          text('train_title',88,11,160,31,'家臣修行',24,gold,{align:'left'}),
          value('prompt',88,44,162,34,'提升家臣等级和技能',12,pale,{wrap:true,align:'left'}),
          btn('train',259,19,98,47,'前往','blue'),
        ],{frame:'nav'}),
      ],{layout:{dir:'column',gap:8}}),
      value('xp',24,477,364,36,'修行经验 +24',12,cream,{visible:false}),
      value('story',32,376,348,116,'伏兵截断去路，先退回城内。',24,pale,{wrap:true,visible:false}),
    ]),
    group('scores',30,351,352,284,many(6,i=>group('score_'+i,0,i*46,352,45,[
      block('grade_'+i,0,1,43,43,'',{frame:'item_'+['gold','purple','purple','blue','gold','blue'][i]}),
      art('face_'+i,2,3,39,39,'hero-face-'+i,{fill:'#00000000'}),
      value('level_'+i,0,27,43,16,'Lv.1',12,cream),
      value('name_'+i,51,0,172,24,'景久',12,cream,{align:'left'}),
      value('points_'+i,231,0,120,24,1535,12,gold,{align:'right'}),
      box('bar_'+i,'bar',51,26,300,12,{max:1535,value:1535-i*200,showValue:false,bg:'#08141f',fill:'#eda12f',fillLo:'#bd7622',fillHi:'#ffdc79'}),
      box('taken_bar_'+i,'bar',51,26,300,12,{max:1535,value:1535-i*200,showValue:false,bg:'#08141f',fill:'#3892e9',fillLo:'#216bb2',fillHi:'#80c8ff',visible:false}),
    ],{pe:true})),{visible:false}),
    ...(win?[next('点击空白处继续')]:[
      group('footer',20,25,372,57,[
        btn('confirm',0,0,175,53,'返回','blue'),
        btn('retry',0,0,175,53,'再战'),
      ],{...bottom,layout:{dir:'row',gap:12,justify:'center'}}),
    ]),
  ])
}
export const screens = Object.fromEntries(['reward','built','hire','win','loss'].map(k=>['ceremony_'+k,create(k)]))
