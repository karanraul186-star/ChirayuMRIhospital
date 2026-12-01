import * as THREE from './vendor/three.module.js';

export const UI_COLORS={background:'#101D2B',accent:'#00C9C0',text:'#F5FAFC',muted:'#E8F0F5',surface:'#102E40',border:'#265064'};
export const UI_WIDTH=1600, UI_TEXTURE_HEIGHT=1536;
export const CHARACTER_UI_CONFIG={
 reception:{names:['Object_5001','Object_6'],gap:.35,width:1.4,offset:[0,0,0],reserveHeight:1.08},
 doctor:{pattern:/^Consulting_Doctor_/,gap:.35,width:1.4,offset:[0,0,0],reserveHeight:.85}
};

export function wrappedLines(ctx,text,width,size=44){
 ctx.font=`600 ${size}px Arial, sans-serif`;const lines=[];
 for(const para of String(text).split('\n')){let line='';for(const word of para.split(/\s+/)){if(!word)continue;const next=line?line+' '+word:word;if(ctx.measureText(next).width<=width){line=next;continue;}if(line){lines.push(line);line='';}let chunk='';for(const ch of word){if(ctx.measureText(chunk+ch).width>width&&chunk){lines.push(chunk);chunk='';}chunk+=ch;}line=chunk;}lines.push(line);}
 return lines;
}
function rounded(ctx,x,y,w,h,r=20){ctx.beginPath();ctx.roundRect(x,y,w,h,r);}
export function paintCharacterUI(ctx,state){
 const C=UI_COLORS,W=UI_WIDTH,P=48,regions=[];let commands=[];
 const rect=(x,y,w,h,color,r=18,stroke=null)=>commands.push(()=>{rounded(ctx,x,y,w,h,r);ctx.fillStyle=color;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=3;ctx.stroke();}});
 const text=(value,x,y,size=44,color=C.text,weight=600)=>commands.push(()=>{ctx.font=`${weight} ${size}px Arial, sans-serif`;ctx.fillStyle=color;ctx.textAlign='left';ctx.textBaseline='alphabetic';ctx.fillText(value,x,y);});
 const lines=(value,x,y,w,size=44,color=C.text)=>{const a=wrappedLines(ctx,value,w,size);a.forEach((line,i)=>text(line,x,y+i*(size*1.28),size,color));return y+(a.length-1)*size*1.28+size*.5;};
 const button=(id,label,x,y,w,h=84,disabled=false,primary=false)=>{const hover=state.hoverIds?.has(id),pressed=state.pressed===id;
 rect(x,y,w,h,disabled?'#17313F':pressed?'#86EEE8':hover?'#216274':primary?C.accent:C.surface,16,hover||primary?C.accent:C.border);
 const size=40;const ls=wrappedLines(ctx,label,w-36,size);if(ls.length>2)throw Error('UI button label exceeds two lines: '+id);
 ls.forEach((s,i)=>{ctx.font=`600 ${size}px Arial`;text(s,x+(w-ctx.measureText(s).width)/2,y+h/2+size*.34+(i-(ls.length-1)/2)*46,size,disabled?'#8EA9B5':primary||pressed?C.background:C.text,600);});
 regions.push({id,x,y,w,h,disabled});
 };
 const isForm=['appointment','registration'].includes(state.mode),doctor=['consultation','prescription','invitation'].includes(state.mode);
 text('✚  CHIRAYU HOSPITAL',P,88,52,C.accent,700);button('close','Close',1332,34,220,76);
 const titles={choice:'Reception · Welcome',registration:'Patient registration',appointment:'Appointment verification',consultation:'Doctor consultation',invitation:'Doctor consultation',done:'Registration complete',prescription:'Brain MRI prescription'};
 text(titles[state.mode]||'Your visit',P,164,58,C.text,700);
 if(state.mode==='consultation'){
 text(`Step ${state.page+1} of 4`,1210,164,40,C.accent,600);
 for(let i=0;i<4;i++)rect(P+i*382,194,360,8,i<=state.page?C.accent:C.border,4);
 }
 // Text entry shares the form's world anchor, so it cannot be placed behind
 // furniture or on the other side of the receptionist.
 if(isForm&&state.field){
  const label={name:'Patient name',age:'Age',contact:'Phone number'}[state.field];
  text(label,P,234,40,C.accent,700);
  let value=state.values[state.field]||'Select keys below';
  ctx.font='600 46px Arial';
  while(ctx.measureText(value).width>W-P*2-40&&value.length)value=value.slice(1);
  rect(P,260,W-P*2,90,C.surface,16,C.accent);
  text(value,P+20,320,46);
  let y=382;
  const rows=state.field==='name'?['QWERTYUIOP','ASDFGHJKL','ZXCVBNM']:['1234567890'];
  for(const row of rows){
   const keyWidth=140,gap=12,start=(W-(row.length*(keyWidth+gap)-gap))/2;
   [...row].forEach((ch,i)=>button('key:'+ch,ch,start+i*(keyWidth+gap),y,keyWidth,88));
   y+=108;
  }
  const controls=state.field==='name'?[['SPACE','Space'],['DELETE','Delete'],['CLEAR','Clear']]:[['DELETE','Delete'],['CLEAR','Clear']];
  const w=(1504-(controls.length-1)*16)/controls.length;
  controls.forEach(([key,label],i)=>button('key:'+key,label,P+i*(w+16),y,w,88));y+=112;
  const order=state.mode==='registration'?['name','age','contact']:['name','contact'];
  const next=order[order.indexOf(state.field)+1];
  button('key:DONE','Back to form',P,y,620,88);
  button('key:NEXT',next?'Next: '+{age:'age',contact:'phone number'}[next]:'Review details',692,y,860,88,false,true);y+=124;
  text('Use the controller trigger to select each key.',P,y,32,C.muted);y+=32;
  ctx.clearRect(0,0,W,UI_TEXTURE_HEIGHT);rounded(ctx,2,2,W-4,y-4,28);
  ctx.fillStyle=C.background;ctx.fill();ctx.strokeStyle=C.accent;ctx.lineWidth=3;ctx.stroke();commands.forEach(fn=>fn());
  return {height:y,mainHeight:y,keyboardTop:0,regions};
 }
 let y=state.mode==='consultation'?240:214;
 const role=state.speaker|| (doctor?'Doctor':'Receptionist');text(role.toUpperCase(),P,y+30,32,C.accent,700);y+=84;
 y=lines(state.subtitle||'Select an option to continue.',P,y,W-P*2,46)+24;
 if(isForm){
 const fields=state.mode==='registration'?[['name','Patient name',1504],['contact','Phone number',1120],['age','Age',360]]:[['name','Patient name',1504],['contact','Phone number',1504]];
 for(let i=0;i<fields.length;i++){
 const [key,label,w]=fields[i];const x=key==='age'?1192:P;const top=key==='age'?y-142:y;
 text(label,x,top+28,34,C.muted,600);
 let val=state.values[key]||'Select to type';ctx.font='500 44px Arial';while(ctx.measureText(val).width>w-60&&val.length)val=val.slice(1);
 button('field:'+key,(state.field===key?'› ':'')+val,x,top+44,w,80,state.busy,false);
 if(key!=='age')y+=142;
 }
 if(state.error){y=lines(state.error,P,y+36,1504,38,'#FFBAC0')+20;}
 button('back','Back',P,y,300,88,state.busy);
 button('submit',state.mode==='appointment'?'Verify appointment':'Register patient',372,y,1180,88,state.busy,true);y+=112;
 }else if(state.mode==='choice'){
 button('appointment','I have an appointment',P,y,1504,88,state.busy);y+=108;
 button('registration','Register as a new patient',P,y,1504,88,state.busy,true);y+=112;
 }else if(state.mode==='consultation'){
 button('continue',state.page===3?'Receive prescription':'Continue consultation',P,y,1504,88,state.busy,true);y+=112;
 }else if(state.mode==='invitation'){
 y=lines('Select SIT HERE on a consultation chair to begin.',P,y+40,1504,42)+20;
 }else if(state.mode==='prescription'){
 y=lines('Brain MRI · Proceed to the MRI department for safety screening.',P,y+40,1504,42)+20;
 button('close','Go to MRI department',P,y,1504,88,false,true);y+=112;
 }else if(state.mode==='done'){
 button('close',state.stage==='consultation'?'Go to consultation room':'Continue to waiting area',P,y,1504,88,state.busy,true);y+=112;
 }
 const speaking=state.speaking??state.busy;
 button('voice',state.voiceOn?'Voice on':'Voice off',P,y,360,76);button('speech',speaking?'Continue without voice':'Replay line',432,y,1120,76,!speaking&&!state.subtitle);y+=106;
 text(isForm?'Fictional details only · This visit stays in your browser tab.':doctor?'BRAIN MRI · EDUCATIONAL SIMULATION':'PATIENT SERVICES · RECEPTION',P,y,30,C.muted);y+=30;
 const mainHeight=y;let keyboardTop=0;
 const height=Math.ceil(y);
 if(height>UI_TEXTURE_HEIGHT)throw Error('Character UI exceeds texture height: '+height);
 ctx.clearRect(0,0,W,UI_TEXTURE_HEIGHT);rounded(ctx,2,2,W-4,mainHeight-4,28);ctx.fillStyle=C.background;ctx.fill();ctx.strokeStyle=C.accent;ctx.lineWidth=3;ctx.stroke();commands.forEach(fn=>fn());
 return {height,mainHeight,keyboardTop,regions};
}

