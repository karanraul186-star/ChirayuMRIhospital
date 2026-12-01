import * as THREE from 'three';
import {drawTeachingSlice} from './brain-viewer.js?v=rectangular-panels-r12';
import {createBrainReport} from './brain-report.js?v=table-report-v7';
export const SCREEN_SIZE={width:2048,height:1152};
const states={Idle:'Ready',Inserting:'Positioning',Scanning:'Scanning',Withdrawing:'Returning',Complete:'Complete',Stopped:'Stopped',Emergency:'Emergency stopped'};
export function createMRIThreeScreens({renderer,getModel,actions,images,scene,camera,notify=()=>{},onReportInspect=()=>{},onReportWalk=()=>{}}){
 let lastVR=renderer.xr.isPresenting;let tab='Patient Details',axis='Axial',sliceIndex=10,sampleIndex=0,source='Sample MRI',imageZoom=1,summary=null,lastState='Idle',feedback=null,feedbackOpen=false,exploded={active:false,loading:false},explodedControls={},report=null,reportOpen=false;
 const slice=document.createElement('canvas'),captures=new Map();
 const surfaces=Array.from({length:3},(_,index)=>{
  const canvas=document.createElement('canvas');canvas.width=2048;canvas.height=1152;
  const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;texture.minFilter=texture.magFilter=THREE.LinearFilter;texture.generateMipmaps=false;texture.anisotropy=Math.min(4,renderer.capabilities?.getMaxAnisotropy?.()||1);
  return {index,canvas,ctx:canvas.getContext('2d'),texture,material:new THREE.MeshBasicMaterial({map:texture,toneMapped:false}),regions:[],signature:''};
 });
 function invalidate(){surfaces.forEach(s=>s.signature='');}
 function closeReport(){const old=report;report=null;reportOpen=false;old?.close();invalidate();notify('3D Report closed.');}
 function openReport(){if(exploded.active||['Inserting','Scanning','Withdrawing'].includes(getModel().engine.state))return;
  if(reportOpen){closeReport();return;}reportOpen=true;tab='3D Report';
  notify('Loading 3D brain on the MRI-room table…');
  report=createBrainReport({scene,camera,renderer,onChange:invalidate,getCase:()=>getModel().visit||{},onInspect:onReportInspect,onWalk:onReportWalk,onClose:()=>{report=null;reportOpen=false;tab='Patient Details';invalidate();}});invalidate();draw();
 }
 function changeTab(t){if(t!=='3D Report')closeReport();tab=t;invalidate();draw();}
 function draw(){if(lastVR!==renderer.xr.isPresenting){lastVR=renderer.xr.isPresenting;invalidate();}const m=getModel(),e=m.engine,v=m.visit||{};
  if(e.state==='Complete'&&lastState!=='Complete'){summary={patient:v.name||'Not registered',age:v.age??'Not provided',duration:35,completedAt:new Date().toLocaleString()};tab='Scan Report';}
  if(e.state==='Inserting'&&lastState!=='Inserting'){summary=null;feedback=null;feedbackOpen=false;closeReport();}
  if(['Inserting','Scanning','Withdrawing'].includes(e.state)&&reportOpen)closeReport();lastState=e.state;
  for(const s of surfaces){
   const sig=s.index===1?JSON.stringify(exploded):JSON.stringify([e.state,Math.floor(e.percentage),Math.ceil(e.remaining),m.page,m.prep,m.briefing,m.safetyHold,m.subtitle,m.message,m.muted,m.voiceOn,m.volume,v,tab,axis,sliceIndex,sampleIndex,imageZoom,source,feedbackOpen,feedback,reportOpen,report?.state.loading,report?.state.error,exploded.active]);
   if(sig===s.signature)continue;s.signature=sig;s.regions=[];
   const c=s.ctx,vr=renderer.xr.isPresenting;
   const box=(x,y,w,h,fill='#0E3448')=>{c.fillStyle=fill;c.fillRect(x,y,w,h);c.strokeStyle='#28586B';c.lineWidth=3;c.strokeRect(x,y,w,h);};
   const text=(t,x,y,size=64,color='#F5F9FC',max=1880)=>{c.fillStyle=color;c.font=`600 ${size}px Arial, sans-serif`;c.fillText(String(t),x,y,max);};
   const wrap=(t,x,y,w=1880,size=50,line=65)=>{c.font=`600 ${size}px Arial, sans-serif`;let row='';for(const word of String(t).split(' ')){if(row&&c.measureText(row+word).width>w){text(row,x,y,size,'#F5F9FC',w);row='';y+=line;}row+=word+' ';}text(row,x,y,size,'#F5F9FC',w);return y+line;};
   const button=(id,label,x,y,w,h,action,disabled=false,color='#164D65')=>{box(x,y,w,h,disabled?'#263E4A':color);if(renderer.xr.isPresenting){const size=46,lines=[];c.font=`600 ${size}px Arial, sans-serif`;let row='';for(const word of String(label).split(' ')){if(row&&c.measureText(row+' '+word).width>w-40){lines.push(row);row=word;}else row+=(row?' ':'')+word;}if(row)lines.push(row);const lineHeight=50;lines.forEach((line,i)=>text(line,x+20,y+h/2+16+(i-(lines.length-1)/2)*lineHeight,size,disabled?'#C6D5DF':'#FFFFFF',w-40));}else text(label,x+24,y+h/2+22,60,disabled?'#9FB3BF':'#F5F9FC',w-48);s.regions.push({id,x,y,w,h,action,disabled,screenId:s.index});};
   c.fillStyle='#092331';c.fillRect(0,0,2048,1152);c.strokeStyle='#00D9FF';c.lineWidth=6;c.strokeRect(4,4,2040,1144);
   text('CHIRAYU HOSPITAL',60,90,66,'#00D9FF');
   if(s.index===0){
    text('MRI SCAN CONTROL',60,172,68);text(states[e.state],1450,160,52,e.state==='Emergency'?'#FF6B82':'#64E1BC',520);
    text(Math.floor(e.percentage)+'%',60,vr?255:295,vr?80:105,'#00D9FF');text(Math.ceil(e.remaining)+' seconds remaining',600,vr?247:278,58);
    box(60,vr?280:330,1928,25,'#264F63');c.fillStyle='#00D9FF';c.fillRect(60,vr?280:330,1928*e.percentage/100,25);
    text(exploded.active?'Exploded view active — scan paused':m.briefing?'Pre-scan communication':'Stage: '+states[e.state],60,vr?350:427,56);
    if(!exploded.active&&m.page==='prepare'){
     let y=vr?412:490;for(const line of m.bodyLines.slice(0,2))y=wrap(line,60,y,1928,46,56);
     m.options.slice(0,2).forEach(([label,action,disabled],i)=>button('prepare-'+i,label,60,(vr?700:670)+i*76,1928,66,action,disabled));
    }else{
     wrap(m.message||m.subtitle||'Complete preparation, then select Start Scan.',60,505,1928,54,68);
     text('Safety: '+(m.prep.safety?'complete':'pending')+'     Hearing protection: '+(m.prep.hearing?'fitted':'pending'),60,690,48);
    }
    m.controls.slice(0,3).forEach(([label,action,disabled],i)=>button('control-'+i,label.toUpperCase(),60+i*650,vr?870:835,628,vr?90:110,action,disabled||exploded.active,['#10734E','#A24341','#BE183E'][i]));
    const opts=[['reset','Reset',actions.reset],['prepare','Preparation',()=>actions.prepare()],['mute',m.muted?'Unmute':'Mute',actions.mute],['voice',m.voiceOn?'Voice on':'Voice off',actions.voice],['skip','Skip line',actions.skip]];
    opts.forEach(([id,label,fn],i)=>button(id,label,60+i*390,984,368,92,fn,exploded.active));
    text('Educational simulation · 5 s entry / 25 s scan / 5 s return',60,1120,40,'#BBD6E3');
   }else if(s.index===1){
    text('MRI MACHINE',60,190,74);text('EXPLODED VIEW',60,290,100,'#00D9FF');
    text(exploded.loading?'Loading MRI parts…':exploded.phase||'Ready',60,410,62);
    text((exploded.progress||0)+'%',60,520,90,'#00D9FF');
    box(350,475,1638,35,'#264F63');c.fillStyle='#00D9FF';c.fillRect(350,475,1638*(exploded.progress||0)/100,35);
    button('exploded','Explode MRI',60,600,944,140,()=>explodedControls.explode?.(),exploded.loading||exploded.active,'#086C7C');
    button('reassemble','Reassemble MRI',1044,600,944,140,()=>explodedControls.reassemble?.(),exploded.loading||!exploded.complete||exploded.running);
    button('animation-pause',exploded.paused?'Resume':'Pause',60,790,944,140,()=>explodedControls.pause?.(),!exploded.running);
    button('animation-reset','Reset',1044,790,944,140,()=>explodedControls.reset?.(),!exploded.active||exploded.loading);
    wrap('25 seconds each way. Select numbered parts after opening finishes.',60,1020,1880,50,60);
   }else{
    text(reportOpen?'3D REPORT · MODELED ANATOMY':'PATIENT INFORMATION',60,178,70,'#00D9FF');
    if(reportOpen){
     wrap(report?.state.loading?'Loading 3D brain…':report?.state.loaded?'The 3D brain is on the MRI-room table. Approach the table to inspect anatomy and use the scanning frame.':report?.state.error||'Preparing 3D brain…',60,300,1880,62,82);
     text('Patient: '+(v.name||'Not registered'),60,530,62);text('Educational mesh cutaway · Not patient MRI data',60,630,58);
     const controls=[['rotate-left','Rotate left',()=>report.rotate(-.3,0)],['rotate-right','Rotate right',()=>report.rotate(.3,0)],['zoom-in','Zoom +',()=>report?.zoom(1.1)],['zoom-out','Zoom −',()=>report?.zoom(1/1.1)]];
     controls.forEach(([id,label,fn],i)=>button(id,label,60+i*485,775,465,110,fn));
     button('close-report','Close 3D Report',60,960,1928,110,()=>changeTab('Patient Details'));
    }else if(tab==='Brain MRI Images'||tab==='Scan Report'){
     ['Axial','Sagittal','Coronal'].forEach((a,i)=>button('axis-'+a,a,60+i*380,220,360,85,()=>{axis=a;if(a!=='Axial')source='Schematic';invalidate();}));
     const real=source==='Sample MRI'&&axis==='Axial',im=real?images[sampleIndex]:drawTeachingSlice(slice,axis,sliceIndex);
     box(60,330,780,450,'#000');c.save();c.beginPath();c.rect(60,330,780,450);c.clip();if(!real||(im?.complete&&im.naturalWidth)){const size=440*imageZoom;c.drawImage(im,450-size/2,555-size/2,size,size);}c.restore();
     text(real?'Reference T1 image':'Synthetic '+axis+' slice',60,832,46,'#BBD6E3',780);
     text('SCAN SUMMARY',900,355,60,'#00D9FF');text(v.name||'Not registered',900,440,64,'#F5F9FC',1050);
     text('Brain MRI · '+states[e.state],900,525,60,'#F5F9FC',1050);text('Duration: 35 seconds',900,610,54);
     wrap('Educational reference only. No diagnostic finding is generated.',900,690,1040,50,65);
     if(feedbackOpen){['Comfortable','Neutral','Uncomfortable'].forEach((rating,i)=>button('feedback-'+i,rating,900,380+i*115,1080,96,()=>{feedback=rating;invalidate();}));}
     button('finish',v.currentStage==='journey_complete'?'Journey completed':feedbackOpen?'Submit feedback':'Finish journey',900,790,1080,85,()=>{if(feedbackOpen){actions.finish(feedback);feedbackOpen=false;}else feedbackOpen=true;invalidate();},e.state!=='Complete'||v.currentStage==='journey_complete');
     [['slice-prev','Previous',()=>{if(real)sampleIndex=(sampleIndex+1)%2;else sliceIndex=Math.max(0,sliceIndex-1);} ],['slice-next','Next',()=>{if(real)sampleIndex=(sampleIndex+1)%2;else sliceIndex=Math.min(20,sliceIndex+1);} ],['slice-zoom','Zoom',()=>imageZoom=imageZoom>=2?1:imageZoom+.25]].forEach(([id,label,fn],i)=>button(id,label,60+i*265,870,245,80,()=>{fn();invalidate();}));
     button('image-source',source,1230,220,750,85,()=>{source=source==='Sample MRI'?'Schematic':'Sample MRI';invalidate();},axis!=='Axial');
     button('patient-back','Patient information',60,1000,900,100,()=>changeTab('Patient Details'));
     button('view-3d',reportOpen?'Close 3D Report':'View 3D Report',1000,1000,980,100,openReport,exploded.active||['Inserting','Scanning','Withdrawing'].includes(e.state),'#006BA9');
     text(real?'511KeV · CC BY-SA 4.0':'Synthetic teaching illustration',60,1132,32,'#BBD6E3');
    }else{
     const data=[['Name',v.name||'Not registered'],['Patient ID',v.patientId||v.id||'Not assigned'],['Age',v.age??'Not provided'],['Exam','Brain MRI'],['Status',states[e.state]],['Completed',summary?.completedAt||'Not yet complete']];
     data.forEach(([label,value],i)=>{const x=i%2?1060:60,y=290+Math.floor(i/2)*185;text(label.toUpperCase(),x,y,42,'#BBD6E3',900);text(value,x,y+78,66,'#F5F9FC',900);});
     wrap('Patient details update from registration. Click View 3D Report to display your scan on the MRI room table.',60,860,1880,52,66);
     button('view-3d',reportOpen?'Close 3D Report':'View 3D Report',60,1000,850,100,openReport,exploded.active||['Inserting','Scanning','Withdrawing'].includes(e.state),'#006BA9');
     button('images','MRI Images',950,1000,490,100,()=>changeTab('Brain MRI Images'));
     button('summary','Scan Report',1480,1000,500,100,()=>changeTab('Scan Report'));
    }
   }
   s.texture.needsUpdate=true;
  }
 }
 function hit(uv){if(!uv)return null;const s=surfaces[uv.screenId??0];if(!s)return null;const x=uv.x*2048,y=(1-uv.y)*1152;return s.regions.find(r=>x>=r.x&&x<=r.x+r.w&&y>=r.y&&y<=r.y+r.h)||null;}
 function down(uv,owner='pc'){const r=hit(uv);captures.delete(owner);if(r&&!r.disabled)captures.set(owner,{id:r.id,screenId:r.screenId});return !!r;}
 function up(uv,owner='pc'){const was=captures.get(owner),r=hit(uv);captures.delete(owner);if(was&&r&&!r.disabled&&was.id===r.id&&was.screenId===r.screenId){r.action();draw();return true;}return false;}
 draw();return {surfaces,canvas:surfaces[0].canvas,texture:surfaces[0].texture,material:surfaces[0].material,draw,update:draw,invalidate,hit,down,up,click(uv){down(uv);return up(uv);},move:hit,hover:hit,wheel:()=>false,cancel(){captures.clear();},setFocused(){},changeTab,getRegions:()=>surfaces.flatMap(s=>s.regions),bindExploded(controls){explodedControls=controls;},setExplodedState(value){exploded=value;if(value.active&&reportOpen)closeReport();draw();},closeReport,openReport,get reportOpen(){return reportOpen;},get report(){return report;},get tab(){return tab;},get summary(){return summary;},get imageState(){return {axis,sliceIndex,sampleIndex,source,imageZoom};}};
}
