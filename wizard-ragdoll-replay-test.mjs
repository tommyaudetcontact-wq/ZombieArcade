import assert from 'node:assert/strict';
import {WizardView} from './dist/wizard-art.mjs';
import {WizardTournament} from './dist/wizards.mjs';
const gradient={addColorStop(){}};
const c=new Proxy({createRadialGradient:()=>gradient,createLinearGradient:()=>gradient},{get:(o,k)=>k in o?o[k]:()=>{}});
// Exercise the production draw path with only the WebGL rig replaced.
const view=Object.create(WizardView.prototype);view.serial=0;view.corpse=null;view.background=()=>{};view.rig={draw(){}};
const seats=[{id:'human',slot:0},{id:'cpu',slot:1,computer:true}];
let previous;
for(let replay=0;replay<3;replay++){
 const game=new WizardTournament(seats);view.draw(c,1280,720,game,0,0);
 assert.equal(view.corpse,null,'new tournament clears the previous ragdoll');
 game.win(0);assert.equal(game.impactSerial,1);view.draw(c,1280,720,game,1,.016);
 const corpse=view.corpse;assert.ok(corpse,'every defeat creates a ragdoll, including replay');assert.equal(corpse.playerId,'cpu');assert.notEqual(corpse,previous);
 view.draw(c,1280,720,game,1.1,.016);assert.equal(view.corpse,corpse,'one elimination cannot repeatedly create corpses');previous=corpse;
}
console.log('Magiciens : ragdoll à chaque revanche, nettoyage au redémarrage et déclenchement unique : OK.');
