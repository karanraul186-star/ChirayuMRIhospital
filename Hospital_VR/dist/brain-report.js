import * as T from 'three';
import {GLTFLoader} from './vendor/addons/loaders/GLTFLoader.js';
import {AXES} from './brain-section.js';
import {drawTeachingSlice} from './brain-viewer.js';

export const BRAIN_SCALE={default:.85,min:.6,max:1.05};
export const REPORT_POSITION=new T.Vector3(7.304,1.684,-6.81);
export const REPORT_ROTATION=new T.Euler(0,0,0);
export const CATEGORY_NAMES=['Cerebral cortex','White matter','Ventricles','Hippocampus','Basal ganglia','Thalamus / diencephalon','Cerebellum','Brainstem'];
const DESCRIPTIONS=[
 'The folded outer layer supports perception, thought, language, and voluntary movement.',
 'Nerve fibre tracts (including the corpus callosum) connect cortical regions and cerebral hemispheres.',
 'Fluid-filled spaces that produce, circulate, and resorb cerebrospinal fluid (CSF).',
 'Essential limbic structure for forming, consolidating, and recalling declarative memories.',
 'Deep nuclear complex (caudate, putamen, globus pallidus) regulating movement and habit learning.',
 'Central sensory relay station modulating consciousness, sensory pathways, and arousal.',
 'Infratentorial structure coordinating motor precision, balance, and procedural timing.',
 'Vital autonomic stem regulating respiration, cardiac rhythm, blood pressure, and cranial nerves.'
];

export const ANATOMY_DETAILS={
 'Frontal_lobe':{
  name:'Frontal Lobe',
  category:0,
  func:'Executive planning, voluntary motor control, working memory, and language expression (Broca area).',
  location:'Anterior cranial fossa, anterior to the central sulcus.',
  role:'Organizes goal-directed behaviors, motor execution, and social-emotional restraint.',
  conditions:'Frontotemporal dementia, executive dysfunction, expressive aphasia, traumatic brain injury.'
 },
 'Temporal_lobe':{
  name:'Temporal Lobe',
  category:0,
  func:'Auditory perception, receptive language comprehension (Wernicke area), and semantic visual memory.',
  location:'Middle cranial fossa, inferior to the lateral (Sylvian) fissure.',
  role:'Processes acoustic frequencies and integrates visual object recognition with memory.',
  conditions:'Temporal lobe epilepsy, Wernicke aphasia, semantic dementia, auditory agnosia.'
 },
 'Parietal_lobe':{
  name:'Parietal Lobe',
  category:0,
  func:'Somatosensory perception, spatial awareness, sensory integration, and mathematical cognition.',
  location:'Between the central sulcus and parieto-occipital sulcus.',
  role:'Integrates somatosensory inputs into an egocentric spatial map for motor guidance.',
  conditions:'Sensory hemineglect, Gerstmann syndrome, tactile agnosia, apraxia.'
 },
 'Occipital_lobe':{
  name:'Occipital Lobe',
  category:0,
  func:'Primary and secondary visual reception, color interpretation, motion analysis, and form recognition.',
  location:'Posterior cranial fossa, superior to the tentorium cerebelli.',
  role:'Processes retinotopic signals from the optic radiations into dorsal and ventral visual streams.',
  conditions:'Cortical visual impairment, visual agnosia, visual field quadrantanopia/hemianopia.'
 },
 'Hippocampus':{
  name:'Hippocampus',
  category:3,
  func:'Formation and consolidation of episodic memory, spatial navigation, and relational learning.',
  location:'Medial temporal lobe, within the floor of the inferior horn of lateral ventricle.',
  role:'Converts short-term conscious representations into permanent neocortical memory networks.',
  conditions:'Alzheimer disease (early neurofibrillary degeneration), temporal epilepsy, anterograde amnesia.'
 },
 'Basolateral_complex':{
  name:'Amygdala (Basolateral Complex)',
  category:3,
  func:'Threat assessment, emotional valence assignment, fear conditioning, and autonomic arousal.',
  location:'Anteromedial temporal lobe, immediately rostral to the hippocampus.',
  role:'Modulates autonomic fight-or-flight reactions via projections to the hypothalamus.',
  conditions:'Post-traumatic stress disorder (PTSD), panic disorder, Urbach-Wiethe disease.'
 },
 'Caudate_nucleus':{
  name:'Caudate Nucleus',
  category:4,
  func:'Goal-directed motor planning, procedural learning, cognitive flexibility, and reward response.',
  location:'Deep basal ganglia, forming the lateral wall of the lateral ventricle anterior horn.',
  role:'Acts as part of the striatum in frontostriatal loops to select and filter motor programs.',
  conditions:'Huntington disease, obsessive-compulsive disorder (OCD), Tourette syndrome.'
 },
 'Putamen':{
  name:'Putamen',
  category:4,
  func:'Motor pattern initiation, procedural skill learning, and reinforcement of fluent movements.',
  location:'Lateral part of the lentiform nucleus, lateral to the globus pallidus.',
  role:'Facilitates desired motor acts while inhibiting competing antagonistic muscle groups.',
  conditions:'Parkinsonian rigidity, Wilson disease, dystonia, putaminal hypertensive hemorrhage.'
 },
 'Globus_pallidus':{
  name:'Globus Pallidus',
  category:4,
  func:'Primary inhibitory output of the basal ganglia to the ventral anterior and lateral thalamus.',
  location:'Medial component of the lentiform nucleus, between the putamen and internal capsule.',
  role:'Maintains smooth tonic suppression of spontaneous unwanted cortical motor discharge.',
  conditions:'Parkinsonian tremor, generalized dystonia, carbon monoxide poisoning selective necrosis.'
 },
 'Substantia_nigra':{
  name:'Substantia Nigra',
  category:4,
  func:'Dopamine synthesis, movement facilitation, reward anticipation, and motor fluency.',
  location:'Midbrain tegmentum, immediately dorsal to the cerebral peduncles.',
  role:'Supplies dopamine via the nigrostriatal tract to disinhibit the direct motor pathway.',
  conditions:'Parkinson disease (loss of dopaminergic neurons in pars compacta).'
 },
 'Thalam':{
  name:'Thalamus',
  category:5,
  func:'Sensory relay gating, cortical synchrony, alertness, attention, and motor feedback circuits.',
  location:'Diencephalon, forming the superolateral walls of the third ventricle.',
  role:'Relays and filters sensory data (visual, acoustic, somatosensory) en route to the cortex.',
  conditions:'Thalamic pain syndrome (Dejerine-Roussy), coma, central sensory deficits.'
 },
 'Cerebellum':{
  name:'Cerebellum',
  category:6,
  func:'Coordination of voluntary movement, balance maintenance, gaze stabilization, and motor learning.',
  location:'Infratentorial space in the posterior cranial fossa.',
  role:'Calculates error vectors between motor intention and executed movements for smooth synergy.',
  conditions:'Cerebellar ataxia, dysmetria, intention tremor, medulloblastoma.'
 },
 'Brainstem':{
  name:'Brainstem',
  category:7,
  func:'Cardiorespiratory autonomic regulation, reticular activating system, and cranial nerve nuclei.',
  location:'Between diencephalon and spinal cord (Midbrain, Pons, and Medulla Oblongata).',
  role:'Drives automated breathing, heart rate, vascular tone, pupil reflexes, and wakefulness.',
  conditions:'Brainstem stroke, locked-in syndrome, central hypoventilation, brain death.'
 },
 'Ventric':{
  name:'Ventricular System',
  category:2,
  func:'Production, buoyancy, and drainage of cerebrospinal fluid; glymphatic waste clearance.',
  location:'Lateral ventricles (telencephalon), Third ventricle (diencephalon), Fourth ventricle (hindbrain).',
  role:'Choroid plexus secretes ~500 mL CSF daily, providing hydromechanical shock absorption.',
  conditions:'Hydrocephalus (communicating / obstructive), normal pressure hydrocephalus (NPH).'
 },
 'White_Matter':{
  name:'Corpus Callosum & White Matter Tracts',
  category:1,
  func:'Myelinated interhemispheric axonal transmission and projection fiber connectivity.',
  location:'Broad commissural tract crossing the longitudinal cerebral fissure.',
  role:'Synchronizes cortical cognitive, sensory, and motor representations across hemispheres.',
  conditions:'Corpus callosum agenesis, multiple sclerosis demyelinating lesions, split-brain syndrome.'
 }
};

