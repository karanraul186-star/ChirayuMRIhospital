import {paintCharacterUI,characterBounds,placeCharacterInterface,UI_WIDTH,UI_TEXTURE_HEIGHT,CHARACTER_UI_CONFIG} from './character-ui.js?v=registration-v8';
import {receptionComplete,seatedForConsultation} from './visit-gates.js?v=rectangular-panels-r12';
import * as THREE from 'three';
import {consultationSteps,advanceWaiting} from './consultation.js?v=rectangular-panels-r12';
import {validateDetails,saveVisit,restoreVisit,STORAGE_KEY} from './reception-state.js?v=rectangular-panels-r12';
import {speakText, stopSpeech, playClickSound} from './narrator.js?v=table-report-v7';
export function setupReception({scene,hospital,camera,renderer,unlock,startPC,clearKeys,getBoxes,canStand,onVisit,getSeat=()=>null}){
 const isVR=()=>renderer.xr.isPresenting;let storage;try{storage=window.sessionStorage;}catch{}
 let visit=restoreVisit(storage),active=false,busy=false,mode='choice',field='',values={name:'',age:'',contact:''},error='',subtitle='',speaker='',voiceOn=true,finishSpeech=null,sequence=0,spoken=false,elapsed=0,armed=true;
 const head=new THREE.Vector3(),anchor=new THREE.Vector3(-3.75,0,7.8),direction=new THREE.Vector3(),ray=new THREE.Raycaster();
 const dialog=document.createElement('dialog');dialog.id='receptionDialog';dialog.setAttribute('aria-label','Chirayu Hospital reception');document.body.append(dialog);
 const canvas=document.createElement('canvas');canvas.width=2048;canvas.height=Math.ceil(UI_TEXTURE_HEIGHT*2048/UI_WIDTH);const ctx=canvas.getContext('2d'),texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;texture.generateMipmaps=false;texture.minFilter=THREE.LinearFilter;texture.magFilter=THREE.LinearFilter;ctx.scale(2048/UI_WIDTH,canvas.height/UI_TEXTURE_HEIGHT);texture.anisotropy=Math.min(4,renderer.capabilities?.getMaxAnisotropy?.()||1);
 const panel=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({map:texture,side:THREE.DoubleSide,depthTest:true,depthWrite:false,transparent:true,toneMapped:false}));panel.name='Character_Visit_Interface';panel.renderOrder=5;panel.visible=false;scene.add(panel);let captures=new Map(),lastSelection=-Infinity;let regions=[],placement=null,layoutMain=700,hoverBySource=new Map(),pressed='',pressUntil=0,lastVR=isVR(),needsTrackedPlacement=false;

 const uiObstacles=[];hospital.updateWorldMatrix(true,true);hospital.traverse(o=>{if(!o.isMesh||o.userData.duplicateSurface||o.userData.receptionEyeDetail||/(Floor|Tile|Grout|Ceiling|Roof|Label|Title|Tagline|Poster|QueueRow|QueueTitle|Screen|BaseTrim|FrameTop)/i.test(o.name))return;const b=new THREE.Box3().setFromObject(o);if(b.max.y>.18&&b.min.y<2.8&&b.getSize(new THREE.Vector3()).length()<15)uiObstacles.push(b);});
 const placementBoxes=()=>[...uiObstacles,...getBoxes()];
 const characters={reception:characterBounds(hospital,'reception'),doctor:characterBounds(hospital,'doctor')};
 let seatPending=false,seatDelay=0,lastConsultSeat=null;let doctorArmed=true,waitDisplay=-1,consultationPage=visit?.consultationPage||0;
 const wallCanvas=document.createElement('canvas');wallCanvas.width=2160;wallCanvas.height=1224;const wallCtx=wallCanvas.getContext('2d'),wallTexture=new THREE.CanvasTexture(wallCanvas);wallTexture.colorSpace=THREE.SRGBColorSpace;wallTexture.generateMipmaps=false;wallTexture.minFilter=THREE.LinearFilter;wallTexture.magFilter=THREE.LinearFilter;wallTexture.anisotropy=Math.min(4,renderer.capabilities?.getMaxAnisotropy?.()||1);const wallScreen=new THREE.Mesh(new THREE.PlaneGeometry(2.4,1.36),new THREE.MeshBasicMaterial({map:wallTexture,toneMapped:false}));wallScreen.name='WaitingArea_WallDisplay';wallScreen.position.set(4.4,1.85,4.13);scene.add(wallScreen);const casing=new THREE.Mesh(new THREE.BoxGeometry(2.47,1.43,.08),new THREE.MeshStandardMaterial({color:0x182f3b,roughness:.55}));casing.position.set(4.4,1.85,4.08);scene.add(casing);const mount=new THREE.Mesh(new THREE.BoxGeometry(.85,.4,.06),new THREE.MeshStandardMaterial({color:0x283e47}));mount.position.set(4.4,1.85,4.035);scene.add(mount);let lastWall='';
 function updateWall(inArea){
  const stage=visit?.currentStage||'reception',ready=receptionComplete(visit);
  const waiting=ready&&stage==='waiting',seconds=Math.max(0,Math.ceil(20-(visit?.waitSeconds||0)));
  const name=ready?visit.name:'Not registered',age=ready&&visit.age?String(visit.age):'—';
  const sig=JSON.stringify([stage,waiting?seconds:null,waiting?inArea:null,ready,name,age]);
  if(sig===lastWall)return;lastWall=sig;
  const c=wallCtx;
  c.fillStyle='#092331';c.fillRect(0,0,2160,1224);
  function label(value,x,y,size,color='#F5F9FC',max=1980){
   c.font='600 '+size+'px Arial, sans-serif';c.fillStyle=color;
   let shown=String(value);
   if(c.measureText(shown).width>max){while(shown.length&&c.measureText(shown+'…').width>max)shown=shown.slice(0,-1);shown+='…';}
   c.fillText(shown,x,y);
  }
  label('CHIRAYU HOSPITAL',90,130,90,'#00D9FF');
  label('WAITING AREA  ·  BRAIN MRI',90,235,76);
  c.fillStyle='#245366';c.fillRect(90,280,1980,3);
  c.fillStyle='#103746';c.fillRect(90,320,1980,166);
  label('PATIENT: '+name,125,390,64,'#F5F9FC',1530);
  label('AGE: '+age,1720,390,60,'#F5F9FC',310);
  label(ready?'Registration complete':'Please register at reception',125,458,54,'#00D9FF');
  const status=!ready?'WELCOME':waiting?seconds+' SECONDS':stage==='consultation'?'YOUR TURN':stage==='journey_complete'?'VISIT COMPLETE':'CONSULTATION COMPLETE';
  label(status,90,650,104,stage==='consultation'?'#72E8B8':'#F5F9FC');
  const lines=!ready?['Complete registration or verify your appointment.','Then follow the arrows to the waiting area.']:
   waiting?[inArea?'Your waiting time is counting down.':'Timer paused — return to the waiting area.','Please remain here until the doctor calls you.']:
   stage==='consultation'?['The doctor is ready to see you.','Enter the consultation room and take a seat.']:
   stage==='journey_complete'?['Your Brain MRI simulation is complete.','Thank you for visiting Chirayu Hospital.']:
   ['Your Brain MRI consultation is complete.','Proceed to the MRI department.'];
  lines.forEach((line,i)=>label(line,90,795+i*100,72));
  c.fillStyle='#245366';c.fillRect(90,1000,1980,3);
  label('BRAIN MRI  ·  PATIENT JOURNEY',90,1110,60,'#00D9FF');
  wallTexture.needsUpdate=true;
 }
 updateWall(false);
 const path=new THREE.Group();scene.add(path);path.visible=false;
 // The supplied receptionist has two static meshes. Deform only isolated head/arm regions.
 // Static receptionist: preserve original geometry, pose and dialogue.
 const bottom=document.querySelector('.bottom-actions'),resume=document.createElement('button');resume.textContent='Talk at reception';bottom.append(resume);resume.onclick=()=>{camera.getWorldPosition(head);if(distance()<2.1)open();else document.getElementById('statusText').textContent='Approach the front of reception, then press E.';};
 function distance(){camera.getWorldPosition(head);return Math.hypot(head.x-anchor.x,head.z-anchor.z);}
 function block(){return active;}
 function rows(){return field==='name'?['QWERTYUIOP','ASDFGHJKL','ZXCVBNM']:['1234567890'];}
 function edit(key){if((busy&&!isVR())||!field)return;if(key==='DELETE')values[field]=values[field].slice(0,-1);else if(key==='CLEAR')values[field]='';else{const ch=key==='SPACE'?' ':key;const limit=field==='name'?60:field==='contact'?10:field==='age'?3:20;if(values[field].length<limit)values[field]+=ch;}error='';syncInputs();draw();}
 function syncInputs(){for(const input of dialog.querySelectorAll('[data-field]'))input.value=values[input.dataset.field];}
 function keyboardDOM(){const area=dialog.querySelector('.receptionKeyboard');if(!area)return;area.replaceChildren();if(!field||busy)return;for(const row of rows()){const r=document.createElement('div');for(const char of row){const b=document.createElement('button');b.type='button';b.textContent=char;b.onclick=()=>edit(char);r.append(b);}area.append(r);}const r=document.createElement('div');for(const label of (field==='name'?['SPACE','DELETE','CLEAR']:['DELETE','CLEAR'])){const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=()=>edit(label);r.append(b);}area.append(r);}
 function buildDOM(){dialog.replaceChildren();const top=document.createElement('div');top.className='receptionHeader';top.innerHTML='<span class="eyebrow">CHIRAYU HOSPITAL · PATIENT VISIT</span>';const close=document.createElement('button');close.textContent='Close';close.onclick=()=>closeUI();top.append(close);dialog.append(top);
 const title=document.createElement('h2');title.textContent=mode==='choice'?'How may I help you?':mode==='appointment'?'Appointment verification':mode==='registration'?'New patient registration':mode==='consultation'?consultationSteps[consultationPage].title:mode==='prescription'?'Brain MRI prescription':mode==='invitation'?'Please take a seat':'Your visit';dialog.append(title);
 const note=document.createElement('p');note.className='note';note.textContent='Simulation only • Use fictional details • Stored in this browser tab for this visit.';dialog.append(note);
 const sub=document.createElement('p');sub.className='receptionSubtitle';sub.setAttribute('aria-live','polite');dialog.append(sub);
 const actions=document.createElement('div');actions.className='receptionOptions';dialog.append(actions);
 if(mode==='choice'){for(const [label,branch]of [['I have a doctor appointment.','appointment'],['I would like to register as a patient.','registration']]){const b=document.createElement('button');b.textContent=label;b.className='primary';b.dataset.lock='';b.onclick=()=>choose(branch);actions.append(b);}}
 if(mode==='appointment'||mode==='registration'){
  if(mode==='appointment'){const p=document.createElement('p');p.className='note';p.textContent='Simulation verification uses your name and a valid 10-digit phone number. No real appointment database is connected.';dialog.append(p);}
  const form=document.createElement('form');form.className='receptionForm';form.autocomplete='off';
  for(const [key,label]of [['name','Full name'],...(mode==='registration'?[['age','Age']]:[]),['contact','Contact number']]){const l=document.createElement('label');l.textContent=label;const input=document.createElement('input');input.dataset.field=key;input.dataset.lock='';input.value=values[key];input.maxLength=key==='name'?60:key==='contact'?10:key==='age'?3:20;input.inputMode=['age','contact'].includes(key)?'numeric':'text';input.autocomplete='off';input.onfocus=()=>{field=key;keyboardDOM();draw();};input.oninput=()=>{values[key]=input.value;error='';draw();};l.append(input);form.append(l);}
  const err=document.createElement('p');err.className='receptionError';err.setAttribute('role','alert');form.append(err);const kb=document.createElement('div');kb.className='receptionKeyboard';form.append(kb);
  const submit=document.createElement('button');submit.textContent=mode==='appointment'?'Verify Appointment':'Submit Registration';submit.className='primary';submit.dataset.lock='';form.append(submit);form.onsubmit=e=>{e.preventDefault();submitForm();};dialog.append(form);
 }
 if(mode==='done'){const p=document.createElement('p');p.textContent=visit?.currentStage==='consultation'?'Your 20-second wait is complete. Please enter the consultation room.':'Follow the teal arrows to the waiting area. Please wait there for 20 seconds.';dialog.append(p);const b=document.createElement('button');b.textContent=visit?.currentStage==='consultation'?'Go to consultation room':'Continue to waiting area';b.dataset.lock='';b.onclick=()=>{closeUI();if(!isVR())startPC();};dialog.append(b);}
 if(mode==='invitation'){const p=document.createElement('p');p.textContent='Take your time. Sit on the patient chair in front of the doctor. PC: approach the chair and press F. VR: point at SIT HERE and use the trigger. The conversation continues after you sit.';dialog.append(p);}
 if(mode==='consultation'){const b=document.createElement('button');b.textContent=consultationPage===3?'Receive prescription':'Continue consultation';b.dataset.lock='';b.className='primary';b.onclick=nextConsultation;dialog.append(b);}
 if(mode==='prescription'){const p=document.createElement('p');p.textContent='BRAIN MRI · Simulation prescription. Next: MRI department → safety screening → preparation → scan.';dialog.append(p);const b=document.createElement('button');b.textContent='Go to MRI department';b.onclick=()=>{closeUI();if(!isVR())startPC();};dialog.append(b);}
 const controls=document.createElement('div');controls.className='receptionVoice';
 for(const [label,fn,cls]of [['Voice on / off',()=>{voiceOn=!voiceOn;if(!voiceOn)finishSpeech?.();draw();},'voiceToggle'],['Continue without voice',()=>finishSpeech?.(),'skipSpeech'],['Replay line',()=>{if(!busy&&subtitle)run([[speaker,subtitle]]);},'replaySpeech']]){const b=document.createElement('button');b.textContent=label;b.className=cls;b.onclick=fn;controls.append(b);}dialog.append(controls);keyboardDOM();draw();
 }
 function isDoctor(){return ['consultation','invitation','prescription'].includes(mode);}
 function cropMesh(mesh,top,bottom,width){
  const uv=mesh.geometry.attributes.uv;uv.setXY(0,0,1-top/UI_TEXTURE_HEIGHT);uv.setXY(1,1,1-top/UI_TEXTURE_HEIGHT);uv.setXY(2,0,1-bottom/UI_TEXTURE_HEIGHT);uv.setXY(3,1,1-bottom/UI_TEXTURE_HEIGHT);uv.needsUpdate=true;
  mesh.scale.set(width,width*(bottom-top)/UI_WIDTH,1);
 }
 function updatePanelSize(){
  const kind=isDoctor()?'doctor':'reception',config=CHARACTER_UI_CONFIG[kind],height=config.width*layoutMain/UI_WIDTH;
  cropMesh(panel,0,layoutMain,config.width);
  if(placement){panel.position.copy(placement.position);panel.position.y+=config.reserveHeight/2-height/2;panel.lookAt(panel.position.clone().add(placement.normal));panel.updateMatrixWorld(true);}
 }
 function draw(){
  const s=dialog.querySelector('.receptionSubtitle');if(s)s.textContent=(speaker?speaker+': ':'')+subtitle;
  dialog.querySelectorAll('[data-lock]').forEach(x=>x.disabled=busy);
  const e=dialog.querySelector('.receptionError');if(e)e.textContent=error;
  const v=dialog.querySelector('.voiceToggle');if(v)v.textContent=voiceOn?'Voice: on':'Voice: off';
  const sk=dialog.querySelector('.skipSpeech');if(sk)sk.disabled=!busy;
  const rp=dialog.querySelector('.replaySpeech');if(rp)rp.disabled=busy;
  if(!isVR())return;
  const result=paintCharacterUI(ctx,{mode,values,field,error,subtitle,speaker,busy:busy&&!(isVR()&&['choice','registration','appointment'].includes(mode)),speaking:busy,voiceOn,page:consultationPage,stage:visit?.currentStage,hoverIds:new Set(hoverBySource.values()),pressed});
  regions=result.regions;layoutMain=result.mainHeight;updatePanelSize();texture.needsUpdate=true;
 }
 function activate(id){
  const r=regions.find(x=>x.id===id&&!x.disabled);if(!r)return;
  pressed=id;pressUntil=performance.now()+140;try{playClickSound();}catch{}
  if(id==='close'){closeUI();if(!isVR())startPC();}
  else if(id==='appointment'||id==='registration')choose(id);
  else if(id.startsWith('field:')){field=id.slice(6);keyboardDOM();}
  else if(id.startsWith('key:')){const key=id.slice(4);if(key==='DONE'){field='';keyboardDOM();}else if(key==='NEXT'){const order=mode==='registration'?['name','age','contact']:['name','contact'];field=order[order.indexOf(field)+1]||'';keyboardDOM();}else edit(key);}
  else if(id==='back'){cancelDialogue();mode='choice';field='';error='';buildDOM();}
  else if(id==='submit')submitForm();
  else if(id==='continue')nextConsultation();
  else if(id==='voice'){voiceOn=!voiceOn;if(!voiceOn){finishSpeech?.();stopSpeech();}}
  else if(id==='speech'){if(busy)cancelDialogue();else if(subtitle)run([[speaker,subtitle]]);}
  if(active)draw();
 }
 function regionAt(h){if(!h?.uv)return null;const x=h.uv.x*UI_WIDTH,y=(1-h.uv.y)*UI_TEXTURE_HEIGHT;return regions.find(r=>!r.disabled&&x>=r.x&&x<=r.x+r.w&&y>=r.y&&y<=r.y+r.h)||null;}
 function hover(source,h){const id=regionAt(h)?.id||'';if(hoverBySource.get(source)!==id){hoverBySource.set(source,id);draw();}return !!id;}
 function visibleHit(r){
  if(!active||!isVR()||!placement)return null;panel.updateMatrixWorld(true);const hit=r.intersectObjects([panel])[0];if(!hit)return null;
  for(const b of getBoxes()){if(b.containsPoint(r.ray.origin))continue;const point=r.ray.intersectBox(b,new THREE.Vector3());if(point&&point.distanceTo(r.ray.origin)<hit.distance-.04)return null;}
  return hit;
 }
 function say(role,line){
  speaker=role;subtitle=line;draw();
  return new Promise(resolve=>{
   let settled=false;
   const finish=()=>{if(settled)return;settled=true;spoken=false;finishSpeech=null;resolve();};
   finishSpeech=()=>{if(settled)return;settled=true;stopSpeech();spoken=false;finishSpeech=null;resolve();};
   if(!voiceOn){setTimeout(finish,Math.max(1600,line.length*38));return;}
   Promise.resolve(speakText(line,{
    role,
    rate:.92,
    pitch:role==='Doctor'?.8:role==='Patient'?.95:1.05,
    onStart:()=>{spoken=true;},
    onEnd:finish
   })).then(finish,finish);
  });
 }
 function cancelDialogue(){sequence++;finishSpeech?.();busy=false;}
 async function run(lines,after){if(busy)return;busy=true;const token=++sequence;draw();keyboardDOM();for(const [role,line]of lines){if(!active||token!==sequence)break;await say(role,line);}if(token!==sequence)return;busy=false;draw();keyboardDOM();if(active)after?.();}
 function choose(branch){if(busy&&!isVR())return;if(isVR())cancelDialogue();mode=branch;field='';buildDOM();run(branch==='appointment'?[['Patient','I have a doctor appointment.'],['Receptionist','Certainly! May I have your name and phone number, please?']]:[['Patient','I would like to register as a patient.'],['Receptionist','Of course! I can help you with registration. Is this your first visit to Chirayu Hospital?'],['Patient','Yes, this is my first visit.'],['Receptionist','Please enter your name, age, and contact number on the registration screen in front of you.']],()=>{if(!isVR())field='name';keyboardDOM();draw();});}
 function submitForm(){if(busy&&!isVR())return;if(isVR())cancelDialogue();try{const result=validateDetails(mode,values);visit=result;if(isVR())visit.receptionComplete=true;saveVisit(storage,visit);onVisit?.(visit);error='';field='';const appointment=mode==='appointment';mode='done';if(isVR()){closeUI();if(voiceOn)speakText(appointment?'Thank you. Your appointment has been confirmed. Please proceed to the waiting area. The doctor will call you shortly.':'Thank you! Your registration has been completed successfully.',{role:'Receptionist'});return;}buildDOM();run(appointment?[['Receptionist','Thank you. Your appointment has been confirmed. Please proceed to the waiting area. The doctor will call you shortly.'],['Patient','Thank you.'],['Receptionist',"You're welcome!"]]:[['Receptionist','Thank you! Your registration has been completed successfully.'],['Patient','Thank you. Where should I go now?'],['Receptionist','Please proceed to the waiting area. The doctor will call you shortly.'],['Patient','Okay, thank you for your help.'],['Receptionist',"You're welcome. Have a pleasant visit!"]],()=>run([['System','Please follow the highlighted path to the waiting area.']],()=>{closeUI();buildRoute();if(!isVR())startPC();}));}catch(e){error=e.message;draw();}}
 function openConsultation(){if(active||callingDoctor||visit?.currentStage!=='consultation')return;if(seatedForConsultation(getSeat())){seatPending=true;startSeatedConversation();return;}active=true;doctorArmed=false;mode='invitation';field='';seatPending=true;seatDelay=0;clearKeys();positionPanel();buildDOM();if(!isVR()){unlock();document.getElementById('welcome').hidden=true;dialog.showModal();}run([['Doctor','Good morning! Welcome to Chirayu Hospital. Please have a seat.']],()=>{closeUI();document.getElementById('journeyStep').hidden=false;document.getElementById('journeyStep').textContent='Please sit on any consultation chair · PC: F · VR: select SIT HERE. Take your time.';if(!isVR())startPC();});}
 function startSeatedConversation(){if(active||callingDoctor||!seatPending||!seatedForConsultation(getSeat()))return;seatPending=false;active=true;mode='consultation';positionPanel();buildDOM();if(!isVR()){unlock();document.getElementById('welcome').hidden=true;dialog.showModal();}run(consultationSteps[consultationPage].lines);}
 function nextConsultation(){if(busy||mode!=='consultation')return;if(consultationPage<3){consultationPage++;visit.consultationPage=consultationPage;saveVisit(storage,visit);buildDOM();run(consultationSteps[consultationPage].lines);}else{visit.currentStage='mri';visit.prescription={scan:'Brain MRI',status:'Simulation only'};saveVisit(storage,visit);mode='prescription';buildDOM();onVisit?.(visit);document.getElementById('journeyStep').textContent='Brain MRI prescription received · Proceed to MRI department for safety screening.';if(isVR())closeUI();}}
 function open(){
  if(active)return;
  active=true;armed=false;clearKeys();
  mode=visit?'done':isVR()?'registration':'choice';
  field='';
  positionPanel();buildDOM();
  if(!isVR()){unlock();document.getElementById('welcome').hidden=true;dialog.showModal();}
  panel.visible=isVR()&&!!placement;
  const greeting=visit?'Your visit is ready. Please proceed to the waiting area.':
   isVR()?'Please enter your name, age, and contact number on the registration screen in front of you.':
   'Good morning! Welcome to Chirayu Hospital. How may I help you today?';
  run([['Receptionist',greeting]]);
 }
 function closeUI(){if(visit&&mode==='done'&&!receptionComplete(visit)){visit.receptionComplete=true;saveVisit(storage,visit);onVisit?.(visit);}sequence++;finishSpeech?.();busy=false;active=false;panel.visible=false;dialog.close();hoverBySource.clear();pressed='';clearKeys();if(visit&&visit.currentStage==='waiting')buildRoute();}
 dialog.addEventListener('cancel',e=>{e.preventDefault();closeUI();});
 function positionPanel(){
  if(!isVR())return;
  const kind=isDoctor()?'doctor':'reception',character=characters[kind];camera.getWorldPosition(head);
  const config=CHARACTER_UI_CONFIG[kind];const poses=character?placeCharacterInterface({character,eye:head.clone(),width:config.width,height:config.reserveHeight,boxes:placementBoxes()},false):{panel:null,keyboard:null};placement=poses.panel;
  if(!placement){document.getElementById('statusText').textContent='Move closer to the '+(kind==='doctor'?'doctor':'receptionist')+' and reopen the interface for a clear view.';}
  updatePanelSize();
 }
 function hit(controller){if(!active||!isVR())return null;controller.updateWorldMatrix(true,false);ray.set(new THREE.Vector3().setFromMatrixPosition(controller.matrixWorld),new THREE.Vector3(0,0,-1).transformDirection(controller.matrixWorld));ray.far=5;return visibleHit(ray);}
 function press(controller){if(!active||!isVR())return false;captures.set(controller.uuid,regionAt(hit(controller))?.id||'');return true;}
 function select(controller){
  const captured=captures.has(controller.uuid),id=captures.get(controller.uuid);captures.delete(controller.uuid);
  if(!active||!isVR())return captured;
  const target=regionAt(hit(controller));const now=performance.now();
  if(captured&&id&&target?.id===id&&now-lastSelection>250){lastSelection=now;activate(id);controller.userData.source?.gamepad?.hapticActuators?.[0]?.pulse(.25,40)?.catch?.(()=>{});}
  return true;
 }
 function presentationChanged(){
  lastVR=isVR();needsTrackedPlacement=isVR();
  if(isVR()&&!visit)armed=true;
  hoverBySource.clear();captures.clear();pressed='';
  if(isVR()){if(dialog.open)dialog.close();if(active){if(mode==='choice'&&!visit){cancelDialogue();mode='registration';buildDOM();}positionPanel();draw();}}
  else {panel.visible=false;if(active){unlock();document.getElementById('welcome').hidden=true;if(!dialog.open)dialog.showModal();}}
 }
 function buildRoute(){path.children.slice().forEach(o=>{o.geometry?.dispose();o.material?.dispose();path.remove(o);});camera.getWorldPosition(head);const step=.2,boxes=getBoxes(),start=[Math.round(head.x/step),Math.round(head.z/step)],goal=new THREE.Vector3(3,0,9),key=p=>p.join(','),queue=[start],previous=new Map([[key(start),null]]);let end;
 for(let i=0;i<queue.length&&i<15000;i++){const p=queue[i];if(Math.hypot(p[0]*step-goal.x,p[1]*step-goal.z)<.4){end=p;break;}for(const d of [[1,0],[-1,0],[0,1],[0,-1]]){const n=[p[0]+d[0],p[1]+d[1]],k=key(n);if(!previous.has(k)&&canStand(n[0]*step,n[1]*step,boxes)){previous.set(k,p);queue.push(n);}}}
 if(end){const points=[];for(let p=end;p;p=previous.get(key(p)))points.push(new THREE.Vector3(p[0]*step,.035,p[1]*step));points.reverse();for(let i=2;i<points.length-1;i+=4){const shape=new THREE.Shape();shape.moveTo(0,-.15);shape.lineTo(.12,.08);shape.lineTo(.045,.035);shape.lineTo(.045,.17);shape.lineTo(-.045,.17);shape.lineTo(-.045,.035);shape.lineTo(-.12,.08);shape.closePath();const arrow=new THREE.Mesh(new THREE.ShapeGeometry(shape),new THREE.MeshBasicMaterial({color:0x38edbb,side:THREE.DoubleSide}));arrow.rotation.x=-Math.PI/2;arrow.rotation.z=Math.atan2(points[i+1].x-points[i].x,-(points[i+1].z-points[i].z));arrow.position.copy(points[i]);path.add(arrow);}}
 const ring=new THREE.Mesh(new THREE.RingGeometry(.32,.44,40),new THREE.MeshBasicMaterial({color:0x38edbb,side:THREE.DoubleSide}));ring.rotation.x=-Math.PI/2;ring.position.set(3,.04,9);path.add(ring);path.visible=true;document.getElementById('journeyStep').hidden=false;document.getElementById('journeyStep').textContent='Follow the teal arrows to the waiting area.';
 }
 if(visit){onVisit?.(visit);if(visit.currentStage==='waiting')buildRoute();}
 let callingDoctor=false;
 return {getVisit:()=>visit,updateVisit(patch){if(!visit)return;Object.assign(visit,patch);saveVisit(storage,visit);},isComplete:()=>receptionComplete(visit),isActive:block,openNear(){camera.getWorldPosition(head);if(visit?.currentStage==='consultation'&&head.x>1.3&&head.z>-.9&&head.z<3.9){openConsultation();return true;}if(distance()<2.1){open();return true;}return false;},hit,press,select,cancelPress(controller){captures.delete(controller.uuid);hoverBySource.delete(controller.uuid);},presentationChanged,hover:(controller,h)=>hover(controller.uuid,h),close:closeUI,update(dt){elapsed+=dt;if(needsTrackedPlacement&&isVR()){needsTrackedPlacement=false;if(active){positionPanel();draw();}}if(pressed&&performance.now()>pressUntil){pressed='';if(active)draw();}if(lastVR!==isVR()){lastVR=isVR();presentationChanged();}const dist=distance();if(dist>2.6)armed=true;if(!active&&!visit&&armed&&dist<=2&&(isVR()||document.pointerLockElement))open();if(active&&!['consultation','prescription','invitation'].includes(mode)&&dist>3.5)closeUI();panel.visible=active&&isVR()&&!!placement;
 if(active&&isVR()&&dialog.open)dialog.close();if(active&&!isVR()&&!dialog.open){positionPanel();unlock();dialog.showModal();}
 const inWaiting=head.x>1.3&&head.x<7.5&&head.z>4.15&&head.z<10.6;
 if(visit?.currentStage==='waiting'&&!active){const called=advanceWaiting(visit,dt,inWaiting),remaining=Math.ceil(20-(visit.waitSeconds||0));if(remaining!==waitDisplay){waitDisplay=remaining;saveVisit(storage,visit);document.getElementById('journeyStep').hidden=false;document.getElementById('journeyStep').textContent=called?'Your turn · Enter the consultation room.':inWaiting?`Please wait in the waiting area · ${remaining} seconds`:`Go to the waiting area · ${remaining} seconds remaining`;if(inWaiting)path.visible=false;}
 if(called&&isVR()){onVisit?.(visit);if(voiceOn){callingDoctor=true;speakText('The doctor is ready to see you. Please enter the consultation room.',{role:'Receptionist'}).finally(()=>{callingDoctor=false;});}}else if(called){onVisit?.(visit);active=true;mode='done';positionPanel();buildDOM();if(!isVR()){unlock();dialog.showModal();}run([['Receptionist','The doctor is ready to see you. Please enter the consultation room.']],()=>{closeUI();if(!isVR())startPC();});}}
 updateWall(inWaiting);
 const inConsult=head.x>1.3&&head.x<7.5&&head.z>-.9&&head.z<3.9;if(!inConsult)doctorArmed=true;
 const consultSeat=getSeat();if(visit?.currentStage==='consultation'&&inConsult&&!active&&seatedForConsultation(consultSeat)){if(consultSeat!==lastConsultSeat){seatPending=true;seatDelay=0;}if(seatPending)startSeatedConversation();}else if(!seatedForConsultation(consultSeat))seatDelay=0;lastConsultSeat=consultSeat;
 if(!active&&inConsult&&doctorArmed&&visit?.currentStage==='consultation')openConsultation();


 },clearSession(){try{storage.removeItem(STORAGE_KEY);}catch{}visit=null;seatPending=false;seatDelay=0;consultationPage=0;waitDisplay=-1;doctorArmed=true;closeUI();path.visible=false;armed=true;}};
}
