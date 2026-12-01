import assert from 'node:assert/strict';import fs from 'node:fs';import {createRequire} from 'node:module';
import * as T from '../dist/vendor/three.module.js';
import {paintCharacterUI,characterBounds,placeCharacterPanel,placeCharacterInterface,CHARACTER_UI_CONFIG,UI_TEXTURE_HEIGHT} from '../dist/character-ui.js';
import {consultationSteps} from '../dist/consultation.js';
import {validateDetails} from '../dist/reception-state.js';
const require=createRequire(import.meta.url);const {createCanvas,GlobalFonts}=require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES+'/@napi-rs/canvas');
GlobalFonts.registerFromPath('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf','Arial');
const canvas=createCanvas(1600,1536),ctx=canvas.getContext('2d');let cases=0;
const base={mode:'registration',values:{name:'ALEX MORGAN',contact:'9876543210',age:'22'},field:'',error:'',subtitle:'Please enter your name, age, and contact number on the registration screen in front of you.',speaker:'Receptionist',busy:false,voiceOn:true,page:0};
function check(state){const l=paintCharacterUI(ctx,{...base,...state});assert(l.height<=UI_TEXTURE_HEIGHT);for(const r of l.regions){assert(r.y+r.h<=l.height&&r.x>=0&&r.x+r.w<=1600);for(const other of l.regions){if(r===other)continue;assert(!(r.x<other.x+other.w&&r.x+r.w>other.x&&r.y<other.y+other.h&&r.y+r.h>other.y),'Overlapping hit areas '+r.id+' '+other.id);}}cases++;return l;}
for(const mode of ['choice','registration','appointment','consultation','prescription','done','invitation'])for(const field of ['', 'name','contact','age'])for(const busy of [false,true])check({mode,field,busy});
for(let page=0;page<4;page++)for(const [speaker,subtitle] of consultationSteps[page].lines)check({mode:'consultation',page,speaker,subtitle});
check({field:'name',error:'Contact number must contain exactly 10 digits.',values:{name:'W'.repeat(60),contact:'123',age:'120'}});
for(const [name,state] of [['reception',{}],['keyboard',{field:'name'}],['doctor',{mode:'consultation',page:1,speaker:'Doctor',subtitle:consultationSteps[1].lines[2][1]}]]){const l=check(state);const out=createCanvas(1600,l.height);out.getContext('2d').drawImage(canvas,0,0);fs.writeFileSync('/workspace/scratch/9acaba97f06c/'+name+'-ui.png',out.toBuffer('image/png'));}
assert.equal(validateDetails('appointment',{name:'Alex',contact:'9876543210'}).currentStage,'waiting');assert.throws(()=>validateDetails('registration',{name:'Alex',age:'0',contact:'123'}));
// Reconstruct the actual GLB scene bounds without decoding textures or changing its data.
const m=JSON.parse(fs.readFileSync('dist/assets/hospital.json')),data=Buffer.concat(m.parts.map(p=>fs.readFileSync('dist/assets/'+p)));const j=JSON.parse(data.subarray(20,20+data.readUInt32LE(12)).toString());
const nodes=j.nodes.map(n=>{const o=new T.Group();o.name=n.name||'';if(n.matrix){o.matrix.fromArray(n.matrix);o.matrix.decompose(o.position,o.quaternion,o.scale);}else{o.position.fromArray(n.translation||[0,0,0]);o.quaternion.fromArray(n.rotation||[0,0,0,1]);o.scale.fromArray(n.scale||[1,1,1]);}if(n.mesh!==undefined){const b=new T.Box3();for(const p of j.meshes[n.mesh].primitives){const a=j.accessors[p.attributes.POSITION];if(a.min)b.union(new T.Box3(new T.Vector3(...a.min),new T.Vector3(...a.max)));}const g=new T.BoxGeometry(...b.getSize(new T.Vector3()).toArray());g.translate(...b.getCenter(new T.Vector3()).toArray());const mesh=new T.Mesh(g);mesh.name=o.name;o.add(mesh);}return o;});
j.nodes.forEach((n,i)=>(n.children||[]).forEach(c=>nodes[i].add(nodes[c])));const hospital=new T.Group();j.scenes[j.scene||0].nodes.forEach(i=>hospital.add(nodes[i]));hospital.updateMatrixWorld(true);const boxes=[];
hospital.traverse(o=>{if(!o.isMesh||/(Floor|Tile|Grout|Ceiling|Roof|Label|Title|Tagline|Poster|QueueRow|QueueTitle|Screen|BaseTrim|FrameTop)/i.test(o.name))return;const b=new T.Box3().setFromObject(o),s=b.getSize(new T.Vector3());if(b.min.y>2.8||b.max.y<.18||s.length()>15)return;if(b.min.x< -10||b.max.x>10||b.min.z< -19||b.max.z>15)return;b._objectName=o.name;boxes.push(b);});
for(const [kind,eyes] of [['reception',[[-3.75,1.65,8.15],[-3.75,1.25,8.15],[-4.4,1.65,8.25]]],['doctor',[[3.66,1.28,1.7],[2.25,1.28,1.65],[4.7,1.65,2.5]]]]){
 const character=characterBounds(hospital,kind),config=CHARACTER_UI_CONFIG[kind];assert(character,'Character bounds found: '+kind);
 for(const xyz of eyes){const poses=placeCharacterInterface({character,eye:new T.Vector3(...xyz),width:config.width,height:config.reserveHeight,boxes},kind==='reception');const p=poses.panel;assert(p,'Safe placement: '+kind+' '+xyz);console.log(kind,xyz,'→',p.position.toArray().map(n=>+n.toFixed(2)),'distance',p.distance.toFixed(2),'side',p.side);assert(!p.bounds.intersectsBox(character.box));if(kind==='reception'){const kb=poses.keyboard;assert(kb,'Keyboard placement '+xyz);console.log('keyboard',kb.position.toArray().map(n=>+n.toFixed(2)),kb.distance.toFixed(2));}}
}
console.log('PASS:',cases,'layout cases; validation; actual hospital placements');
const {collectSeats}=await import('../dist/seating.js');
for(const seat of collectSeats(hospital).filter(s=>/^Consult(?:.*Chair.*_Seat|StoolSeat)$/.test(s.name))){
 const config=CHARACTER_UI_CONFIG.doctor,eye=seat.position.clone();eye.y+=.70;
 const p=placeCharacterInterface({character:characterBounds(hospital,'doctor'),eye,width:config.width,height:config.reserveHeight,boxes}).panel;
 assert(p,'Panel accessible from '+seat.name);assert(!boxes.some(b=>p.bounds.intersectsBox(b)),'No geometry overlap from '+seat.name);console.log('Seat check',seat.name,p.distance.toFixed(2)+'m');
}
