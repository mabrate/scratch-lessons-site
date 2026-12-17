import { el, icon, list } from './elements.js';
import { buttonModel, foilGuide, foldGuide, wiring } from './button-art.js';
import { demoPanel } from './player.js';
import { lessonLink } from './navigation.js';
import { savesProgress } from './progress.js';

function keyTester() {
  let count=0, held=false;
  const output=el('span',{role:'status'});
  const pad=el('button',{type:'button',class:'key-pad'},icon('check'),output);
  const reset=el('button',{type:'button',class:'button button-quiet'},'Reset count');
  function update(){
    pad.dataset.held=String(held);
    output.textContent=(held?'Space down':document.activeElement===pad?'Released':'Select to test')+' · '+count+(count===1?' press':' presses');
  }
  // A USB Makey Makey sends the same events as a keyboard. Count only rising edges.
  pad.onkeydown=event=>{
    if(event.key!==' ')return;
    event.preventDefault();
    event.stopPropagation();
    if(!held&&!event.repeat)count++;
    held=true;
    update();
  };
  pad.onkeyup=event=>{
    if(event.key!==' ')return;
    event.stopPropagation();
    held=false;
    update();
  };
  pad.onfocus=update;
  pad.onblur=()=>{held=false;update();};
  pad.onclick=()=>pad.focus();
  reset.onclick=()=>{count=0;held=false;pad.focus();update();};
  update();
  return el('section',{class:'live-test'},el('h3',{},'Live Space tester'),
    el('p',{},'Select the box, then press your real switch. A keyboard works too.'),
    el('div',{class:'bench-controls'},pad,reset));
}

function trialLog() {
  const result=el('p',{role:'status'});
  const attempts=['First design','After a change'].map(title=>{
    const select=el('select',{'aria-label':title},el('option',{value:''},'Choose'),
      ...[0,1,2,3].map(n=>el('option',{value:String(n)},n+' of 3')));
    select.onchange=()=>{
      const [before,after]=attempts.map(a=>a.select.value);
      if(!before||!after){result.textContent='';return;}
      const change=Number(after)-Number(before);
      result.textContent=change>0?'You gained '+change+(change===1?' reliable press!':' reliable presses!'):
        change<0?'Your first design worked more often. What would you change back?':
        'Same number of good presses. Which version felt easier to use?';
    };
    return {select,node:el('label',{class:'bench-range'},title,select)};
  });
  return el('section',{class:'live-test'},el('h3',{},'Partner test'),
    el('p',{},'Count rounds when the switch worked on the first try and released on its own. This tally clears on reload.'),
    ...attempts.map(a=>a.node),result);
}

function troubleshooting(){
  const tips=[
    ['No press', 'Select the tester again. Try keyboard Space. Then touch the two free metal jaws together. If that works, check that the lid foil reaches both bare strips. If the springs are too thick, try thinner cardstock or build up the foil bridge with a few more folds.'],
    ['Always down', 'Lift the lid. If Space stays down, check for stray foil across the gap or clips touching. If it releases, open the springs a little more.'],
    ['Missed or extra presses', 'Check that the two side springs match. If the gap is too big, flatten the folds a little. Smooth loose foil and give the wires slack.'],
  ];
  return el('details',{class:'bench-help'},el('summary',{},'Button not working?'),
    ...tips.map(([title,body])=>el('p',{},el('strong',{},title+'. '),body)));
}

