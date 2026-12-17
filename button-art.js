// Project the cardboard, contacts and four constant-length spring panels into SVG.
import { el } from './elements.js';

const paper = '#99e5db', teal = '#097871', cardboard = '#f5c990', foil = '#c9d7ea';
const polygon = (points, fill, stroke = '#644729') =>
  '<polygon stroke-linejoin="round" stroke-width="1.5" stroke="'+stroke+'" fill="'+fill+'" points="'+points.map(p=>p.join(',')).join(' ')+'"/>';
const line = (x,y,a,b,c='#485872') => '<path d="M'+x+' '+y+'L'+a+' '+b+'" stroke="'+c+'" stroke-width="2"/>';
const text = (x,y,label,color='#263855',size=17) =>
  '<text x="'+x+'" y="'+y+'" text-anchor="middle" font-size="'+size+'" font-weight="700" fill="'+color+'">'+label+'</text>';
function drawing(label,height=340) {
  const holder = el('div', {class:'bench-art'});
  holder.innerHTML = '<svg viewBox="0 0 560 '+height+'" role="img" aria-label="'+label+'"></svg>';
  return holder.firstChild;
}
const control = label => el('button', {type:'button',class:'button button-quiet'}, label);

const blue='#194da8', rust='#9d3a12', metal='#536b8c', green='#087456';
const rect=(x,y,w,h,fill,stroke='none',r=1)=>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" stroke="${stroke}" stroke-width="1.5"/>`;

// Longitudinal cut through the middle, with the side springs out of view.
function cutaway(lift,closed,y=224,leads=[true,true]) {
  const z=y-12-lift;
  return rect(94,y,372,22,cardboard,'#926239',3)
    +rect(66,y-12,201,12,foil,metal)+rect(293,y-12,201,12,foil,metal)
    +rect(94,z-36,372,22,cardboard,'#926239',3)
    +rect(201,z-14,158,14,closed?'#87e6b7':foil,closed?green:metal)
    +text(280,z-48,'Lid · foil bridge',closed?green:'#263855')
    +text(280,y+17,'Base','#68441c',15)
    +line(280,y+23,280,y+39)+text(280,y+59,'The two base strips stay apart','#485872',15)
    +(leads[0]?line(76,y-6,17,y-6,blue)+rect(35,y-14,38,16,blue,blue,4):'')
    +(leads[1]?line(484,y-6,543,y-6,rust)+rect(487,y-14,38,16,rust,rust,4):'')
    +text(48,y-27,'SPACE',blue,15)+text(512,y-27,'EARTH',rust,15)
    +(closed?'<path d="M76 '+(y-6)+'h156v-12h96v12h156" stroke="'+green+'" stroke-width="4" fill="none"/>':'');
}

function stack(angle, gap, profile, exploded) {
  const closed=gap<=3.01;
  const state=text(280,29,closed?'CLOSED  ·  SPACE pressed':'OPEN  ·  SPACE released',closed?green:'#274365',19);
  if(profile)return state+cutaway((gap-3)*1.9,closed)+text(280,318,'Center cut · side springs out of view','#485872',16);
  const cos = Math.cos(angle), sin = Math.sin(angle);
  const point = (x,y,z) => [280 + 2.15*(x*cos-y*sin), 223 + (x*sin+y*cos)*.99-z*1.83];
  const face = (points,fill,stroke) => polygon(points.map(p=>point(...p)),fill,stroke);
  const flat = (x,y,w,d,z,fill,stroke) => face([[x,y,z],[x+w,y,z],[x+w,y+d,z],[x,y+d,z]],fill,stroke);
  function board(z) {
    const side=sin>0?60:-60;
    return face([[-60,60,z],[60,60,z],[60,60,z+4],[-60,60,z+4]],'#c28a50')
      +face([[side,-60,z],[side,60,z],[side,60,z+4],[side,-60,z+4]],'#c28a50')
      +flat(-60,-60,120,120,z+4,cardboard);
  }
  function spring(x) {
    const height=Math.min(22,gap), bottom=(gap-height)/2;
    const run=Math.sqrt(20**2-(height/4)**2);
    const x0=x-run/2;
    let svg=flat(x0,-40,20,80,bottom,paper,teal);
    for(let i=0;i<4;i++){
      const a=x0+run*(i%2), b=x0+run*(1-i%2);
      const z=bottom+height*i/4, top=z+height/4;
      svg+=face([[a,-40,z],[a,40,z],[b,40,top],[b,-40,top]],i%2?paper:'#29b4a5',teal);
    }
    return svg+flat(x0,-40,20,80,bottom+height,paper,teal);
  }
  function lead(y,color,label){
    const [x,v]=point(0,y,0);
    const dir=y<0?-1:1;
    const end=280+dir*236;
    const h=v+dir*13;
    return '<path d="M'+x+' '+v+'V'+h+'H'+end+'" stroke="'+color+'" stroke-width="4" fill="none"/>'
      +rect(x-7,v-6,14,12,color,color,3)+text(end,h-10,label,color,15);
  }
  let svg=board(-4)+flat(-20,-82.5,40,80,0,foil,metal)+flat(-20,2.5,40,80,0,foil,metal)
    +lead(-76,blue,'SPACE')+spring(-46)+spring(46);
  // Translucent lid exposes the center patch, which travels with the lid only.
  svg+='<g opacity=".38">'+board(gap)+'</g>'
    +flat(-25,-25,50,50,gap,closed?'#87e6b7':foil,closed?green:metal);
  svg+=lead(76,rust,'EARTH');
  return svg+(exploded?text(280,23,'Lid · bridge underneath')+text(280,332,'Base · two separate strips'):state);
}