export function characterBounds(hospital,kind){
 const config=CHARACTER_UI_CONFIG[kind],box=new THREE.Box3();let root=null;
 hospital.updateWorldMatrix(true,true);hospital.traverse(o=>{if(o.isMesh&&(config.names?.includes(o.name)||config.pattern?.test(o.name))){box.union(new THREE.Box3().setFromObject(o));root ||= o;}});
 if(!root)return null;return {box,root,config};
}
export function placeCharacterPanel({character,eye,width,height,boxes=[],heightOffset=-.06,minBottom=.70,sidePenalty=2}){
 const {box,root,config}=character,centre=box.getCenter(new THREE.Vector3()),up=new THREE.Vector3(0,1,0);
 const toward=eye.clone().sub(centre);toward.y=0;if(toward.lengthSq()<.01)toward.set(0,0,1);toward.normalize();
 const viewRight=new THREE.Vector3().crossVectors(up,toward).normalize();
 // Character-local axes identify the two sides; sign is selected from the visitor's perspective.
 const q=root.getWorldQuaternion(new THREE.Quaternion()),localRight=new THREE.Vector3(1,0,0).applyQuaternion(q);localRight.y=0;localRight.normalize();
 if(localRight.dot(viewRight)<0)localRight.negate();if(localRight.dot(viewRight)<.65)localRight.copy(viewRight);
 const localOffset=new THREE.Vector3(...config.offset).applyQuaternion(q);
 const half=(Math.abs(viewRight.x)*(box.max.x-box.min.x)+Math.abs(viewRight.z)*(box.max.z-box.min.z))/2;
 const candidates=[];const clearance=.04;const characterClearance=box.clone().expandByScalar(.12);const nearby=boxes.filter(b=>Math.min(b.distanceToPoint(centre),b.distanceToPoint(eye))<4);const expanded=nearby.map(b=>b.clone().expandByScalar(clearance));
 for(const side of [1,-1])for(const gap of [config.gap,.45,.30,.15])for(const front of [0,.3,.6,.9,1.2,1.5,1.8,2.1])for(const lift of [0,.15,.30,.45,-.12]){
 const p=centre.clone().addScaledVector(localRight,side*(half+width/2+gap)).addScaledVector(toward,front).add(localOffset);
 p.y=Math.max(minBottom+height/2,Math.min(eye.y+heightOffset+lift,2.6-height/2));
 const normal=eye.clone().sub(p);normal.y=0;normal.normalize();const right=new THREE.Vector3().crossVectors(up,normal);
 const extent=new THREE.Vector3(Math.abs(right.x)*width/2+.025,height/2,Math.abs(right.z)*width/2+.025);
 const bounds=new THREE.Box3(p.clone().sub(extent),p.clone().add(extent));
 if(bounds.intersectsBox(characterClearance)||expanded.some(b=>bounds.intersectsBox(b)))continue;
 // Check sight lines to all corners, not just the panel centre.
 let hidden=false;for(const sx of [-.48,0,.48])for(const sy of [-.48,0,.48]){const point=p.clone().addScaledVector(right,sx*width).addScaledVector(up,sy*height);const delta=point.clone().sub(eye),dist=delta.length();const ray=new THREE.Ray(eye,delta.normalize());if(nearby.some(b=>{if(b.containsPoint(eye))return false;const hit=ray.intersectBox(b,new THREE.Vector3());return hit&&hit.distanceTo(eye)<dist-.06;})){hidden=true;break;}}
 if(hidden)continue;
 // Keep the panel out of the face silhouette from the actual viewer's eye.
 const a=centre.clone().sub(eye),b=p.clone().sub(eye);a.y=b.y=0;const angle=a.angleTo(b);if(angle<Math.atan((width/2+.20)/Math.max(.5,b.length())))continue;
 const distance=eye.distanceTo(p),distancePenalty=distance<1.2?(1.2-distance)*8:distance>1.6?(distance-1.6)*8:0;
 candidates.push({position:p,normal,bounds,distance,side,score:distancePenalty+(side===-1?sidePenalty:0)+front*.12+Math.abs(gap-.35)+Math.abs(lift)});
 }
 candidates.sort((a,b)=>a.score-b.score);return candidates[0]||null;
}

export function placeCharacterInterface(options,withKeyboard=false){
 const first=placeCharacterPanel(options);if(!first||!withKeyboard)return {panel:first,keyboard:null};
 let fallback=null;
 for(const heightOffset of [-.06,.06,.18,.30]){
  const panel=heightOffset===-.06?first:placeCharacterPanel({...options,heightOffset});if(!panel)continue;
  const keyboard=placeCharacterPanel({...options,width:1.4,height:.46,boxes:[...options.boxes,panel.bounds],heightOffset:-.48,minBottom:.45,sidePenalty:12});
  if(keyboard&&keyboard.side===panel.side)return {panel,keyboard};
  if(!fallback&&keyboard)fallback={panel,keyboard};
 }
 return fallback||{panel:first,keyboard:null};
}
