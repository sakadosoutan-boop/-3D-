/* River gate teaching demo. Letters below are newly written teaching fiction, not quotations. */
var RG_DEFENSE=(()=>{
  'use strict';
  const TOTAL=6,DURATION=7.5;
  const ROUNDS=[
    {title:'一巡目 — 帰る使者を迎える',target:2,
      lead:'門の内に里人が集まり始めた。使者は橋の向こうで、まだ戻らぬ者を探している。まず使者の帰る道と、庭から退く道を作ろう。',
      letter:'門守よ、使ひ帰らば、門を開けよ。橋に二人を置きて、道を守れ。',
      clauses:['門守よ','使ひ帰らば','門を開けよ','橋に二人を置きて、道を守れ'],evidence:1,
      notes:'使ひ＝使者。帰らば＝帰ったならば。門守＝門を守る者。',
      hint:'「帰る」のは誰か。「ば」の前の出来事が起きるまで、門はどうしておくか。',
      translation:'門番よ、使者が帰ってきたなら門を開けよ。橋に二人を配置して、道を守れ。',
      basis:'「使ひ帰らば」が開門の条件。「門守よ」が命令を受ける相手で、帰る使者が門を動かすわけではない。',
      success:'使者の伊都は門をくぐり、庭の二人が橋向こうへ退いた。伊都は「残る者の事情を確かめる」と、もう一度橋へ向かった。'},
    {title:'二巡目 — 敵影だけで命令を変えない',target:4,
      lead:'遠くの敵影が近づく。使者は再び門の外にいる。焦って開け続けると、庭から橋へ向かう列が乱れる。帰還まで門を支え、庭の人を誘導しよう。',
      letter:'門守よ、敵近づくとも、使ひ帰るまでは門を開くな。里人を庭に集めよ。',
      clauses:['門守よ','敵近づくとも','使ひ帰るまでは門を開くな','里人を庭に集めよ'],evidence:2,
      notes:'とも＝たとえ〜ても。までは＝その時に至るまで。開くな＝開けるなという禁止。',
      hint:'「敵近づく」は開門の合図だろうか。「とも」と「までは…な」をつなげて読む。',
      translation:'門番よ、たとえ敵が近づいても、使者が帰るまでは門を開けるな。里人を庭に集めよ。',
      basis:'「敵近づくとも」は敵の接近で条件を変えないという譲歩。「帰るまでは…開くな」は帰還までの禁止で、永遠の閉門ではない。',
      success:'門は帰還まで持ちこたえ、合わせて四人が退いた。伊都が戻り、庭の最後の二人について報せた。「館主は、家族が命令に背かぬ担保に、この二人を留めていた」。守っていた門は、二人を閉じ込めてもいた。'},
    {title:'三巡目 — 守った門を、開く',target:6,
      lead:'四人はすでに橋向こうへ退いた。庭の最後の二人は、家族の忠誠の担保として館主に引き留められていた里人だった。旧い命令が何を守り、誰を閉じ込めていたかを問い直す。二人の支度を整え、門を開いて外へ出し、六人の退路を護ろう。',
      letter:'門守よ、内なる里人の支度ととのはば、門を開きて出だせ。主のためとて、な留めそ。橋の道を絶つな。',
      clauses:['門守よ','内なる里人の支度ととのはば','門を開きて出だせ','主のためとて、な留めそ','橋の道を絶つな'],evidence:1,
      notes:'内なる＝門の内にいる。ととのはば＝整ったなら。出だせ＝外へ出せ。主＝ここでは館主。な…そ＝〜するなという禁止。',
      hint:'「出だせ」の対象は誰か。「支度ととのはば」が何を待つ条件かを読む。門を閉じ続ければ、誰が内側に残るだろう。',
      translation:'門番よ、門の内の里人の支度が整ったなら、門を開いて外へ出せ。館主のためという理由で、引き留めるな。橋の道を途絶えさせるな。',
      basis:'「内なる里人」が外へ出す対象で、「支度ととのはば」が開門の条件。「な留めそ」は引き留めることの禁止。守る対象を館主の命令から里人の退路へ変え、最後の二人を出す。',
      success:'門が開き、庭に留められていた二人が外へ出た。門だけを守る隊から、橋の退路を護る隊へ。先に退いた四人と合わせて六人が橋を渡り、未来に残るはずだった閉門の跡が変わった。'}
  ];
  const copy=o=>JSON.parse(JSON.stringify(o));
  const bounded=(n,a,b)=>Math.max(a,Math.min(b,Number(n)||0));
  const validUnits=u=>u&&['gate','bridge','yard'].every(k=>Number.isInteger(u[k])&&u[k]>=0)&&u.gate+u.bridge+u.yard===TOTAL;
  function readCheckpoint(saved){
    if(saved?.version!==1||!Number.isInteger(saved.round)||saved.round<1||saved.round>ROUNDS.length||
      !validUnits(saved.units)||!Array.isArray(saved.learning)||saved.learning.length!==saved.round-1)return null;
    const learning=[];
    for(let i=0;i<saved.learning.length;i++){
      const entry=saved.learning[i],lesson=ROUNDS[i];
      if(entry?.round!==i+1||!Number.isSafeInteger(entry.attempts)||entry.attempts<1||
        !Number.isInteger(entry.support)||entry.support<0||entry.support>3||
        entry.corrected!==(entry.attempts>1)||entry.evidence!==lesson.clauses[lesson.evidence]||entry.reading!==true)return null;
      learning.push({round:entry.round,attempts:entry.attempts,support:entry.support,corrected:entry.corrected,evidence:entry.evidence,reading:true});
    }
    const {gate,bridge,yard}=saved.units;
    return {version:1,round:saved.round,units:{gate,bridge,yard},learning};
  }
  function createSimulation(){
    const state={active:false,round:1,phase:'plan',units:{gate:4,bridge:1,yard:1},gateOrder:'messenger',gateActor:'gate',evidence:[],learning:[],
      progress:0,elapsed:0,evacuated:0,total:TOTAL,threat:.08,gateOpen:false,gateOpened:false,delivered:false,messengerReturned:false,retreatReady:false,
      evacuationProgress:0,paused:false,outcome:null,support:0,attempts:0};
    let baseline=0,unsafe=false,finished=false,roundStart=null;
    function captureCheckpoint(){
      roundStart={version:1,round:state.round,units:copy(state.units),learning:copy(state.learning)};
    }
    function reset(saved){
      const restored=readCheckpoint(saved),round=restored?.round??1;
      baseline=round===1?0:ROUNDS[round-2].target;
      Object.assign(state,{active:true,round,phase:'plan',units:restored?.units??{gate:4,bridge:1,yard:1},gateOrder:round===3?'':'messenger',gateActor:'gate',
        evidence:[],learning:restored?.learning??[],progress:0,elapsed:0,evacuated:baseline,threat:.08,gateOpen:false,gateOpened:round>1,delivered:round>1,
        messengerReturned:false,retreatReady:false,evacuationProgress:baseline,paused:false,outcome:null,support:0,attempts:0});
      unsafe=false;finished=false;captureCheckpoint();return state;
    }
    function plan(change){
      if(!state.active||state.phase!=='plan')return false;
      if(change.units){
        const u=change.units;if(!validUnits(u))return false;
        state.units={gate:u.gate,bridge:u.bridge,yard:u.yard};
      }
      if(['gate','messenger','yard'].includes(change.gateActor))state.gateActor=change.gateActor;
      if(['','messenger','now','closed','ready'].includes(change.gateOrder))state.gateOrder=change.gateOrder;
      if(Array.isArray(change.evidence))state.evidence=change.evidence.filter(n=>Number.isInteger(n)&&n>=0&&n<ROUNDS[state.round-1].clauses.length).slice(0,1);
      return true;
    }
    function begin(){
      if(!state.active||state.phase!=='plan')return false;
      state.phase='run';state.elapsed=0;state.progress=0;state.outcome=null;state.attempts++;
      state.gateOpen=false;state.messengerReturned=false;state.retreatReady=false;state.threat=.08;unsafe=false;
      return true;
    }
    function finishRun(){
      const r=ROUNDS[state.round-1],u=state.units;
      const condition=state.round===3?state.gateOrder==='ready':state.gateOrder==='messenger';
      const reading=condition&&state.gateActor==='gate'&&state.evidence.includes(r.evidence);
      const sufficient=state.evacuated>=r.target&&u.bridge>=2&&u.gate>=1&&u.yard>=1&&!unsafe&&state.threat<.88&&(state.round===3||state.messengerReturned);
      const notes=[];
      if(state.gateActor!=='gate')notes.push('命令を受けるのは「門守」。使者や庭の者へ任せたため、門を動かす者が持ち場にいなかった。');
      if(unsafe)notes.push(state.round===3?'「支度ととのはば」を待たずに門を開いたため、二人が動けない間も敵への備えが薄くなった。支度を待って、開門と退避をつなごう。':'使者の帰還を待たずに開門したため、敵に備える門の守りが薄くなった。早く退けた人数だけで成功とはしない。');
      if(state.gateOrder==='closed')notes.push(state.round===3?'閉じた門の内に、引き留められた二人が残った。「出だせ」を実行するには、支度を整えて門を開く必要がある。':'「帰ったなら」と「帰るまでは」は、ずっと閉じよという命令ではない。');
      if(u.bridge<2)notes.push('橋の護りが二人に足りず、使者と里人の通れる道を確保できなかった。');
      if(!u.gate)notes.push('門の担当がいない。命令が正しくても、門を動かして支える人が必要。');
      if(!u.yard)notes.push('庭の誘導役がいないため、里人の列が動かなかった。');
      if(state.evacuated<r.target&&u.yard>0)notes.push('今回の退避は'+state.evacuated+'人。門を開ける時と庭・橋の人数を組み合わせて、列の進む時間を確保しよう。');
      if(!state.evidence.includes(r.evidence))notes.push('開門の条件の根拠は「'+r.clauses[r.evidence]+'」。選んだ箇所と、条件の言葉を見比べよう。');
      if(!condition&&!unsafe&&state.gateOrder!=='closed')notes.push(r.basis);
      state.outcome={ok:reading&&sufficient,reading,sufficient,unsafe,notes,summary:reading&&sufficient?r.success:'門前の動きをいったん止めた。取り残された人を罰として失うことはない。同じ巡の初めに戻り、読みと配置を直せる。',basis:r.basis};
      state.phase='result';return state.outcome;
    }
    function frame(dt){
      if(!state.active||state.paused||state.phase!=='run')return state;
      // Integrate in fixed small slices: a stalled rendering frame cannot skip a return/opening event.
      let left=bounded(dt,0,1);
      while(left>1e-8&&state.phase==='run'){
        const step=Math.min(left,.05,DURATION-state.elapsed);left-=step;state.elapsed+=step;state.progress=bounded(state.elapsed/DURATION,0,1);
        const u=state.units,returnAt=u.bridge>=2?Math.max(2.1,5.5-u.bridge*.65):DURATION+1;
        state.messengerReturned=state.elapsed>=returnAt;
        state.retreatReady=state.round===3&&u.bridge>=2&&u.yard>=1&&state.elapsed>=Math.max(1.6,4-u.yard*.55);
        const trigger=state.gateOrder==='now'||state.gateOrder==='messenger'&&state.messengerReturned||state.gateOrder==='ready'&&state.retreatReady;
        state.gateOpen=state.gateActor==='gate'&&u.gate>0&&trigger;
        const premature=state.round===3?!state.retreatReady:!state.messengerReturned;
        if(state.gateOpen){state.gateOpened=true;if(premature)unsafe=true;}
        if(state.round<3&&state.messengerReturned)state.delivered=true;
        const danger=.035+state.round*.009-u.gate*.012+(state.gateOpen&&premature ? .115 : 0)+(u.bridge<2 ? .035 : 0);
        state.threat=bounded(state.threat+Math.max(.004,danger)*step,0,1);
        const allowed=state.gateOpen&&u.bridge>0&&state.threat<.88&&(state.round<3||state.retreatReady);
        if(allowed&&u.yard>0)state.evacuationProgress=Math.min(ROUNDS[state.round-1].target,state.evacuationProgress+(.58+.085*u.yard)*(u.bridge>=2?1:.35)*step);
        state.evacuated=Math.min(TOTAL,2*Math.floor(state.evacuationProgress/2+1e-7));
        if(state.elapsed>=DURATION-1e-7){state.elapsed=DURATION;state.progress=1;finishRun();}
      }
      return state;
    }
    function retry(){
      if(state.phase!=='result')return false;
      Object.assign(state,{phase:'plan',elapsed:0,progress:0,evacuated:baseline,evacuationProgress:baseline,gateOpen:false,threat:.08,messengerReturned:false,retreatReady:false,outcome:null});
      unsafe=false;return true;
    }
    function advance(){
      if(state.phase!=='result'||!state.outcome?.ok||finished)return false;
      state.learning.push({round:state.round,attempts:state.attempts,support:state.support,corrected:state.attempts>1,evidence:ROUNDS[state.round-1].clauses[state.evidence[0]],reading:true});
      baseline=state.evacuated;
      if(state.round===3){finished=true;state.phase='complete';state.active=false;return true;}
      state.round++;Object.assign(state,{phase:'plan',gateOrder:state.round===3?'':'messenger',evidence:[],elapsed:0,progress:0,gateOpen:false,threat:.08,messengerReturned:false,retreatReady:false,outcome:null,support:0,attempts:0});captureCheckpoint();return true;
    }
    function result(){return {rescued:state.evacuated,total:TOTAL,gateOpened:state.gateOpened,delivered:state.delivered,
      learning:{mastered:state.learning.filter(r=>r.reading).length,total:3,rounds:copy(state.learning),corrections:state.learning.reduce((n,r)=>n+Math.max(0,r.attempts-1),0)},
      reason:'守っていた門が里人を閉じ込めていたと知り、内側の最後の二人を外へ出した。速さではなく、六人の退路と伝令の道を護った判断の記録。'};}
    function payload(){return {units:copy(state.units),gateOpen:state.gateOpen,progress:state.progress,evacuated:state.evacuated,total:TOTAL,threat:state.threat,
      phase:state.phase==='complete'?'result':state.phase,round:state.round,messengerReturned:state.messengerReturned,retreatReady:state.retreatReady,evacuationProgress:state.evacuationProgress};}
    return {state,start:reset,checkpoint:()=>copy(roundStart),plan,begin,frame,retry,advance,result,payload,pause(v){state.paused=!!v;},stop(){state.active=false;state.phase='stopped';state.gateOpen=false;},support(){if(state.phase==='plan')state.support=Math.min(3,state.support+1);return state.support;}};
  }
  function create({host,world,camera,onFinish,onCheckpoint}){
    if(!host||!world)throw new Error('Defense needs a host and world');
    const sim=createSimulation(),s=sim.state;
    const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!=null)n.textContent=text;return n;};
    const root=el('section','rgd-panel');root.hidden=true;root.setAttribute('aria-label','書状を読んで門と退路を護る');
    const header=el('header','rgd-header'),heading=el('h2'),phase=el('span','rgd-phase');header.append(heading,phase);
    const fiction=el('p','rgd-fiction','以下の書状は、このデモの教材用に作った創作文です。原典の引用ではありません。');
    const lead=el('p','rgd-lead'),columns=el('div','rgd-columns'),read=el('section','rgd-reading'),controls=el('section','rgd-controls');
    const letterLabel=el('h3',null,'書状 — 開門の条件を示す言葉を押す'),letter=el('div','rgd-letter');
    const help=el('div','rgd-help'),helpButton=el('button','rgd-help-button','語注を読む'),helpText=el('div','rgd-help-text');helpButton.type='button';help.append(helpButton,helpText);
    read.append(letterLabel,letter,help);columns.append(read,controls);
    const status=el('p','rgd-status'),track=el('progress','rgd-progress');track.max=DURATION;track.setAttribute('aria-label','実行の経過');
    const live=el('p','rgd-live');live.setAttribute('aria-live','polite');
    const report=el('section','rgd-report');report.setAttribute('aria-live','polite');report.tabIndex=-1;
    const actions=el('nav','rgd-actions');actions.setAttribute('aria-label','防衛の進行');
    const run=el('button','rgd-primary','この計画で実行'),retry=el('button',null,'この巡を計画し直す'),next=el('button','rgd-primary','次の書状へ');
    for(const b of [run,retry,next]){b.type='button';actions.append(b);}
    const content=el('div','rgd-content');
    content.append(fiction,lead,columns,status,track,live,report);
    root.append(header,content,actions);host.append(root);
    let disposed=false,notified=false,lastLive='',lastPayload='',lastPhase='',transferFrom='gate';
    const zoneNames={gate:'門',bridge:'橋',yard:'退避の庭'};
    function publish(force){const p=sim.payload(),key=JSON.stringify(p);if(force||key!==lastPayload){world.updateDefense(p);lastPayload=key;}}
    function button(text,fn){const b=el('button',null,text);b.type='button';b.onclick=fn;return b;}
    function selectField(label,values,value,change){
      const field=el('label','rgd-field'),span=el('span',null,label),select=el('select');for(const [key,text]of values){const o=el('option',null,text);o.value=key;select.append(o);}select.value=value;select.onchange=()=>change(select.value);field.append(span,select);return field;
    }
    function refreshControl(selector){
      render();
      controls.querySelector(selector)?.focus({preventScroll:true});
    }
    function renderPlan(){
      const r=ROUNDS[s.round-1];letter.replaceChildren();r.clauses.forEach((text,i)=>{
        const b=button(text,()=>{sim.plan({evidence:[i]});render();letter.querySelectorAll('.rgd-clause')[i]?.focus({preventScroll:true});});b.className='rgd-clause';b.setAttribute('aria-pressed',String(s.evidence.includes(i)));b.disabled=s.phase!=='plan';
        const end=r.letter.indexOf(text)+text.length,next=i+1<r.clauses.length?r.letter.indexOf(r.clauses[i+1],end):r.letter.length;
        letter.append(b,document.createTextNode(r.letter.slice(end,next)));
      });
      const canPlan=s.phase==='plan',allocation=el('div','rgd-allocation');
      const balance=button('均等に配置',()=>{
        sim.plan({units:{gate:2,bridge:2,yard:2}});publish();refreshControl('.rgd-balance');
      });
      balance.className='rgd-balance';balance.disabled=!canPlan;
      allocation.append(el('h3',null,'六人を配置する'),balance);
      controls.replaceChildren(allocation,el('p','rgd-small','門は開閉と守り、橋は伝令と退路、庭は里人の誘導。移す元を押してから、行き先の「ここへ一人」を押す。'));
      const zones=el('div','rgd-units');for(const [key,name] of Object.entries(zoneNames)){
        const zone=el('div','rgd-unit');
        const source=button(name+' '+s.units[key]+'人',()=>{transferFrom=key;refreshControl(`.rgd-source[data-zone="${key}"]`);});
        source.className='rgd-source';source.dataset.zone=key;
        source.setAttribute('aria-pressed',String(key===transferFrom));source.setAttribute('aria-label','移す元：'+name+' '+s.units[key]+'人');
        source.disabled=!canPlan;
        const move=button('ここへ一人',()=>{
          const units={...s.units};if(units[transferFrom]<1||key===transferFrom)return;
          units[transferFrom]--;units[key]++;sim.plan({units});publish();
          if(units[transferFrom]>0)refreshControl(`.rgd-move[data-zone="${key}"]`);
          else refreshControl(`.rgd-source[data-zone="${transferFrom}"]`);
        });
        move.className='rgd-move';move.dataset.zone=key;
        move.disabled=!canPlan||key===transferFrom||s.units[transferFrom]<1;
        move.setAttribute('aria-label',zoneNames[transferFrom]+'から'+name+'へ一人移す');
        zone.append(source,move);zones.append(zone);
      }controls.append(zones);
      controls.append(selectField('門を動かす担当',[['gate','門を守る者'],['messenger','帰ってくる使者'],['yard','庭で誘導する者']],s.gateActor,v=>{sim.plan({gateActor:v});render();}));
      const orders=s.round===3?[['ready','内の二人の支度が整ったら開けて出す'],['now','支度を待たず今すぐ開ける'],['closed','閉じたままにする']]:[['messenger','使者が帰ったら開ける'],['now','今すぐ開ける'],['closed','閉じたままにする']];
      const orderField=el('fieldset','rgd-orders'),orderButtons=el('div','rgd-order-buttons');
      orderField.append(el('legend',null,'開門の取り決め'),orderButtons);
      for(const [key,label] of orders){
        const choice=button(label,()=>{sim.plan({gateOrder:key});refreshControl(`[data-order="${key}"]`);});
        choice.className='rgd-order';choice.dataset.order=key;choice.disabled=!canPlan;
        choice.setAttribute('aria-pressed',String(s.gateOrder===key));orderButtons.append(choice);
      }
      controls.append(orderField);
      controls.querySelectorAll('select').forEach(n=>n.disabled=s.phase!=='plan');
      read.setAttribute('aria-label','書状と段階的な支援');
      helpButton.disabled=s.phase!=='plan'||s.support>=3;helpButton.textContent=['語注を読む','部分ヒントを読む','訳を読む','訳まで表示中'][s.support];
      helpText.replaceChildren();for(let i=0;i<s.support;i++)helpText.append(el('p',null,[r.notes,r.hint,r.translation][i]));
    }
    function render(){
      const changed=lastPhase!==s.phase;lastPhase=s.phase;
      alternate.hidden=!(s.phase==='result'&&s.round===3&&s.gateOrder==='closed');
      if(disposed)return;const r=ROUNDS[s.round-1];root.dataset.phase=s.phase;heading.textContent=r.title;phase.textContent={plan:'計画中・時間停止',run:'実行中',result:'報告・時間停止',complete:'報告'}[s.phase]||'';
      lead.textContent=r.lead;renderPlan();
      run.hidden=s.phase!=='plan';run.disabled=!s.evidence.length||!s.gateOrder;retry.hidden=s.phase!=='result';next.hidden=s.phase!=='result'||!s.outcome?.ok;next.textContent=s.round===3?'六人のその後へ':'次の書状へ';
      track.hidden=s.phase!=='run';report.hidden=s.phase!=='result';report.replaceChildren();
      if(s.outcome){report.append(el('h3',null,s.outcome.ok?'道がつながった':'書状と戦況を見直す'),el('p',null,s.outcome.summary));for(const text of s.outcome.notes)report.append(el('p','rgd-feedback',text));report.append(el('p','rgd-basis','本文の根拠：'+s.outcome.basis));}
      updateHUD();
      if(changed){content.scrollTop=0;if(s.phase==='result')report.focus({preventScroll:true});}
    }
    function updateHUD(){
      track.value=s.elapsed;status.textContent='退避 '+s.evacuated+' / '+TOTAL+'人　門：'+(s.gateOpen?'開いている':'閉じている')+'　敵の接近 '+Math.round(s.threat*100)+'%　配置：門'+s.units.gate+'・橋'+s.units.bridge+'・庭'+s.units.yard;
      const message=s.phase==='run'?(s.round===3?(s.retreatReady?'庭の二人の支度が整った。':'庭の二人は誘導役と退避の支度を整えている。'):(s.messengerReturned?'使者が帰った。':'使者はまだ橋の向こう。'))+(s.gateOpen?' 門が開き、誘導役と退路の護りに応じて列が進む。':' 門の取り決めを待っている。'):'計画・報告中は使者も敵も里人も進みません。';
      if(lastLive!==message){live.textContent=message;lastLive=message;}
    }
    helpButton.onclick=()=>{sim.support();render();};
    run.onclick=()=>{if(!s.evidence.length||!s.gateOrder)return;if(sim.begin()){publish();render();}};
    function publishCheckpoint(){onCheckpoint?.(sim.checkpoint());}
    retry.onclick=()=>{if(sim.retry()){publish();render();run.focus();publishCheckpoint();}};
    const alternate=button('閉門した未来を見る',()=>{
      root.hidden=true;
      onFinish({...sim.result(),gateOpened:false,reason:'四人は橋を渡った。庭の二人は、支度を終えても門を通れなかった。',retryFinal(){
        if(!sim.retry())return;
        world.show('defense');world.focusCamera?.(camera,'defense');root.hidden=false;publish(true);render();letter.querySelector('button')?.focus();publishCheckpoint();
      }});
    });
    actions.append(alternate);
    next.onclick=()=>{if(!sim.advance())return;if(s.phase==='complete'){root.hidden=true;publish();if(!notified){notified=true;onFinish?.(sim.result());}}else{publish();render();letter.querySelector('button')?.focus();publishCheckpoint();}};
    return {state:s,start(saved){if(disposed)return;notified=false;lastPhase='';transferFrom='gate';sim.start(saved);root.hidden=false;world.show('defense');world.focusCamera?.(camera,'defense');publish(true);render();letter.querySelector('button')?.focus();publishCheckpoint();},
      frame(dt){if(disposed||!s.active||s.paused||s.phase!=='run')return;sim.frame(dt);publish();if(s.phase!==lastPhase)render();else updateHUD();},
      pause(v){sim.pause(v);root.setAttribute('data-paused',String(!!v));},stop(){sim.stop();root.hidden=true;},dispose(){if(disposed)return;sim.stop();root.remove();disposed=true;}};
  }
  return {create,createSimulation,rounds:ROUNDS.map(copy),duration:DURATION};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=RG_DEFENSE;