export function buttonModel(assembled) {
  const svg=drawing('Two wide side springs lift an unwired lid bridge above two separate foil strips on the base.');
  const press=control('Press button'), explode=control('Separate layers'), side=control('Center cut');
  const rotate=el('input',{type:'range',min:-32,max:32,value:assembled?0:-22,'aria-label':'Turn model'});
  const note=el('p',{class:'model-status',role:'status'});
  let open=!assembled, pressed=false, profile=assembled, gap=open?60:19, frame;
  function draw(){
    rotate.disabled=profile;
    svg.innerHTML=stack(rotate.valueAsNumber*Math.PI/180,gap,profile,open);
  }
  function update(){
    note.textContent=open?'See-through lid · Two wide side springs support the lid.':pressed?'Closed circuit · The bridge touches both strips.':'Open circuit · The bridge is above the gap.';
    press.textContent=pressed?'Release button':'Press button';
    explode.textContent=open?'Put together':'Separate layers';
    side.textContent=profile?'Angled view':'Center cut';
    const end=open?60:pressed?3:19;
    const start=performance.now(), from=gap;
    cancelAnimationFrame(frame);
    function move(now){
      const t=matchMedia('(prefers-reduced-motion: reduce)').matches?1:Math.min(1,Math.max(0,(now-start)/420));
      gap=from+(end-from)*t*t*(3-2*t);
      draw();
      if(t<1) frame=requestAnimationFrame(move);
    }
    move(start);
  }
  press.onclick=()=>{open=false;pressed=!pressed;profile=true;update();};
  explode.onclick=()=>{open=!open;pressed=false;profile=false;update();};
  side.onclick=()=>{profile=!profile;update();};
  rotate.oninput=draw;
  press.className='button button-primary';
  update();
  return el('div',{class:'bench-model'},svg,el('div',{class:'bench-controls'},press,explode,side),
    el('label',{class:'bench-range'},'Turn',rotate),note);
}

export function foilGuide(){
  const svg=drawing('Base viewed from above. Separate foil strips enter from the top and bottom with a 5 mm gap. Wide folded springs fit along the left and right. The lid underside has one centered foil square.',366);
  const tape='#fff0b4';
  const base=rect(31,69,222,222,cardboard,'#926239',4);
  const lid=rect(307,69,222,222,cardboard,'#926239',4);
  const strip=y=>rect(105,y,74,147,foil,metal);
  const springSite=x=>'<g stroke-dasharray="5 4">'+rect(x,106,37,148,paper,teal,3)+'</g>'
    +'<g transform="translate('+(x+24)+' 180) rotate(-90)">'+text(0,0,'Spring',teal,16)+'</g>';
  svg.innerHTML=base+lid+springSite(39)+springSite(208)
    +strip(28)+strip(185)+rect(372,134,92,92,foil,metal)
    +[96,170].map(x=>rect(x,84,18,68,tape,'#bc9252')+rect(x,208,18,68,tape,'#bc9252')).join('')
    +[363,455].map(x=>rect(x,139,18,82,tape,'#bc9252')).join('')
    +text(142,21,'SPACE',blue)+text(142,355,'EARTH',rust)
    +text(418,43,'Lid · underside')+text(418,184,'Bridge','#304667',16)
    +text(418,264,'No wires',teal)
    +text(65,56,'Base')
    +'<path d="M145 180h49v128h79" stroke="#634620" stroke-width="2" fill="none"/>'
    +rect(209,292,89,33,'#fff','#986727',6)+text(254,314,'5 mm gap','#734712',16)
    +rect(312,316,25,16,tape,'#bc9252')+text(414,330,'Masking tape','#674921',16);
  return el('div',{class:'bench-model'},svg,el('p',{class:'model-status'},'Keep bare cardboard between the strips. Tape only the edges of the foil.'));
}

