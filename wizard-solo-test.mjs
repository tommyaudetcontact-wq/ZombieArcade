import assert from 'node:assert/strict';
import {WizardTournament} from './dist/wizards.mjs';
const seats=[{id:'human',slot:0,character:6},{id:'cpu',slot:1,character:4,computer:true}];
function duel(){const g=new WizardTournament(seats);assert.ok(g.players[1].ready);g.choose('human',7);g.ready('human');for(let i=0;i<70;i++)g.update(.05,['human']);assert.equal(g.state,'duel');return g}
const idle=duel();for(let i=0;i<900&&idle.state==='duel';i++)idle.update(.05,['human']);assert.equal(idle.winner.id,'cpu','computer must attack and defeat an idle player');
const active=duel();for(let i=0;i<900&&active.state==='duel';i++){if(i%3===0)active.shake('human',1);active.update(.05,['human'])}assert.equal(active.winner.id,'human','rapid shaking must beat the test opponent');
const slow=duel();for(let i=0;i<900&&slow.state==='duel';i++){if(i%6===0)slow.shake('human',.5);slow.update(.05,['human'])}assert.equal(slow.winner.id,'cpu','stronger opponent defeats slow shaking');
const pressure=duel();for(let i=0;i<20;i++)pressure.update(.05,['human']);assert.ok(pressure.players[1].total>5,'computer generates substantially stronger sustained pressure than the previous test opponent');
const offline=duel();offline.update(.05,[]);const total=offline.players[1].total;for(let i=0;i<30;i++)offline.update(.05,[]);assert.equal(offline.players[1].total,total,'computer pauses when human disconnects');
const {run,el}=await import('./controller-test.mjs');
run("players=[{id:'human',slot:0,character:5,wizardReady:true,connected:true}];selectedMode='wizard';phase='lobby';local=false");
el('wizardSolo').onclick();
assert.equal(run('wizardSolo'),true);assert.equal(run('phase'),'playing');assert.equal(run('players.length'),1,'computer never occupies a network seat');assert.equal(run('wizard.players.length'),2);assert.equal(run('wizard.players[1].computer'),true);assert.equal(run('wizard.players[0].character'),5);assert.equal(run('wizard.players[0].ready'),true);
run('wizard.state="finished"');el('wizardAgain').onclick();assert.equal(run('wizard.players[1].computer'),true,'replay retains computer opponent');
run('phase="lobby"');el('start').onclick();assert.equal(run('phase'),'lobby','normal multiplayer still requires two humans');
console.log('Magiciens solo : adversaire actif et battable, déconnexion, un téléphone, personnage et revanche : OK.');