const COLORS=['#E8F4FF','#E8F4FF','#E8F4FF','#E8F4FF','#E8F4FF','#E8F4FF','#E8F4FF','#E8F4FF'];

export function anatomyCategory(o){
 let n='';for(let p=o;p;p=p.parent)n+=' '+p.name;
 return /Hippocampus/i.test(n)?3:/Ventricle|Ventricular/i.test(n)?2:/Basal_Ganglia|Caudate|Putamen|pallidus/i.test(n)?4:/White_Matter|Corpus_callosum|Nerve/i.test(n)?1:/Diencephalon|Thalam/i.test(n)?5:/Cerebellum/i.test(n)?6:/Brainstem/i.test(n)?7:0;
}

function getStructureDetails(name, category){
 for(const [pattern,info] of Object.entries(ANATOMY_DETAILS)){
  if(new RegExp(pattern,'i').test(name))return info;
 }
 return {
  name:name.replaceAll('_',' '),
  category,
  func:DESCRIPTIONS[category]||'Provides essential neural circuitry and connectivity.',
  location:'Intracranial brain parenchyma.',
  role:'Supports cognitive, sensory, or autonomic processing.',
  conditions:'Neurological or structural disorders affecting this region.'
 };
}

function disposeTree(root){
 const g=new Set(),m=new Set(),tex=new Set();
 root.traverse(o=>{
  if(o.geometry)g.add(o.geometry);
  for(const x of o.material?(Array.isArray(o.material)?o.material:[o.material]):[]){
   m.add(x);for(const v of Object.values(x))if(v?.isTexture)tex.add(v);
  }
 });
 g.forEach(x=>x.dispose());m.forEach(x=>x.dispose());tex.forEach(x=>x.dispose());
 root.removeFromParent();
}

function panel(w,h){
 const canvas=document.createElement('canvas');canvas.width=2048;canvas.height=1024;
 const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;
 texture.minFilter=texture.magFilter=T.LinearFilter;texture.generateMipmaps=false;
 const mesh=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:texture,toneMapped:false,side:T.DoubleSide}));
 return {mesh,canvas,ctx:canvas.getContext('2d'),texture};
}

function wrap(c,s,x,y,width,size=58){
 c.font=`600 ${size}px Arial, sans-serif`;let line='';
 for(const word of String(s).split(' ')){
  if(c.measureText(line+word).width>width&&line){c.fillText(line,x,y);y+=size*1.25;line='';}
  line+=word+' ';
 }
 c.fillText(line,x,y);return y+size*1.25;
}