export function foldGuide(){
  const svg=drawing('Six panels fold in alternating directions. The two flat end panels are for tape.',320);
  const slider=el('input',{type:'range',min:0,max:100,value:0,'aria-label':'Fold the strip'});
  const play=control('Watch the fold');
  let frame;
  function draw(){
    const t=slider.valueAsNumber/100, bend=Math.min(1,t*1.3);
    const end=Math.max(0,(t-0.77)/0.23);
    let x=41+149*bend+24*end, y=169+85*Math.sin(Math.PI*bend)+15*bend;
    let art=text(280,28,'One wide strip · six equal panels');
    for(let i=0;i<6;i++){
      // The first and last tabs lie flat. Interior panels reverse at each crease.
      const a=i===0?0:i===5?Math.PI*end:i%2?(Math.PI-0.19)*bend:0.19*bend;
      const dx=70*Math.cos(a), dy=-70*Math.sin(a);
      const panel=(u,v)=>[u+58,v-63+55*bend];
      art+=polygon([[x,y],[x+dx,y+dy],panel(x+dx,y+dy),panel(x,y)],i===0||i===5?'#ffe29c':i%2?paper:'#45bbaa',teal);
      if(t<0.12)art+=text(x+40,y+27,i===0||i===5?'Tab':String(i),teal,15);
      x+=dx;y+=dy;
    }
    svg.innerHTML=art+text(280,298,t<.2?'Fold at all five seams':t<.9?'Back, forward, back, forward':'Gold tabs stay flat for tape');
  }
  slider.oninput=()=>{cancelAnimationFrame(frame);draw();};
  play.onclick=()=>{
    cancelAnimationFrame(frame);
    const start=performance.now();
    function animate(now){
      slider.value=matchMedia('(prefers-reduced-motion: reduce)').matches?100:Math.min(100,(now-start)/35);
      draw();
      if(slider.valueAsNumber<100)frame=requestAnimationFrame(animate);
      else play.textContent='Replay fold';
    }
    frame=requestAnimationFrame(animate);
  };
  draw();
  return el('div',{class:'bench-model'},svg,el('div',{class:'bench-controls'},play),
    el('label',{class:'bench-range'},'Fold',slider),el('p',{class:'model-status'},'Slide slowly to see the zigzag from the side.'));
}

