/* CPU regression runs the same state machine used by the interactive demo, without renderer/DOM mocks. */
const assert=require('node:assert/strict');
const D=require('../src/river-gate-demo/defense.js'),passed=[];
function check(condition,label){assert.ok(condition,label);passed.push(label);}
function plan(sim,changes={}){sim.plan({units:{gate:2,bridge:2,yard:2},gateActor:'gate',gateOrder:sim.state.round===3?'ready':'messenger',evidence:[D.rounds[sim.state.round-1].evidence],...changes});}
function finish(sim,dt=1/60){let n=0;while(sim.state.phase==='run'&&n++<3000)sim.frame(dt);assert.equal(sim.state.phase,'result');return sim.state.outcome;}
function fresh(changes={}){const sim=D.createSimulation();sim.start();plan(sim,changes);return sim;}

const waiting=fresh(),before=JSON.stringify(waiting.payload());waiting.frame(100);
check(before===JSON.stringify(waiting.payload()),'planning freezes messenger, threat and evacuation');
check(waiting.plan({units:{gate:2,bridge:2,yard:3}})===false&&waiting.state.units.yard===2,'invalid allocation cannot create a seventh guard');
check(waiting.plan({units:{gate:-1,bridge:3,yard:4}})===false,'negative allocation is refused');
waiting.begin();const locked=JSON.stringify(waiting.state.units);
check(waiting.plan({units:{gate:6,bridge:0,yard:0}})===false&&JSON.stringify(waiting.state.units)===locked,'running orders cannot change before the report');
waiting.frame(2);waiting.pause(true);const paused=JSON.stringify(waiting.payload());waiting.frame(1);
check(JSON.stringify(waiting.payload())===paused,'pause freezes actual running simulation');waiting.pause(false);finish(waiting);
check(waiting.state.outcome.ok&&waiting.state.evacuated===2&&waiting.state.messengerReturned,'conditional opening and balanced placement rescue the first two');
const reported=JSON.stringify(waiting.payload());waiting.frame(100);
check(JSON.stringify(waiting.payload())===reported,'result reading freezes the battlefield');

const noBridge=fresh({units:{gate:4,bridge:1,yard:1}});noBridge.begin();finish(noBridge);
check(!noBridge.state.messengerReturned&&!noBridge.state.gateOpen&&noBridge.state.evacuated===0&&!noBridge.state.outcome.ok,'one bridge guard delays the messenger and keeps conditional gate closed');
check(noBridge.state.outcome.notes.some(t=>t.includes('二人')),'bridge failure explains the missing allocation');
const noYard=fresh({units:{gate:2,bridge:4,yard:0}});noYard.begin();finish(noYard);
check(noYard.state.messengerReturned&&noYard.state.gateOpen&&noYard.state.evacuated===0,'open gate without yard guides does not evacuate people');
const wrongActor=fresh({gateActor:'messenger'});wrongActor.begin();finish(wrongActor);
check(!wrongActor.state.gateOpen&&wrongActor.state.outcome.notes.some(t=>t.includes('門守')),'returning subject is distinct from the person ordered to open');
const early=fresh({gateOrder:'now'});early.begin();early.frame(.1);
check(early.state.gateOpen&&!early.state.messengerReturned&&early.state.evacuationProgress>0,'premature opening actually changes the gate and civilian movement');finish(early);
check(early.state.evacuated===2&&early.state.threat>waiting.state.threat&&!early.state.outcome.ok&&early.state.outcome.unsafe,'faster evacuation is not a superior ending when the return condition was ignored');
const badEvidence=fresh({evidence:[0]});badEvidence.begin();finish(badEvidence);
check(badEvidence.state.evacuated===2&&!badEvidence.state.outcome.reading&&!badEvidence.state.outcome.ok,'tactical success still asks the reader to locate the condition in the text');
check(badEvidence.state.outcome.notes.some(t=>t.includes('使ひ帰らば')),'misreading feedback quotes the relevant original clause of the teaching letter');
check(badEvidence.advance()===false&&badEvidence.state.round===1,'an unresolved report cannot silently advance');
badEvidence.retry();plan(badEvidence);badEvidence.support();badEvidence.support();badEvidence.support();
check(badEvidence.state.phase==='plan'&&badEvidence.state.evacuated===0&&badEvidence.state.progress===0,'retry returns to the same round baseline without losing residents');
badEvidence.begin();finish(badEvidence);badEvidence.advance();
check(badEvidence.state.round===2&&badEvidence.state.evacuated===2&&badEvidence.state.learning[0].corrected&&badEvidence.state.learning[0].support===3,'correction and full translation support are recorded without a rescue penalty');
plan(badEvidence,{gateOrder:'closed'});badEvidence.begin();finish(badEvidence);
check(!badEvidence.state.gateOpen&&badEvidence.state.evacuated===2&&!badEvidence.state.outcome.ok,'until-return prohibition is not permanent closure');
badEvidence.retry();plan(badEvidence);badEvidence.begin();finish(badEvidence);badEvidence.advance();
check(badEvidence.state.round===3&&badEvidence.state.evacuated===4,'second conditional opening advances the inner four to safety');
const finalCheckpoint=JSON.parse(JSON.stringify(badEvidence.checkpoint()));
plan(badEvidence,{gateOrder:'closed'});badEvidence.begin();finish(badEvidence);
check(badEvidence.state.retreatReady&&badEvidence.state.evacuated===4&&!badEvidence.state.outcome.ok,'final permanent closure keeps the actual last two villagers confined inside');
check(badEvidence.state.outcome.notes.some(t=>t.includes('門の内')&&t.includes('出だせ')),'final feedback identifies who is confined and quotes the command to release them');
badEvidence.retry();plan(badEvidence);badEvidence.begin();finish(badEvidence);badEvidence.advance();const corrected=badEvidence.result();
check(corrected.rescued===6&&corrected.total===6&&corrected.delivered&&corrected.gateOpened&&corrected.learning.mastered===3,'replanning can rescue all six and deliver the message across three rounds');
check(corrected.learning.corrections===3&&corrected.learning.rounds[0].support===3,'mistakes and support remain learning records rather than punishment');
check(badEvidence.advance()===false,'completed simulation cannot finish twice');

