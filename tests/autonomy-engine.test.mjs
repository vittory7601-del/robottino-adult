import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const html = fs.readFileSync(new URL('../app/src/avatar/scheda-gemini-voce-libera.html', import.meta.url), 'utf8');
const match = html.match(/<script id="robottinoAutonomyEngineV1">([\s\S]*?)<\/script>/);
assert.ok(match, 'script autonomia presente nella scheda');
const listeners = {};
function element(id='') {
  return {
    id, textContent:'', attributes:{}, children:[],
    setAttribute(k,v){this.attributes[k]=v;},
    addEventListener(k,fn){this['on'+k]=fn;},
    appendChild(child){this.children.push(child);}
  };
}
const dock = element('geminiVoiceDock');
const document = {
  hidden:false,
  body:{dataset:{}},
  getElementById(id){return id==='geminiVoiceDock'?dock:null;},
  createElement(){return element();},
  addEventListener(name,fn){listeners[name]=fn;}
};
const calls=[];
let sceneState={enabled:false,room:'incerta',roomConfidence:0,freeSpace:0.5,objects:[]};
let sensorEnableCalls=0, cameraEnableCalls=0;
const window = {
  addEventListener(name,fn){listeners['window:'+name]=fn;},
  __robottinoSetMotion(name){calls.push(name);return true;},
  __robottinoClearChoreography(){calls.push('clear-choreo');},
  __robottinoClearFreeBodyMotion(){calls.push('clear-free');},
  __robottinoSensors:{enable(){sensorEnableCalls++;},getState(){return {enabled:false};}},
  __robottinoObstacles:{enable(){cameraEnableCalls++;},getState(){return {enabled:false,zones:{center:0},action:'nessuna'};}},
  __robottinoScene:{enable(){cameraEnableCalls++;},getState(){return sceneState;}}
};
let timerId=0;
const context = {
  window,document,Math,Date,
  setTimeout(){return ++timerId;},
  clearTimeout(){},
  setInterval(){return ++timerId;},
  clearInterval(){},
  console
};
vm.runInNewContext(match[1], context, {timeout:1000});
const api=window.__robottinoAutonomy;
assert.ok(api, 'API autonomia esposta');
assert.equal(api.getState().enabled,false,'OFF iniziale');
assert.equal(dock.children.length,1,'controllo aggiunto al dock voce esistente');
const control=dock.children[0].children[0];
assert.equal(control.textContent,'Autonomia: OFF');
control.onclick();
assert.equal(api.getState().enabled,true,'il tocco attiva autonomia');
assert.equal(document.body.dataset.robottinoAutonomy,'on');
sceneState={enabled:true,room:'soggiorno',roomConfidence:0.7,freeSpace:0.8,objects:[{label:'persona',confidence:0.8}]};
api._test.act();
assert.ok(['wave','wave_both','bow'].some(x=>calls.includes(x)),'saluto contestuale a una persona rilevata');
api.stop();
assert.equal(api.getState().enabled,false,'stop disattiva autonomia');
assert.ok(calls.includes('idle'),'stop riporta il personaggio a fermo');
assert.equal(document.body.dataset.robottinoAutonomy,'off');
assert.equal(api._test.world().sensorOn,false,'sensori non attivati dal motore');
assert.equal(api._test.world().obstacleOn,false,'camera ostacoli non attivata dal motore');
assert.equal(sensorEnableCalls,0,'nessuna attivazione automatica sensori');
assert.equal(cameraEnableCalls,0,'nessuna attivazione automatica camera');
console.log('autonomy-engine: OK');