export function wiring(){
  const svg=drawing('Makey Makey circuit',486);
  const space=control('Connect SPACE'), earth=control('Connect EARTH');
  const press=control('Press lid');
  const mode=el('select',{'aria-label':'Circuit activity'},el('option',{},'Conductivity test'),el('option',{},'Button test'));
  const material=el('select',{'aria-label':'Material between clips'},
    ...['Air gap','Foil','Dry cardstock','Jaws touching'].map(label=>el('option',{},label)));
  const sample=el('label',{class:'bench-range'},'Between clips',material);
  const explanation=el('p',{class:'bench-tip'});
  let down=false;
  const status=el('p',{class:'model-status',role:'status'});
  const keys=['SPACE','EARTH'];
  const connected=[false,false];
  // Move either loose clip with a finger, or use the equivalent keyboard buttons.
  const starts=[[503,140],[55,185]];
  const colors=['#1c56bb','#a54512'];
  let drag=null;
  function point(event){
    const p=new DOMPoint(event.clientX,event.clientY).matrixTransform(svg.getScreenCTM().inverse());
    return [p.x,p.y];
  }
  function padAt(x,y){
    if(Math.hypot(x-305,y-101)<45 || (y>135&&y<171&&Math.abs(x-305)<45))return 0;
    if(y>=174&&y<=230&&x>95&&x<464)return 1;
    return -1;
  }
  svg.onpointerdown=event=>{
    if(drag)return;
    const [x,y]=point(event);
    const index=starts.findIndex(([a,b],i)=>!connected[i]&&Math.hypot(x-a,y-b)<40);
    if(index<0)return;
    svg.setPointerCapture(event.pointerId);
    drag={index,x,y,pointer:event.pointerId};
  };
  svg.onpointermove=event=>{
    if(drag?.pointer!==event.pointerId)return;
    [drag.x,drag.y]=point(event);
    render();
  };
  svg.onpointercancel=()=>{drag=null;render();};
  svg.onpointerup=event=>{
    const pad=padAt(...point(event));
    if(drag&&drag.pointer!==event.pointerId)return;
    const missed=drag&&pad!==drag.index;
    if(drag&&!missed)connected[pad]=true;
    if(!drag&&pad>=0)connected[pad]=!connected[pad];
    const reminder=missed?'Try the pad labeled '+keys[drag.index]+'.':'';
    drag=null;
    render();
    if(reminder)status.textContent=reminder;
  };
  function render(){
    const buttonMode=mode.selectedIndex===1;
    svg.setAttribute('aria-label',buttonMode?'The two clips connect to separate base strips. A bridge on the lid spans the gap.':'Two loose metal jaws test a sample between SPACE and EARTH.');
    const tested=material.selectedIndex;
    const closed=connected.every(Boolean)&&(buttonMode?down:tested===1||tested===3);
    sample.hidden=buttonMode;
    press.hidden=!buttonMode;
    explanation.textContent=buttonMode?'Each clip stays on its own base strip. The lid bridges the gap only when pressed.':
      'Material test only · Both jaws on one sheet of foil hold Space down until you lift a jaw. Try dry cardstock next.';
    const sampleView=()=>{
      const jaw=(i,x,dir)=>connected[i]?
        '<g transform="translate('+x+' 350) scale('+dir+' 1)"><path d="M-28 -10L28 -4 28 4-28 10Z" fill="#c7d2e3" stroke="#243b60" stroke-width="2"/>'+rect(-65,-14,54,28,colors[i],colors[i],6)+'</g>':'';
      const offset=tested===3?28:88;
      return text(280,278,'Conductivity test')
        +([1,2].includes(tested)?rect(200,313,160,74,tested===1?foil:paper,metal):'')
        +(connected[0]?line(17,350,280-offset,350,blue):'')
        +(connected[1]?line(543,350,280+offset,350,rust):'')
        +jaw(0,280-offset,1)+jaw(1,280+offset,-1)
        +text(280,425,material.value)+text(280,464,closed?'SPACE down':'SPACE up',closed?green:metal);
    };
    const lead=(i,color,path)=>{
      if(!connected[i]){
        const [a,b]=drag?.index===i?[drag.x,drag.y]:starts[i];
        return '<g style="cursor:grab;touch-action:none" transform="translate('+a+' '+b+')"><rect x="-34" y="-37" width="68" height="77" fill="transparent"/><path d="M-8 -2L0 -29 8 -2Z" fill="#a2b6d2" stroke="#334155" stroke-width="2"/><rect x="-12" y="-7" width="24" height="32" rx="7" fill="'+colors[i]+'"/>'+text(0,45,keys[i],colors[i],14)+'</g>';
      }
      return '<path d="'+path+'" stroke="'+color+'" fill="none" stroke-width="5" stroke-linecap="round"/>';
    };
    svg.innerHTML='<path d="M213 49V0" stroke="#52617a" stroke-width="13"/>'+text(304,23,'USB to computer','#405572',15)
      +'<rect x="89" y="39" width="382" height="191" rx="14" fill="#b52a41"/><rect x="198" y="36" width="30" height="22" rx="3" fill="#abbccf"/>'
      +'<path d="M114 95h36V61h39v34h36v38h-36v33h-39v-33h-36z" fill="#ecf1f7"/>'
      +[[170,79],[170,149],[132,114],[207,114]].map(([x,y])=>'<circle cx="'+x+'" cy="'+y+'" r="8" fill="#36435c"/>').join('')
      +[305,404].map(x=>'<circle cx="'+x+'" cy="101" r="34" fill="#f2f4f8" stroke="#ddb460" stroke-width="4"/><circle cx="'+x+'" cy="101" r="12" fill="#40516c"/>').join('')
      +text(305,162,'SPACE','white',18)+text(407,162,'CLICK','white',17)
      +'<rect x="102" y="181" width="355" height="38" rx="10" fill="#f6d386"/>'
      +[124,163,202,359,398,437].map(x=>'<circle cx="'+x+'" cy="200" r="10" fill="#36435c"/>').join('')
      +text(281,207,'EARTH')+'<circle cx="258" cy="68" r="8" stroke="white" fill="'+(closed?'#42fd77':'#631124')+'"/>'
      +lead(0,blue,'M305 101V60Q305 32 280 32H44Q17 32 17 60V'+(buttonMode?401:350))
      +lead(1,rust,'M437 200H519Q543 200 543 224V'+(buttonMode?401:350))
      +(buttonMode?cutaway(down?0:58,closed,407,connected):sampleView());
    press.textContent=down?'Release lid':'Press lid';
    [space,earth].forEach((button,i)=>{
      button.textContent=(connected[i]?'Unclip ':'Connect ')+keys[i];
      button.setAttribute('aria-pressed',String(connected[i]));
    });
    status.textContent=!connected.every(Boolean)?'Simulation · Drag each clip to its label or use the buttons.':closed?'Closed circuit · Space is down.':'Open circuit · Space is up.';
  }
  [space,earth].forEach((button,i)=>button.onclick=()=>{connected[i]=!connected[i];render();});
  mode.onchange=()=>{down=false;render();};
  material.onchange=render;
  press.onclick=()=>{down=!down;render();};
  render();
  return el('div',{class:'bench-model'},el('label',{class:'bench-range'},'Activity',mode),svg,
    el('div',{class:'bench-controls'},space,earth,press),sample,status,explanation);
}
