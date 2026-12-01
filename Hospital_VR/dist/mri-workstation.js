import * as THREE from 'three';
import {drawTeachingSlice} from './brain-viewer.js?v=rectangular-panels-r12';
export const MRI_UI_SIZE={width:2048,height:1152};
const labels={Idle:'Idle',Inserting:'Positioning',Scanning:'Scanning',Withdrawing:'Returning',Complete:'Completed',Stopped:'Stopped',Emergency:'Emergency stopped'};
export function createMRIWorkstation({renderer,getModel,actions,images}){
 const canvas=document.createElement('canvas');canvas.width=3072;canvas.height=1728;const ctx=canvas.getContext('2d');ctx.scale(1.5,1.5);
 const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;texture.generateMipmaps=false;texture.minFilter=THREE.LinearFilter;texture.magFilter=THREE.LinearFilter;texture.anisotropy=Math.min(4,renderer.capabilities?.getMaxAnisotropy?.()||1);
 const slice=document.createElement('canvas');let tab='Live Scan',axis='Axial',sliceIndex=10,sampleIndex=0,imageZoom=1,source='Sample MRI',lastSignature='',hover=null,pressed=null,drag=null,regions=[],focus=false,scanSummary=null,lastState='Idle',feedbackOpen=false,feedback=null;
 const material=new THREE.MeshBasicMaterial({map:texture,toneMapped:false});
 const inside=(r,x,y)=>x>=r.x&&x<=r.x+r.w&&y>=r.y&&y<=r.y+r.h;
 function round(x,y,w,h,r=16,fill='#102d41',stroke=null){ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=2;ctx.stroke();}}
 function text(t,x,y,size=28,color='#F5F9FC',max=1400){size=Math.max(36,Math.round(size*1.22));ctx.font=`600 ${size}px Arial, sans-serif`;ctx.fillStyle=color;ctx.fillText(String(t),x,y,max);}
 function wrap(t,x,y,max=650,size=27,line=37){line=Math.max(line,Math.max(36,Math.round(size*1.22))+6);ctx.font=`600 ${Math.max(36,Math.round(size*1.22))}px Arial, sans-serif`;let out='';for(const word of String(t).split(' ')){if(ctx.measureText(out+word).width>max){text(out,x,y,size,'#F5F9FC',max);out='';y+=line;}out+=word+' ';}text(out,x,y,size,'#F5F9FC',max);return y+line;}
 function button(id,label,x,y,w,h,action,{disabled=false,color='#19475d',active=false}={}){const over=hover===id,down=pressed===id;round(x,y+5,w,h,12,'#030e19');round(x,y+(down?4:0),w,h,12,disabled?'#253e4c':down?'#246d8a':over?'#28627a':color,active||over?'#65eaff':'#2e5365');text(label,x+18,y+h/2+13,id.startsWith('control-')?36:30,disabled?'#B7CBD5':'#f1fbff',w-36);regions.push({id,x,y,w,h,action,disabled});}
 function dirty(){lastSignature='';}
 function changeTab(t){tab=t;hover=null;pressed=null;drag=null;dirty();draw();}
 function detail(label,value,x,y,width=640){text(label.toUpperCase(),x,y,22,'#C4DEE8',width);text(value,x,y+39,32,'#F5F9FC',width);}
 function draw(){const m=getModel(),e=m.engine,v=m.visit||{};if((e.state==='Inserting'&&lastState!=='Inserting')||(scanSummary&&scanSummary.patient!==(v.name||'Not registered'))){scanSummary=null;feedbackOpen=false;feedback=null;}if(e.state==='Complete'&&lastState!=='Complete'){scanSummary={patient:v.name||'Not registered',age:v.age??'Not provided',patientId:v.patientId||v.id||'Not assigned',completedAt:new Date().toLocaleString(),duration:35};tab='Scan Report';}lastState=e.state;
 const sig=JSON.stringify([tab,axis,sliceIndex,sampleIndex,imageZoom,source,hover,pressed,focus,feedbackOpen,feedback,e.state,Math.floor(e.percentage),Math.ceil(e.remaining),e.state==='Emergency'?Math.round(e.offset*100):null,m.subtitle,m.message,m.prep,m.page,m.briefing,m.voiceOn,m.muted,m.volume,v.name,v.age,v.patientId,v.currentStage,m.safetyHold]);if(lastSignature===sig)return;lastSignature=sig;
 regions=[];const emergency=e.state==='Emergency',accent=emergency?'#ff5878':'#00D9FF';ctx.fillStyle='#061826';ctx.fillRect(0,0,2048,1152);round(16,16,2016,1120,22,'#081e2e',emergency?'#ff5878':'#2b596d');
 text('CHIRAYU HOSPITAL',40,65,34,'#00D9FF');text('BRAIN MRI MONITOR',40,104,28,'#C4DEE8');round(1080,35,370,66,22,emergency?'#641c34':'#123e40');text(labels[e.state],1100,78,29,emergency?'#ffd6de':'#6df0ba',330);
 const tabs=['Live Scan','Patient Details','Brain MRI Images','Scan Report','Machine Status'];tabs.forEach((t,i)=>button('tab-'+t,({'Patient Details':'Patient','Brain MRI Images':'MRI Images','Machine Status':'Machine'})[t]||t,40+i*286,134,276,62,()=>changeTab(t),{active:tab===t}));
 detail('Patient',v.name||'Not registered',50,236,550);detail('Age',v.age??'Not provided',660,236,260);if(tab!=='Brain MRI Images'&&tab!=='Scan Report')detail('Exam','Brain MRI',1050,236,380);
 if(tab==='Live Scan'){
  round(35,308,1430,655,18,'#102c40');
  text('SCAN PROGRESS',65,365,36,accent);
  text(Math.floor(e.percentage)+'%',65,475,96,accent);
  text(Math.ceil(e.remaining)+' seconds remaining',650,450,40,'#F5F9FC',750);
  round(65,500,1370,22,10,'#25485b');if(e.percentage>0)round(65,500,1370*e.percentage/100,22,10,accent);
  text('Stage: '+(m.briefing?'Pre-scan communication':labels[e.state]),65,579,38,'#F5F9FC',1350);
  if(m.page==='prepare'){
   let y=633;for(const line of m.bodyLines.slice(0,2))y=wrap(line,65,y,1360,30,42);
   m.options.slice(0,2).forEach(([label,action,disabled],i)=>button('prepare-'+i,label,65,810+i*72,1370,62,action,{disabled}));
  }else{
   text('Table: '+tableStatus(e),65,665,36,'#F5F9FC',1340);
   detail('Safety screening',m.prep.safety?'Completed':'Pending',65,760,620);
   detail('Hearing protection',m.prep.hearing?'Fitted':'Pending',790,760,620);
   text('Blue scanning light: '+(e.effectOn?'ON':'OFF'),65,911,34,e.effectOn?accent:'#d5e5ee');
  }
 }else if(tab==='Patient Details'){
  round(35,308,1430,655);detail('Registered name',v.name||'Not registered',65,365);detail('Patient ID',v.patientId||v.id||'Not assigned',790,365);detail('Age',v.age??'Not provided',65,490);detail('Registration',v.registrationStatus?'Complete':v.appointmentVerificationStatus?'Appointment verified':'Pending',790,490);detail('Scan type','Brain MRI',65,615);detail('Exam status',labels[e.state],790,615);detail('MRI safety',m.prep.safety?'Completed (simulation)':'Pending',65,740);detail('Journey stage',v.currentStage||'Reception',790,740);wrap('Patient details come from this session’s registration. No patient ID is invented when none was recorded.',65,890,1300,26);
 }else if(tab==='Brain MRI Images'||tab==='Scan Report'){
  // One TV-native review surface: image viewer and examination summary together.
  text('SCENE 10 · BRAIN MRI EXAMINATION SUMMARY & VIEWER',50,333,27,accent);
  ['Axial','Sagittal','Coronal'].forEach((a,i)=>button('axis-'+a,a,50+i*210,351,200,54,()=>{axis=a;imageZoom=1;if(a!=='Axial')source='Schematic';dirty();},{active:axis===a,color:axis===a?'#007c66':'#123d50'}));
  const real=source==='Sample MRI'&&axis==='Axial',im=real?images[sampleIndex]:drawTeachingSlice(slice,axis,sliceIndex);
  round(50,420,620,350,0,'#000','#166079');
  ctx.save();ctx.beginPath();ctx.rect(52,422,616,346);ctx.clip();if(!real||(im?.complete&&im.naturalWidth)){const size=340*imageZoom;ctx.drawImage(im,360-size/2,595-size/2,size,size);}ctx.restore();
  text(real?`T1 axial ${sampleIndex+1}/2 · 511KeV · CC BY-SA 4.0`:`${axis} teaching slice · ${sliceIndex+1} of 21`,50,799,23,'#9bcddd',620);
  button('slice-prev','Previous Image',50,820,300,55,()=>{if(real)sampleIndex=(sampleIndex+1)%2;else sliceIndex=Math.max(0,sliceIndex-1);dirty();},{color:'#076968'});
  button('slice-next','Next Image',370,820,300,55,()=>{if(real)sampleIndex=(sampleIndex+1)%2;else sliceIndex=Math.min(20,sliceIndex+1);dirty();},{color:'#076968'});
  button('slice-zoom','Zoom View',50,891,300,55,()=>{imageZoom=Math.min(2,imageZoom+.25);dirty();},{color:'#076968'});
  button('slice-reset','Reset View',370,891,300,55,()=>{imageZoom=1;sliceIndex=10;dirty();},{color:'#076968'});
  round(700,351,750,419,0,'#071b29','#166079');
  if(feedbackOpen&&scanSummary){
   text('YOUR SIMULATION EXPERIENCE',725,390,27,accent,700);
   wrap('How comfortable did you feel during this educational MRI journey?',725,440,680,27,34);
   ['Comfortable','Neutral','Uncomfortable'].forEach((rating,i)=>button('feedback-'+i,rating,725,520+i*70,700,58,()=>{feedback=rating;dirty();},{active:feedback===rating}));
   text('Optional feedback · Stored in this session only',725,751,23,'#9bcddd',700);
  }else{
   text('MRI EXAMINATION SUMMARY',725,390,28,accent,700);
   text('Patient name: '+(v.name||'Not registered'),725,432,27,'#F5F9FC',700);
   text('Patient ID: '+(v.patientId||v.id||'Not assigned'),725,471,26,'#F5F9FC',700);
   text('Scan type: Brain MRI · Educational study',725,510,26,'#F5F9FC',700);
   text('Simulation: '+labels[e.state]+' ('+Math.floor(e.percentage)+'%)',725,549,26,scanSummary?'#55e3b9':accent,700);
   text(scanSummary?'Total simulation time: 35 seconds':'Complete cycle: 35 seconds',725,588,26,'#F5F9FC',700);
   text('Entry 5 s · Scan 25 s · Return 5 s',725,625,24,'#9bcddd',700);
   wrap('Reference images only, not this patient’s scan. A radiologist interprets real MRI scans.',725,670,680,24,30);
  }
  button('finish',m.visit?.currentStage==='journey_complete'?'Journey completed':feedbackOpen?'Submit & Complete Journey':'Feedback & Complete Journey',700,820,750,55,()=>{if(feedbackOpen){actions.finish(feedback);feedbackOpen=false;}else feedbackOpen=true;dirty();},{disabled:!scanSummary||e.state!=='Complete'||m.visit?.currentStage==='journey_complete',color:'#008163'});
  button('back-monitor','Back to MRI Scanner Monitor',700,891,750,55,()=>changeTab('Live Scan'),{color:'#104d66'});
  button('image-source',source,1080,230,370,54,()=>{source=source==='Schematic'&&axis==='Axial'?'Sample MRI':'Schematic';dirty();},{disabled:axis!=='Axial'});
 }else{
  round(35,308,1430,655);detail('MRI system',labels[e.state],65,365);detail('Table movement',tableStatus(e),790,365);detail('Scanner illumination',e.effectOn?'Blue · active':'Off',65,490);detail('Audio',m.muted?'Muted':e.state==='Scanning'?'Scanning sound':'Standby',790,490);detail('Safety screening',m.prep.safety?'Completed (simulation)':'Pending',65,615);detail('Hearing protection',m.prep.hearing?'Fitted':'Pending',790,615);detail('Remaining machine cycle',Math.ceil(e.remaining)+' seconds',65,740);detail('Emergency interlock',emergency?'Latched · Reset required':'Released',790,740);text('Entry 5 s   →   Scan 25 s   →   Return 5 s',65,907,32,accent);
 }
 round(35,985,1430,137,18,emergency?'#431d30':'#0e3446',emergency?'#ff5878':'#276174');text(emergency?'EMERGENCY STOP · RESET REQUIRED':'TECHNOLOGIST COMMUNICATION',55,1023,24,accent);wrap(m.subtitle||'Please complete preparation. Remain still while the table positions you for the scan.',55,1067,1370,27,33);
 round(1510,35,500,1087,18,'#0b2638','#2b596d');
 text('SCAN CONTROLS',1540,90,32,accent,440);
 m.controls.slice(0,3).forEach(([label,action,disabled],i)=>button('control-'+i,label.toUpperCase(),1535,140+i*110,450,90,action,{disabled,color:i===0?'#12664f':i===1?'#896019':'#a52143',active:i===0&&e.active||i===2&&emergency}));
 button('reset','Reset',1535,480,450,70,actions.reset);
 button('prepare','Preparation',1535,570,450,70,()=>{actions.prepare();changeTab('Live Scan');});
 button('voice',m.voiceOn?'Voice ON':'Voice OFF',1535,660,215,70,actions.voice);
 button('skip','Skip line',1770,660,215,70,actions.skip);
 button('mute',m.muted?'Unmute':'Mute',1535,750,450,70,actions.mute);
 button('volume-down','Vol −',1535,840,215,70,()=>actions.volume(-.1));
 button('volume-up','Vol +',1770,840,215,70,()=>actions.volume(.1));
 wrap(m.message||'Educational use. Reference images only.',1540,970,435,26,40);texture.needsUpdate=true;
 }
 function tableStatus(e){return e.state==='Inserting'?'Moving into scanner':e.state==='Scanning'?'Stationary inside scanner':e.state==='Withdrawing'?'Controlled return':e.state==='Emergency'?'Held at '+Math.round(e.offset*100)+'%':'Home position';}
 function point(uv){return uv?{x:uv.x*MRI_UI_SIZE.width,y:(1-uv.y)*MRI_UI_SIZE.height}:null;}
 function hit(uv){const p=point(uv);return p?regions.find(r=>inside(r,p.x,p.y)):null;}
 function hoverAt(uv){const r=hit(uv),id=r?.id||null;if(hover!==id){hover=id;dirty();}return r;}
 function down(uv,owner='pc'){const r=hoverAt(uv);if(!r)return false;pressed=r.disabled?null:r.id;dirty();return true;}
 function move(uv,owner='pc'){hoverAt(uv);}
 function up(uv,owner='pc'){if(drag&&drag.owner!==owner)return false;const was=pressed,r=hit(uv);const consumed=!!was||!!drag;drag=null;pressed=null;if(r&&!r.disabled&&r.id===was)r.action();dirty();draw();return consumed;}
 function click(uv){down(uv);return up(uv);}
 function wheel(){return false;}
 function cancel(){drag=null;pressed=null;hover=null;dirty();}
 function update(){draw();}
 return {canvas,texture,material,draw,update,invalidate:dirty,hover:hoverAt,down,move,up,click,wheel,cancel,hit,changeTab,getRegions:()=>regions,setFocused(v){focus=v;dirty();},get tab(){return tab;},get summary(){return scanSummary;},get imageState(){return {axis,sliceIndex,sampleIndex,source,imageZoom};}};
}
