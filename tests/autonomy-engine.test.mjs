import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const html = fs.readFileSync(new URL('../app/src/avatar/scheda-gemini-voce-libera.html', import.meta.url), 'utf8');
const match = html.match(/<script id="robottinoAutonomyEngineV1">([\\s\\S]*?)<\\/script>/);
assert.ok(match, 'script autonomia presente nella scheda');
const listeners = {};
const children = [];
function element(id='') {
  return {
    id, textContent:'', attributes:{}, children:[],
    setAttribute(k,v){this.attributes[k]=v;},
    addEventListener(k,fn){this['on'+k]=fn;},
    appendChild(child){this.children.push(child);children.push(child);}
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
const window = {
  addEventListener(name,fn){listeners['window:'+name]=fn;},
  __robottinoSetMotion(name){calls.push(name);return true;},
  __robottinoClearChoreography(){calls.push('clear-choreo');},
  __robottinoClearFreeBodyMotion(){calls.push('clear-free');}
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
api.stop();
assert.equal(api.getState().enabled,false,'stop disattiva autonomia');
assert.ok(calls.includes('idle'),'stop riporta il personaggio a fermo');
assert.equal(document.body.dataset.robottinoAutonomy,'off');
assert.equal(api._test.world().sensorOn,false,'sensori non attivati dal motore');
assert.equal(api._test.world().obstacleOn,false,'camera ostacoli non attivata dal motore');
assert.equal(api._test.world().sceneOn,false,'comprensione ambiente non attivata dal motore');
console.log('autonomy-engine: OK');