const resumed=D.createSimulation();
resumed.start(finalCheckpoint);
check(resumed.state.round===3&&resumed.state.phase==='plan'&&resumed.state.evacuated===4&&resumed.state.evacuationProgress===4
  &&resumed.state.elapsed===0&&!resumed.state.gateOrder&&!resumed.state.gateOpen&&!resumed.state.evidence.length,'JSON round checkpoint restores the third round at its planning baseline');
assert.deepEqual(resumed.state.units,finalCheckpoint.units);
assert.deepEqual(resumed.state.learning,corrected.learning.rounds.slice(0,2));
const detached=resumed.checkpoint();detached.units.gate=0;detached.learning[0].attempts=99;
assert.deepEqual(resumed.checkpoint(),finalCheckpoint);
plan(resumed,{gateOrder:'closed'});resumed.begin();finish(resumed);resumed.retry();
assert.deepEqual(resumed.checkpoint(),finalCheckpoint);
plan(resumed);resumed.begin();finish(resumed);resumed.advance();
assert.deepEqual(resumed.result(),corrected);
check(true,'restored final round supports closed-gate retry and preserves earlier learning and delivery');

for(const malformed of [null,{round:3},{...finalCheckpoint,version:2},{...finalCheckpoint,round:4},
  {...finalCheckpoint,units:{gate:2,bridge:2,yard:3}},{...finalCheckpoint,learning:[]},
  {...finalCheckpoint,learning:[null,finalCheckpoint.learning[1]]}]){
  resumed.start(malformed);
  assert.equal(resumed.state.round,1);
  assert.deepEqual(resumed.state.units,{gate:4,bridge:1,yard:1});
  assert.deepEqual(resumed.state.learning,[]);
  assert.equal(resumed.state.evacuated,0);
}
check(true,'invalid checkpoints reset to initial placement and progress');

function complete(dt,finalOrder='ready'){
  const sim=fresh();for(let r=1;r<=3;r++){plan(sim,r===3?{gateOrder:finalOrder}:{});sim.begin();finish(sim,dt);assert.ok(sim.state.outcome.ok);sim.advance();}return sim.result();
}
const smooth=complete(1/60),slow=complete(.2);
check(JSON.stringify(smooth)===JSON.stringify(slow),'different frame sizes preserve the result; wall-clock speed does not select the ending');
const tooSoon=fresh();for(let r=1;r<3;r++){plan(tooSoon);tooSoon.begin();finish(tooSoon);tooSoon.advance();}
plan(tooSoon,{gateOrder:'now'});tooSoon.begin();tooSoon.frame(.1);
check(tooSoon.state.gateOpen&&!tooSoon.state.retreatReady&&tooSoon.state.evacuated===4,'opening before readiness actually opens the gate but cannot release unprepared villagers');finish(tooSoon);
check(tooSoon.state.evacuated===6&&tooSoon.state.outcome.unsafe&&!tooSoon.state.outcome.ok&&tooSoon.state.outcome.notes.some(t=>t.includes('支度ととのはば')),'the new final order also requires its readiness condition, rather than speed alone');
tooSoon.retry();plan(tooSoon,{units:{gate:1,bridge:2,yard:3}});tooSoon.begin();tooSoon.frame(1);tooSoon.frame(1);
check(!tooSoon.state.retreatReady&&!tooSoon.state.gateOpen,'final gate waits while the inner two prepare');finish(tooSoon);
check(tooSoon.state.retreatReady&&tooSoon.state.evacuated===6&&tooSoon.state.outcome.ok,'yard guides prepare the last inner two and release them through the protected route');
const finalPayload=tooSoon.payload();check(finalPayload.retreatReady===true&&!('familyArrived'in finalPayload),'world payload names the inner preparation event instead of an outside family arrival');
check(D.rounds[1].success.includes('担保')&&D.rounds[2].letter.includes('内なる里人')&&D.rounds[2].letter.includes('出だせ'),'the report reveals detention and the new teaching letter orders release from inside');
const stopped=fresh();stopped.begin();stopped.stop();const stopState=JSON.stringify(stopped.payload());stopped.frame(1);
check(!stopped.state.active&&JSON.stringify(stopped.payload())===stopState,'stop cancels further simulation progression');
check(D.rounds.length===3&&D.rounds.every(r=>r.letter&&r.notes&&r.hint&&r.translation&&r.basis),'all three letters include graduated support and explanation');
console.log(JSON.stringify({passed:passed.length,checks:passed,result:corrected},null,2));