export function workshop(lesson, progress, next) {
  const steps=lesson.requiredChallenges;
  const demo=demoPanel(lesson);
  const trials=trialLog();
  const model={
    plan:()=>buttonModel(false), wire:wiring, pads:foilGuide, fold:foldGuide,
    build:()=>buttonModel(true), play:()=>demo.panel,
  };
  const heading=el('h2',{tabindex:'-1',id:'workshop-step'});
  const instructions=el('div',{class:'bench-directions'});
  const illustration=el('div',{class:'bench-visual'});
  const check=el('input',{type:'checkbox',class:'check-control'});
  const label=el('span');
  const previous=el('button',{class:'button button-quiet',type:'button'},icon('left'),'Back');
  const forward=el('button',{class:'button button-primary',type:'button'});
  const tabs=steps.map((step,i)=>{
    const tab=el('button',{type:'button'},el('span',{},String(i+1)),step.tab);
    tab.onclick=()=>show(i,true);
    return tab;
  });
  const kit=el('details',{class:'bench-kit'},el('summary',{},'Materials for two students'),list('ul',lesson.materials),
    el('p',{},'These sizes are starting points. Use matching pieces and adjust the folds to fit your cardboard.'));
  const tests=lesson.functionalChecklist.map(item=>{
    const input=el('input',{type:'checkbox',class:'check-control'});
    input.onchange=()=>{progress.setChecked('test',item.id,input.checked);refresh();};
    return {id:item.id,input,node:el('label',{class:'checklist-row'},input,item.label)};
  });
  const finish=el('button',{type:'button',class:'button button-primary'},'Complete Project');
  const message=el('p',{role:'status'});
  const wrap=el('section',{class:'panel bench-finish'},el('h2',{},'Test your button'),
    ...tests.map(t=>t.node),message,el('div',{class:'bench-controls'},finish,
      next&&el('a',{href:lessonLink(next.id)},'Next project'),el('a',{href:'./'},'Return to curriculum')));
  const nav=el('nav',{class:'bench-tabs','aria-label':'Build steps'},...tabs);
  const count=el('span',{class:'bench-count'});
  const panel=el('div',{class:'workshop'},nav,
    el('div',{class:'bench-grid'},illustration,
      el('section',{class:'panel bench-card','aria-labelledby':heading.id},count,heading,instructions,
        el('label',{class:'checklist-row bench-check'},check,label),
        el('div',{class:'bench-controls'},previous,forward))),
    wrap,el('p',{class:'bench-foot'},savesProgress()?'Checkmarks stay in this browser. ':'Checkmarks last for this visit. ',
      el('a',{href:'https://makeymakey.com/blogs/how-to-instructions/lesson-eight-crafting-and-designing-switches',target:'_blank',rel:'noopener'},'Makey Makey switch guide ↗')));
  let index=0,loaded=false;
  function refresh(){
    const done=progress.status()==='complete';
    let total=0;
    steps.forEach((step,i)=>{
      const checked=progress.checked('required',step.id);
      if(checked)total++;
      tabs[i].firstChild.textContent=checked?'✓':String(i+1);
      tabs[i].setAttribute('aria-label',(i+1)+'. '+step.tab+(checked?', complete':''));
      if(i===index) tabs[i].setAttribute('aria-current','step');
      else tabs[i].removeAttribute('aria-current');
    });
    count.textContent='Step '+(index+1)+' of '+steps.length+'  ·  '+total+' checked';
    check.checked=progress.checked('required',steps[index].id);
    tests.forEach(t=>t.input.checked=progress.checked('test',t.id));
    finish.disabled=done;
    message.textContent=done?'Project complete! Keep your button for another game.':'';
  }
  function show(n,moveFocus=false){
    if(steps[index].id==='play')demo.stop();
    index=n;
    const step=steps[n];
    heading.textContent=step.title;
    const live=['wire','build'].includes(step.id);
    const play=step.id==='play';
    kit.open=n===0;
    illustration.replaceChildren(model[step.id]());
    if(live) illustration.append(keyTester());
    if(play) illustration.append(trials);
    instructions.replaceChildren(el('p',{class:'challenge-goal'},step.goal),list('ol',step.steps),
      el('p',{class:'bench-tip'},step.tip),n===0?kit:live?troubleshooting():play?
        el('a',{href:lessonLink('firefly-flash')},'Review Lesson 3 · Firefly Flash'):'');
    label.textContent=step.check;
    previous.disabled=n===0;
    forward.replaceChildren(play?'Test checklist':'Next · '+steps[n+1].tab,icon('right'));
    wrap.hidden=!play;
    refresh();
    if(play&&!loaded){loaded=true;demo.load();}
    if(moveFocus){
      tabs[n].focus({preventScroll:true});
      nav.scrollIntoView({block:'start'});
    }
  }
  check.onchange=()=>{progress.setChecked('required',steps[index].id,check.checked);refresh();};
  previous.onclick=()=>show(index-1,true);
  forward.onclick=()=>{
    if(index<steps.length-1)show(index+1,true);
    else tests[0].input.focus();
  };
  finish.onclick=()=>{
    const missing=steps.findIndex(s=>!progress.checked('required',s.id));
    if(missing!==-1){show(missing);check.focus();return;}
    const pending=tests.find(t=>!t.input.checked);
    if(pending){message.textContent='Test each item before completing the project.';pending.input.focus();return;}
    progress.finish();
    refresh();
  };
  return { panel, refresh, stop:demo.stop, start(){
    const first=steps.findIndex(s=>!progress.checked('required',s.id));
    show(first<0?steps.length-1:first);
  }};
}