export function createBrainReport({scene,camera,renderer,getCase=()=>({}),onClose=()=>{},onInspect=()=>{},onWalk=()=>{},onChange=()=>{},loadModel=()=>new GLTFLoader().loadAsync('./assets/brain-anatomy.glb'),makeWorker=()=>new Worker(new URL('./brain-section-worker.js',import.meta.url),{type:'module'})}){
 const root=new T.Group();root.name='MRI_Educational_Brain_Report';
 const tableObj=scene.getObjectByName('MRI_Corner_Table');
 if(tableObj){
  tableObj.updateMatrixWorld(true);
  const tb=new T.Box3().setFromObject(tableObj);
  root.position.set((tb.min.x+tb.max.x)/2,tb.max.y+.58,tb.min.z+.82);
  root.rotation.set(0,-Math.PI/2,0);
 }else{
  root.position.copy(REPORT_POSITION);
  root.rotation.copy(REPORT_ROTATION);
 }
 scene.add(root);

 const pivot=new T.Group();pivot.scale.setScalar(BRAIN_SCALE.default);root.add(pivot);
 const sourceHolder=new T.Group();pivot.add(sourceHolder);sourceHolder.visible=false;
 const plane=new T.Plane(),ray=new T.Raycaster(),normal=new T.Vector3(),worldPoint=new T.Vector3(),cameraPos=new T.Vector3();
 let lastPresentation=renderer.xr.isPresenting;let disposed=false,loaded=false,loading=true,error='',orientation='Coronal',offset=.6,rotateMode=false,labels=true,gridOn=true,selected=-1,dirty=true,revision=0,worker=null,pending=false,lastSlice=-Infinity,sliceId=0,lastRequest=-1,drag=null,pcFocused=false,originalClipping=renderer.localClippingEnabled;
 const parts=[],batches=[],captures=new Map();let source=null;
 renderer.localClippingEnabled=true;

 // New features state
 let isHeld=false,isResting=true,transparencyOn=false,sliceFrozen=false,uiVisible=true,frameGrabbed=null;
 const tableRestPos=new T.Vector3(0,-.55,.28);

 const gridPoints=[];for(let x=-.75;x<=.751;x+=.15){gridPoints.push(x,-.75,0,x,.75,0,-.75,x,0,.75,x,0);}
 const grid=new T.LineSegments(new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(gridPoints,3)),new T.LineBasicMaterial({color:'#E8F4FF',transparent:true,opacity:.22}));grid.position.z=-.35;root.add(grid);

 // Realistic Black Rectangular Scanning Frame with Cyan Illumination & Glass
 const frame=new T.Group();frame.name='Brain_Scanning_Frame';pivot.add(frame);
 const handles=[];
 const frameMat=new T.MeshStandardMaterial({color:'#111820',roughness:.65,metalness:.8});
 for(const [x,y,w,h] of [[0,.68,1.39,.035],[0,-.68,1.39,.035],[-.68,0,.035,1.36],[.68,0,.035,1.36]]){
  const bar=new T.Mesh(new T.BoxGeometry(w,h,.035),frameMat);bar.position.set(x,y,0);frame.add(bar);handles.push(bar);
 }
 // Handles with grip texture and cyan accent lines
 for(const x of [-.73,.73]){
  const h=new T.Mesh(new T.BoxGeometry(.11,.24,.075),new T.MeshStandardMaterial({color:'#171D24',roughness:.75,metalness:.6}));
  h.position.x=x;frame.add(h);handles.push(h);
  const stripe=new T.Mesh(new T.BoxGeometry(.012,.22,.078),new T.MeshBasicMaterial({color:'#00D9FF'}));
  stripe.position.set(x+(x>0?.05:-.05),0,0);frame.add(stripe);
 }

 // Transparent Glass Scanning Surface with subtle cyan glow
 const glassMat=new T.MeshStandardMaterial({color:0x00d9ff,transparent:true,opacity:.15,roughness:.12,metalness:.2,depthWrite:false,side:T.DoubleSide});
 const glass=new T.Mesh(new T.PlaneGeometry(1.36,1.36),glassMat);
 glass.name='Scanning_Glass_Surface';frame.add(glass);

 // Glowing cyan border line loop
 const borderPts=[new T.Vector3(-.68,-.68,.02),new T.Vector3(.68,-.68,.02),new T.Vector3(.68,.68,.02),new T.Vector3(-.68,.68,.02),new T.Vector3(-.68,-.68,.02)];
 const borderGlow=new T.Line(new T.BufferGeometry().setFromPoints(borderPts),new T.LineBasicMaterial({color:'#00D9FF',transparent:true,opacity:.95}));
 frame.add(borderGlow);

 // Dynamic sweeping scan beam
 const scanBeam=new T.Mesh(new T.PlaneGeometry(1.36,.035),new T.MeshBasicMaterial({color:0x00d9ff,transparent:true,opacity:.75,side:T.DoubleSide,depthWrite:false}));
 frame.add(scanBeam);

 // Soft cyan illumination light
 const frameLight=new T.PointLight(0x00d9ff,1.6,1.4,2);frame.add(frameLight);

 // Instruction Badge ("Pick Up Scanning Frame")
 const badge=panel(1.1,.28);badge.mesh.position.set(0,.88,.05);badge.mesh.name='Scanning_Frame_Badge';frame.add(badge.mesh);
 function drawBadge(){
  const c=badge.ctx;c.clearRect(0,0,2048,1024);
  c.fillStyle='rgba(7,28,44,0.92)';
  c.beginPath();c.roundRect(100,200,1848,624,120);c.fill();
  c.strokeStyle='#00D9FF';c.lineWidth=12;c.stroke();
  c.fillStyle='#00D9FF';c.font='bold 110px Arial, sans-serif';c.textAlign='center';
  c.fillText('PICK UP SCANNING FRAME',1024,470);
  c.fillStyle='#F5F9FC';c.font='600 70px Arial, sans-serif';
  c.fillText('Grab or click to explore internal brain cross-sections',1024,630);
  badge.texture.needsUpdate=true;
 }
 drawBadge();

 const contours=new T.LineSegments(new T.BufferGeometry(),new T.LineBasicMaterial({color:'#E8F4FF',depthTest:true}));frame.add(contours);

 // Three Educational Displays
 const info=panel(1.4,.7);info.mesh.position.set(0,.88,0);root.add(info.mesh);
 const ui=panel(1.4,.7);ui.mesh.name='Brain_Report_Controls';ui.mesh.position.set(1.6,-.05,.15);root.add(ui.mesh);
 const regions=[];let controlSignature='';
 const slicePanel=panel(1.4,.7);slicePanel.mesh.position.set(1.6,.72,.13);root.add(slicePanel.mesh);
 const sliceRegions=[];
 const sliceCanvas=document.createElement('canvas');sliceCanvas.width=128;sliceCanvas.height=128;

 const leader=new T.Line(new T.BufferGeometry().setFromPoints([new T.Vector3(),new T.Vector3(0,.6,0)]),new T.LineBasicMaterial({color:'#00D9FF',linewidth:2}));
 root.add(leader);leader.visible=false;
 const highlight=new T.Box3Helper(new T.Box3(new T.Vector3(),new T.Vector3()),'#00D9FF');highlight.visible=false;pivot.add(highlight);
 const pickSphere=new T.Mesh(new T.SphereGeometry(.64,12,8),new T.MeshBasicMaterial({visible:false}));pivot.add(pickSphere);

 function changed(section=false){dirty=true;revision++;if(section){lastRequest=-1;contours.visible=false;}onChange();}
 function axes(){return AXES[orientation];}

 function refreshPlane(){
  pivot.updateWorldMatrix(true,true);
  const a=axes();
  normal.set(0,0,0).setComponent(a.axis,1);
  worldPoint.copy(normal).multiplyScalar(offset).applyMatrix4(pivot.matrixWorld);
  normal.transformDirection(pivot.matrixWorld);
  if(isResting){
   plane.set(new T.Vector3(0,1,0),1000);
   frame.position.copy(tableRestPos);
   frame.rotation.set(-Math.PI/2,0,0);
   badge.mesh.visible=true;
  }else{
   plane.setFromNormalAndCoplanarPoint(normal.clone().negate(),worldPoint);
   frame.position.set(0,0,0).setComponent(a.axis,offset);
   const u=new T.Vector3().setComponent(a.u,1),v=new T.Vector3().setComponent(a.v,1),n=new T.Vector3().crossVectors(u,v);
   frame.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(u,v,n));
   badge.mesh.visible=false;
  }
 }

 function setOffset(v,controller){
  isResting=false;badge.mesh.visible=false;
  const next=T.MathUtils.clamp(v,-.60,.60);
  if(next!==offset){
   const before=Math.round((offset+.6)/1.2*100);
   offset=next;contours.visible=false;refreshPlane();
   if(before!==Math.round((offset+.6)/1.2*100))changed();
   if(Math.abs(next)===.6)haptic(controller,.3);
  }
 }

 function setAxis(a){
  if(!AXES[a])return;captures.clear();isResting=false;orientation=a;offset=.6;badge.mesh.visible=false;
  contours.visible=false;refreshPlane();changed(true);
 }

 function toggleTransparency(){
  transparencyOn=!transparencyOn;
  batches.forEach(b=>{
   if(b.mesh?.material){
    b.mesh.material.transparent=transparencyOn;
    b.mesh.material.opacity=transparencyOn?.62:1.0;
    b.mesh.material.depthWrite=!transparencyOn;
    b.mesh.material.needsUpdate=true;
   }
  });
  changed();
 }

 function toggleFreeze(){sliceFrozen=!sliceFrozen;changed();}
 function cycleAxis(){setAxis(orientation==='Coronal'?'Axial':orientation==='Axial'?'Sagittal':'Coronal');}
 function returnFrame(){isResting=true;isHeld=false;frameGrabbed=null;offset=.6;badge.mesh.visible=true;refreshPlane();changed();}
 function pickUpFrame(){isResting=false;isHeld=true;badge.mesh.visible=false;offset=.6;refreshPlane();changed();}
 function toggleUI(){uiVisible=!uiVisible;info.mesh.visible=uiVisible&&labels;slicePanel.mesh.visible=uiVisible;ui.mesh.visible=uiVisible;changed();}

 function reset(){
  pivot.position.set(0,0,0);pivot.quaternion.identity();pivot.scale.setScalar(BRAIN_SCALE.default);
  captures.clear();drag=null;rotateMode=false;selected=-1;isResting=false;isHeld=false;sliceFrozen=false;
  setAxis('Coronal');refreshPlane();changed();
 }

 function rotate(x,y){pivot.rotation.y+=x;pivot.rotation.x=T.MathUtils.clamp(pivot.rotation.x+y,-Math.PI,Math.PI);refreshPlane();}
 function zoom(f){
  if(!Number.isFinite(f)||f<=0||captures.size)return;
  const next=T.MathUtils.clamp(pivot.scale.x*f,BRAIN_SCALE.min,BRAIN_SCALE.max);
  if(next===pivot.scale.x)return;
  pivot.scale.setScalar(next);refreshPlane();changed();
 }

 function walk(){captures.clear();drag=null;pcFocused=false;onWalk();}
 function haptic(c,strength=.18){c?.userData.source?.gamepad?.hapticActuators?.[0]?.pulse(strength,40)?.catch?.(()=>{});}

 function draw(){
  if(!dirty||disposed)return;dirty=false;

  // Screen 1: BRAIN MRI – EDUCATIONAL ANATOMY (Top Panel)
  let c=info.ctx;
  c.fillStyle='#071C2C';c.fillRect(0,0,2048,1024);
  c.strokeStyle='#00D9FF';c.lineWidth=6;c.strokeRect(4,4,2040,1016);
  c.fillStyle='#00D9FF';c.font='bold 68px Arial, sans-serif';
  c.fillText('BRAIN MRI – EDUCATIONAL ANATOMY',55,95);
  c.fillStyle='#12384A';c.fillRect(55,125,1938,6);

  c.fillStyle='#F5F9FC';c.font='600 48px Arial, sans-serif';
  const steps=[
   '1. Pick up the scanning frame from the table.',
   '2. Move the frame through the brain.',
   '3. Explore internal brain structures.',
   '4. Select a structure to learn about it.',
   '5. Compare the 3D anatomy with MRI slices.',
   '6. Return the frame to the table when finished.'
  ];
  steps.forEach((step,i)=>c.fillText(step,75,200+i*75));

  c.fillStyle='#12384A';c.fillRect(55,680,1938,4);
  c.fillStyle='#00D9FF';c.font='bold 44px Arial, sans-serif';
  c.fillText(`STATUS: ${isResting?'Resting on Examination Table':isHeld?'Active (Handheld Scanning)':'Slicing at '+Math.round((offset+.6)/1.2*100)+'%'}   ·   PLANE: ${orientation}   ·   SCALE: ${Math.round(pivot.scale.x/BRAIN_SCALE.default*100)}%`,55,750);
  c.fillStyle='#BCD6E4';c.font='40px Arial, sans-serif';
  c.fillText(`Case: ${getCase().patientId||getCase().name||'Educational Demo'} · Anatomically Spatially Registered`,55,830);
  c.fillStyle='#26C281';
  c.fillText(error||(loading?'Loading your anatomical GLB…':'Interactive WebXR Simulation Active · Quest 3S Controllers & PC Controls Supported'),55,910);
  info.texture.needsUpdate=true;

  // Screen 2: MRI SLICE VIEW (Top Right Panel)
  c=slicePanel.ctx;
  c.fillStyle='#071C2C';c.fillRect(0,0,2048,1024);
  c.strokeStyle='#00D9FF';c.lineWidth=6;c.strokeRect(4,4,2040,1016);
  c.fillStyle='#00D9FF';c.font='bold 64px Arial, sans-serif';
  c.fillText('MRI SLICE VIEW',55,90);

  sliceRegions.length=0;
  // Mode selection buttons on slice panel
  ['Axial','Coronal','Sagittal'].forEach((axisName,i)=>{
   const bx=700+i*380,by=30,bw=350,bh=75;
   c.fillStyle=orientation===axisName?'#086C7C':'#12384A';
   c.fillRect(bx,by,bw,bh);c.strokeStyle=orientation===axisName?'#00D9FF':'#264F63';c.lineWidth=3;c.strokeRect(bx,by,bw,bh);
   c.fillStyle='#F5F9FC';c.font='bold 42px Arial, sans-serif';c.fillText(axisName.toUpperCase(),bx+45,by+52);
   sliceRegions.push({x:bx,y:by,w:bw,h:bh,action:()=>setAxis(axisName)});
  });

  // Render 2D MRI slice box
  c.fillStyle='#000';c.fillRect(55,140,820,680);c.strokeStyle='#00D9FF';c.lineWidth=4;c.strokeRect(55,140,820,680);
  const sliceIdx=Math.round((offset+.6)/1.2*20);
  try{
   drawTeachingSlice(sliceCanvas,orientation,sliceIdx);
   c.drawImage(sliceCanvas,65,150,800,660);
  }catch{}

  // Vertical position indicator on MRI box
  const sliderY=150+(1-(offset+.6)/1.2)*640;
  c.fillStyle='#264F63';c.fillRect(840,150,25,660);
  c.fillStyle='#00D9FF';c.fillRect(835,sliderY-8,35,16);

  // Right details on slice panel
  c.fillStyle='#F5F9FC';c.font='bold 50px Arial, sans-serif';
  c.fillText(`${orientation.toUpperCase()} CROSS-SECTION`,920,200);
  c.fillStyle='#BCD6E4';c.font='42px Arial, sans-serif';
  c.fillText(`Normalized Position: ${(offset+.6)/1.2*100|0}% (Offset: ${offset.toFixed(2)} m)`,920,280);
  c.fillText(`T1 Fast Spin Echo Anatomical Slice · Slice ${sliceIdx}/20`,920,350);
  c.fillText(`Status: ${sliceFrozen?'[ FROZEN SLICE ]':'[ LIVE REAL-TIME SYNC ]'}`,920,420);

  // Slice navigation buttons
  const sliceOpts=[
   ['◀ PREVIOUS',()=>setOffset(offset-.06)],
   ['NEXT ▶',()=>setOffset(offset+.06)],
   [sliceFrozen?'RESUME LIVE':'FREEZE SLICE',toggleFreeze]
  ];
  sliceOpts.forEach(([label,action],i)=>{
   const bx=920+i*340,by=500,bw=320,bh=90;
   c.fillStyle='#164D65';c.fillRect(bx,by,bw,bh);c.strokeStyle='#00D9FF';c.lineWidth=3;c.strokeRect(bx,by,bw,bh);
   c.fillStyle='#F5F9FC';c.font='bold 40px Arial, sans-serif';c.fillText(label,bx+25,by+58);
   sliceRegions.push({x:bx,y:by,w:bw,h:bh,action});
  });

  c.fillStyle='#BCD6E4';c.font='36px Arial, sans-serif';
  c.fillText('Moving scanning frame continuously updates internal slice and contours.',920,660);
  c.fillText('Contours: Anatomical mesh boundary intersections at slicing plane.',920,720);
  slicePanel.texture.needsUpdate=true;

  // Screen 3: STRUCTURE INFORMATION & CONTROLS (Bottom Right Panel)
  const cs=[rotateMode,labels,gridOn,orientation,selected,transparencyOn,sliceFrozen,uiVisible].join(':');
  if(controlSignature!==cs){
   controlSignature=cs;
   c=ui.ctx;c.fillStyle='#071C2C';c.fillRect(0,0,2048,1024);
   c.strokeStyle='#00D9FF';c.lineWidth=6;c.strokeRect(4,4,2040,1016);
   regions.length=0;

   c.fillStyle='#00D9FF';c.font='bold 52px Arial, sans-serif';
   c.fillText('SCANNER CONTROLS',45,72);

   const options=[
    ['Axial',()=>setAxis('Axial')],
    ['Sagittal',()=>setAxis('Sagittal')],
    ['Coronal',()=>setAxis('Coronal')],
    [rotateMode?'Rotate: ON':'Rotate: OFF',()=>{rotateMode=!rotateMode;changed();}],
    [labels?'Hide labels':'Show labels',()=>{labels=!labels;changed();}],
    [gridOn?'Hide grid':'Show grid',()=>{gridOn=!gridOn;grid.visible=gridOn;changed();}],
    [transparencyOn?'Solid Brain':'Transparency',toggleTransparency],
    [sliceFrozen?'Live Sync':'Freeze Slice',toggleFreeze],
    ['Return Frame',returnFrame],
    ['Zoom +',()=>zoom(1.1)],
    ['Zoom −',()=>zoom(1/1.1)],
    ['Reset View',reset],
    [uiVisible?'Hide UI':'Show UI',toggleUI],
    ['Close Report',close],
    ['Walk / Look',walk]
   ];

   options.forEach(([text,action],i)=>{
    const x=40+(i%3)*660,y=110+Math.floor(i/3)*128,w=640,h=108;
    c.fillStyle='#164D65';c.fillRect(x,y,w,h);
    c.strokeStyle='#264F63';c.lineWidth=2;c.strokeRect(x,y,w,h);
    c.fillStyle='#F5F9FC';c.font='600 48px Arial, sans-serif';
    c.fillText(text,x+24,y+68,w-48);
    regions.push({x,y,w,h,action});
   });

   // Structure Information section at lower panel
   c.fillStyle='#12384A';c.fillRect(40,750,1968,4);
   c.fillStyle='#00D9FF';c.font='bold 42px Arial, sans-serif';
   c.fillText('STRUCTURE INFORMATION',45,790);

   const struct=selected>=0?getStructureDetails(parts[selected].name,parts[selected].category):null;
   if(struct){
    c.fillStyle='#26C281';c.font='bold 38px Arial, sans-serif';
    c.fillText(struct.name.toUpperCase(),540,790);
    c.fillStyle='#F5F9FC';c.font='32px Arial, sans-serif';
    c.fillText(`Function: ${struct.func}`,45,835,1940);
    c.fillText(`Location: ${struct.location}  ·  Clinical Role: ${struct.role}`,45,875,1940);
    c.fillText(`Related Conditions: ${struct.conditions}`,45,915,1940);
   }else{
    c.fillStyle='#BCD6E4';c.font='34px Arial, sans-serif';
    c.fillText('Select any brain structure or move scanning frame through the model to inspect anatomy.',45,845);
    c.fillText('Pick up frame to reveal internal structures · 3D cyan leader line identifies selected region.',45,895);
   }

   c.fillStyle='#BCD6E4';c.font='30px Arial, sans-serif';
   c.fillText('PC: WASD moves · Tab: walk/look · Click frame: pick up · R: return frame',45,980,1940);
   ui.texture.needsUpdate=true;
  }

  info.mesh.visible=uiVisible&&labels;
  slicePanel.mesh.visible=uiVisible;
  ui.mesh.visible=uiVisible;
  leader.visible=uiVisible&&labels&&selected>=0;
  highlight.visible=selected>=0;
  if(selected>=0)highlight.box.copy(parts[selected].bounds);
  if(selected>=0){
   const pos=parts[selected].center.clone().applyMatrix4(pivot.matrixWorld);
   root.worldToLocal(pos);
   leader.geometry.setFromPoints([pos,info.mesh.position.clone().add(new T.Vector3(0,-.35,0))]);
  }
 }

 function requestSlice(now){
  if(sliceFrozen)return;
  const key=orientation+':'+offset.toFixed(4);
  if(!worker||pending||now-lastSlice<.15||lastRequest===key)return;
  lastSlice=now;pending=true;lastRequest=key;
  worker.postMessage({orientation,offset,id:++sliceId});
 }

 function receiveSlice(data){
  pending=false;
  if(disposed||data.orientation!==orientation)return;
  const {segments,names}=data;
  const pos=new Float32Array(segments.length/5*6);
  for(let i=0,j=0;i<segments.length;i+=5,j+=6){
   const [x,y,x2,y2]=segments.subarray(i,i+4);
   pos.set([x,y,.003,x2,y2,.003],j);
  }
  contours.geometry.dispose();
  contours.geometry=new T.BufferGeometry().setAttribute('position',new T.BufferAttribute(pos,3));
  contours.visible=!isResting&&Math.abs(data.offset-offset)<.002;
  if(!names.includes(selected)&&names.length){
   selected=names.find(n=>parts[n].category!==0)??names[0];
   changed();
  }
 }

 function hitRay(r){
  if(disposed||loading||!pivot.visible)return null;
  root.updateWorldMatrix(true,true);
  const interactables=[ui.mesh,slicePanel.mesh,...handles,pickSphere,glass,badge.mesh];
  const hit=r.intersectObjects(interactables,false)[0];
  if(!hit)return null;
  hit.kind=hit.object===ui.mesh?'ui':hit.object===slicePanel.mesh?'slice':handles.includes(hit.object)||hit.object===glass||hit.object===badge.mesh?'frame':'brain';
  hit.object.userData.label=hit.kind==='frame'?(isResting?'Pick Up Scanning Frame':isHeld?'Release Frame':'Grab Scanning Frame'):hit.kind==='brain'?'Inspect Brain':hit.kind==='slice'?'MRI Slice Controls':'Brain Controls';
  hit.object.userData.action=()=>{
   if(hit.kind==='ui')activateUI(hit);
   else if(hit.kind==='slice')activateSlice(hit);
   else if(hit.kind==='frame'){
    if(isResting)pickUpFrame();
    else if(isHeld)isHeld=false;
    else pickUpFrame();
    pcFocused=true;onInspect();
   }else{
    pcFocused=true;onInspect();
   }
  };
  return hit;
 }

 function activateUI(h){
  if(h?.kind!=='ui')return false;
  const x=h.uv.x*2048,y=(1-h.uv.y)*1024;
  regions.find(r=>x>=r.x&&x<=r.x+r.w&&y>=r.y&&y<=r.y+r.h)?.action();
  return true;
 }

 function activateSlice(h){
  if(h?.kind!=='slice')return false;
  const x=h.uv.x*2048,y=(1-h.uv.y)*1024;
  sliceRegions.find(r=>x>=r.x&&x<=r.x+r.w&&y>=r.y&&y<=r.y+r.h)?.action();
  return true;
 }

 function selectAnatomy(r){
  sourceHolder.updateWorldMatrix(true,true);
  const hits=r.intersectObjects(parts.map(p=>p.object),false);
  const h=hits.find(h=>plane.distanceToPoint(h.point)>=0);
  if(h){selected=parts.findIndex(p=>p.object===h.object);changed();}
 }

 function axisCoordinate(r){
  const p=worldPoint.clone(),n=normal.clone(),a=r.ray.direction,b=r.ray.origin.clone().sub(p),dot=a.dot(n),den=1-dot*dot;
  if(den<.03)return null;
  return (b.dot(n)-b.dot(a)*dot)/den/pivot.scale.x+offset;
 }

 function begin(r,owner,kind,controller){
  const h=hitRay(r);if(!h)return false;
  if(h.kind==='ui'){captures.set(owner,{kind:'ui',hit:h});return true;}
  if(h.kind==='slice'){captures.set(owner,{kind:'slice',hit:h});return true;}
  if(kind==='grip'&&h.kind!=='brain'&&h.kind!=='frame')return false;
  const type=kind==='grip'?(h.kind==='frame'?'frame':'brain'):h.kind==='frame'?'frame':'select';
  captures.set(owner,{
   kind:type,start:axisCoordinate(r),offset,origin:r.ray.origin.clone(),axis:normal.clone(),
   scale:pivot.scale.x,quaternion:pivot.quaternion.clone(),
   controllerQuaternion:controller?.getWorldQuaternion(new T.Quaternion()),controller
  });
  haptic(controller);
  if(type==='select')selectAnatomy(r);
  return true;
 }

 function end(r,owner){
  const cap=captures.get(owner);if(!cap)return false;captures.delete(owner);
  if(cap.kind==='ui'){
   const h=hitRay(r);
   if(h?.kind==='ui'){
    const region=h=>regions.findIndex(v=>h.uv.x*2048>=v.x&&h.uv.x*2048<=v.x+v.w&&(1-h.uv.y)*1024>=v.y&&(1-h.uv.y)*1024<=v.y+v.h);
    if(region(h)===region(cap.hit))activateUI(h);
   }
  }else if(cap.kind==='slice'){
   const h=hitRay(r);if(h?.kind==='slice')activateSlice(h);
  }
  return true;
 }

 function controllerRay(c){
  c.updateWorldMatrix(true,false);
  ray.set(new T.Vector3().setFromMatrixPosition(c.matrixWorld),new T.Vector3(0,0,-1).transformDirection(c.matrixWorld));
  ray.far=4;return ray;
 }

 function controllerStart(c,grip=false){return begin(controllerRay(c),c.uuid+(grip?'g':''),grip?'grip':'trigger',c);}
 function controllerEnd(c,grip=false){return end(controllerRay(c),c.uuid+(grip?'g':''));}

 function controllerUpdate(c,dt){
  if(disposed||loading)return false;
  const r=controllerRay(c),cap=captures.get(c.uuid)||captures.get(c.uuid+'g'),h=cap?null:hitRay(r);
  if(cap?.kind==='frame'){
   setOffset(cap.offset+r.ray.origin.clone().sub(cap.origin).dot(cap.axis)/cap.scale,c);
  }else if(cap?.kind==='brain'){
   const current=c.getWorldQuaternion(new T.Quaternion()),delta=current.multiply(cap.controllerQuaternion.clone().invert());
   pivot.quaternion.copy(delta.multiply(cap.quaternion));refreshPlane();
  }
  camera.getWorldPosition(cameraPos);
  const near=cameraPos.distanceTo(root.position)<3.5;
  const axes=c.userData.source?.gamepad?.axes;
  const y=axes?.[3]??axes?.[1]??0;
  if(near&&(cap||h)){if(Math.abs(y)>.2)zoom(Math.exp(-y*dt*.6));}
  return !!(cap||h);
 }

 function mouseRay(e){
  const b=renderer.domElement.getBoundingClientRect();
  camera.updateWorldMatrix(true,false);
  ray.setFromCamera(new T.Vector2((e.clientX-b.left)/b.width*2-1,1-(e.clientY-b.top)/b.height*2),camera);
  return ray;
 }

 function pointerDown(e){
  if(!pcFocused)return false;
  const r=mouseRay(e),h=hitRay(r);
  if(e.button===0&&h?.kind==='ui'){
   begin(r,'pc','trigger');drag={type:'ui'};
  }else if(e.button===0&&h?.kind==='slice'){
   begin(r,'pc','trigger');drag={type:'slice'};
  }else if(e.button===0&&h?.kind==='frame'){
   begin(r,'pc','trigger');drag={type:'frame',y:e.clientY,offset};
  }else{
   if(e.button===0)selectAnatomy(r);
   drag={type:e.button===0&&rotateMode?'rotate':'select',x:e.clientX,y:e.clientY};
  }
  return true;
 }

 function pointerMove(e){
  if(!drag)return;
  const r=mouseRay(e),cap=captures.get('pc');
  if(drag.type==='frame'&&cap){
   const v=axisCoordinate(r);
   if(v!==null&&cap.start!==null)setOffset(cap.offset+v-cap.start);
   else setOffset(drag.offset+(drag.y-e.clientY)*.003);
  }else if(drag.type==='rotate'){
   rotate((e.clientX-drag.x)*.008,(e.clientY-drag.y)*.008);
   drag.x=e.clientX;drag.y=e.clientY;
  }
 }

 function pointerUp(e){
  if(!pcFocused)return false;
  end(mouseRay(e),'pc');drag=null;return true;
 }

 function key(e){
  if(!pcFocused)return false;
  const action={
   Digit1:()=>setAxis('Axial'),
   Digit2:()=>setAxis('Sagittal'),
   Digit3:()=>setAxis('Coronal'),
   KeyT:toggleTransparency,
   KeyF:toggleFreeze,
   KeyR:()=>{returnFrame();reset();},
   Tab:walk,
   KeyH:()=>{labels=!labels;changed();},
   Escape:close
  }[e.code];
  if(!action)return false;
  if(!e.repeat)action();return true;
 }

 function close(){
  if(disposed)return;disposed=true;
  worker?.terminate();captures.clear();drag=null;pcFocused=false;
  disposeTree(root);renderer.localClippingEnabled=originalClipping;onClose();
 }

 const ready=loadModel().then(g=>{
  if(disposed){disposeTree(g.scene);return;}
  source=g.scene;source.updateMatrixWorld(true);
  const box=new T.Box3().setFromObject(source),center=box.getCenter(new T.Vector3()),scale=1.1/Math.max(...box.getSize(new T.Vector3()).toArray());
  const normalize=new T.Matrix4().makeScale(scale,scale,scale).multiply(new T.Matrix4().makeTranslation(-center.x,-center.y,-center.z));
  const grouped=new Map();
  source.traverse(o=>{
   if(!o.isMesh)return;
   const category=anatomyCategory(o),geometry=o.geometry.clone().applyMatrix4(normalize.clone().multiply(o.matrixWorld));
   const bounds=new T.Box3().setFromBufferAttribute(geometry.attributes.position);
   parts.push({object:o,name:o.name,category,bounds,center:bounds.getCenter(new T.Vector3()),geometry});
   const key=category+':'+o.material.uuid;
   if(!grouped.has(key))grouped.set(key,{category,sourceMaterial:o.material,geometries:[]});
   grouped.get(key).geometries.push(geometry);
  });
  sourceHolder.add(source);source.position.copy(center).multiplyScalar(-scale);source.scale.setScalar(scale);source.updateMatrixWorld(true);
  for(const b of grouped.values()){
   let pc=0,ic=0;for(const g of b.geometries){pc+=g.attributes.position.count;ic+=g.index?.count??g.attributes.position.count;}
   const p=new Float32Array(pc*3),n=new Float32Array(pc*3),uv=new Float32Array(pc*2),idx=new Uint32Array(ic);let po=0,io=0;
   for(const g of b.geometries){
    p.set(g.attributes.position.array,po*3);n.set(g.attributes.normal.array,po*3);
    if(g.attributes.uv)uv.set(g.attributes.uv.array,po*2);
    for(let i=0;i<(g.index?.count??g.attributes.position.count);i++)idx[io++]=po+(g.index?g.index.getX(i):i);
    po+=g.attributes.position.count;
   }
   const geometry=new T.BufferGeometry();
   geometry.setAttribute('position',new T.BufferAttribute(p,3));
   geometry.setAttribute('normal',new T.BufferAttribute(n,3));
   geometry.setAttribute('uv',new T.BufferAttribute(uv,2));
   geometry.setIndex(new T.BufferAttribute(idx,1));
   geometry.computeBoundingBox();geometry.computeBoundingSphere();
   const material=b.sourceMaterial.clone();
   // A small fill preserves anatomical colours in dim rooms without extra lights.
   material.emissive?.copy(material.color);material.emissiveIntensity=.22;
   material.roughness=.65;material.metalness=0;
   if('clearcoat' in material)material.clearcoat=0;
   material.clippingPlanes=[plane];
   const mesh=new T.Mesh(geometry,material);
   pivot.add(mesh);b.mesh=mesh;batches.push(b);
  }
  // The 3D model remains usable even when a browser cannot start the slice worker.
  loaded=true;loading=false;refreshPlane();changed(true);
  try {
   worker=makeWorker();worker.onmessage=({data})=>receiveSlice(data);
   worker.onerror=()=>{pending=false;worker?.terminate();worker=null;error='Section contours unavailable. The 3D brain remains interactive.';changed();};
   const input=parts.map(p=>({positions:new Float32Array(p.geometry.attributes.position.array),index:p.geometry.index?new Uint32Array(p.geometry.index.array):null,category:p.category}));
   worker.postMessage({parts:input},input.flatMap(p=>[p.positions.buffer,...(p.index?[p.index.buffer]:[])]));
  } catch { worker?.terminate();worker=null;error='Section contours unavailable. The 3D brain remains interactive.';changed(); }
  parts.forEach(p=>{p.geometry.dispose();delete p.geometry;});
 }).catch(e=>{if(disposed)return;loading=false;error='Brain model could not load. Close and retry. '+e.message;changed();});

 refreshPlane();draw();

 return {
  root,brain:pivot,plane:frame,ready,parts,close,reset,rotate,zoom,walk,setAxis,setOffset,hitRay,
  controllerStart,controllerEnd,controllerUpdate,pointerDown,pointerMove,pointerUp,key,
  cancel(){captures.clear();drag=null;},
  wheel(e){
   if(!pcFocused)return false;
   if(e.shiftKey||isHeld)setOffset(offset+(e.deltaY>0?-.04:.04));
   else zoom(e.deltaY>0?.94:1.06);
   return true;
  },
  get pcFocused(){return pcFocused;},
  get state(){return {loaded,loading,error,orientation,offset,rotateMode,revision,batchCount:batches.length,isHeld,isResting,transparencyOn,sliceFrozen};},
  toggleTransparency,toggleFreeze,returnFrame,pickUpFrame,
  update(dt,now){
   if(disposed)return;
   if(lastPresentation!==renderer.xr.isPresenting){lastPresentation=renderer.xr.isPresenting;dirty=true;}
   for(const surface of [badge,info,ui,slicePanel]){const anisotropy=renderer.xr.isPresenting?Math.min(4,renderer.capabilities?.getMaxAnisotropy?.()||1):1;if(surface.texture.anisotropy!==anisotropy){surface.texture.anisotropy=anisotropy;surface.texture.needsUpdate=true;}}
   refreshPlane();
   scanBeam.visible=!isResting&&!sliceFrozen;
   scanBeam.position.y=Math.sin(now*3.5)*.62;
   camera.getWorldPosition(cameraPos);
   info.mesh.lookAt(cameraPos);
   ui.mesh.lookAt(cameraPos);
   slicePanel.mesh.lookAt(cameraPos);
   if(selected>=0){
    const pos=parts[selected].center.clone().applyMatrix4(pivot.matrixWorld);
    root.worldToLocal(pos);
    const attr=leader.geometry.attributes.position;
    attr.setXYZ(0,pos.x,pos.y,pos.z);attr.needsUpdate=true;
   }
   if(pivot.visible)requestSlice(now);
   draw();


  }
 };
}
