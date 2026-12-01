import {rebuildExplodedPanels} from './mri-panel-repair.js?v=rectangular-panels-r12';
import {createMRIDisassembly} from './mri-disassembly.js?v=separated-panels-r13';
import {createMRIPartLabels} from './mri-part-labels.js?v=rectangular-panels-r12';
import * as THREE from 'three';
import {GLTFLoader} from './vendor/addons/loaders/GLTFLoader.js';
export function fitExplodedModel(model){
 model.updateMatrixWorld(true);
 const b=new THREE.Box3().setFromObject(model),size=b.getSize(new THREE.Vector3());
 const scale=Math.min(10/size.x,2.7/size.y,7/size.z);
 model.scale.multiplyScalar(scale);model.updateMatrixWorld(true);b.setFromObject(model);
 const center=b.getCenter(new THREE.Vector3());model.position.add(new THREE.Vector3(-center.x,.03-b.min.y,-10.8-center.z));
 model.updateMatrixWorld(true);return model;
}
export function setupExplodedMRI({scene,hospital,mri,buttons,solids,camera,notify,loader=new GLTFLoader()}){
 let model=null,annotations=null,animation=null,loading=false,active=false,lastUI='',modelBoxes=[],meshes=[];
 const hidden=new Map(),savedBoxes=new Map(),head=new THREE.Vector3();
 const panel=mri.screenGroups[1],screen=mri.screens[1];
 const originals=[];hospital.traverse(o=>{if(o.name.startsWith('NewMRI_')||o.name==='MRI_Patient')originals.push(o);});originals.push(mri.fx.anchor);
 const originalBoxes=solids.filter(b=>b._objectName?.startsWith('NewMRI_')||b._objectName==='MRI_Patient');
 function occupied(boxes){camera.getWorldPosition(head);return boxes.some(b=>!b.isEmpty()&&head.x>b.min.x-.25&&head.x<b.max.x+.25&&head.z>b.min.z-.25&&head.z<b.max.z+.25);}
 function draw(){const state={active,loading,running:animation?.running||false,paused:animation?.paused||false,progress:animation?.progress||0,phase:animation?.phase||'Ready',complete:animation?.time===25};const key=JSON.stringify(state);if(key!==lastUI){lastUI=key;mri.workstation.setExplodedState(state);}}
 async function load(){if(model)return true;loading=true;draw();try{
  const gltf=await loader.loadAsync('./assets/mri-exploded.glb');model=gltf.scene;model.name='MRI_Exploded_View';model.visible=false;scene.add(model);animation=createMRIDisassembly(model,mri.fx.scanner);rebuildExplodedPanels(model,mri.fx.scanner);
  meshes=animation.records.map(r=>r.object);const starts=meshes.map(o=>new THREE.Box3().setFromObject(o));animation.open();animation.update(25);
  meshes.forEach((o,i)=>{o.castShadow=o.receiveShadow=false;const b=new THREE.Box3().setFromObject(o);if(o.userData.rectangularPanel)b.max.y=Math.max(b.max.y,.2);b._objectName=o.name;b.userDataOriginal=new THREE.Box3().setFromObject(o).union(starts[i]);b.userDataExploded=b.clone();modelBoxes.push(b);solids.push(b);b.makeEmpty();});
  annotations=createMRIPartLabels(model,{camera});scene.add(annotations);animation.reset();return true;
 }catch(error){if(model)model.removeFromParent();model=null;animation=null;notify('MRI model could not load. Select Explode MRI to retry.');console.error(error);return false;}finally{loading=false;draw();}}
 function restore(){if(!active)return true;if(occupied([...savedBoxes.values()])){notify('Step away from the scanner before restoring it.');return false;}
  animation.reset();model.visible=false;annotations.visible=false;annotations.userData.learning.close();modelBoxes.forEach(b=>b.makeEmpty());for(const [o,v]of hidden)o.visible=v;hidden.clear();for(const [b,v]of savedBoxes)b.copy(v);savedBoxes.clear();mri.setPresentationHidden(false);active=false;draw();return true;
 }
 async function explode(){if(active||loading)return;if(['Inserting','Scanning','Withdrawing'].includes(mri.engine.state)){notify('Stop the scan and reset the patient table before opening the scanner.');return;}if(mri.engine.offset!==0){notify('Reset the scan to return the patient table before opening the scanner.');return;}
  if(!await load())return;if(mri.engine.active||mri.engine.offset!==0){notify('Wait for the scan to stop and reset the table before opening the scanner.');return;}if(occupied(modelBoxes.map(b=>b.userDataOriginal))){notify('Step outside the scanner movement area before opening it.');return;}
  mri.setPresentationHidden(true);for(const o of originals)hidden.set(o,o.visible);mri.fx.patient.visible=false;mri.fx.anchor.visible=false;for(const b of originalBoxes){savedBoxes.set(b,b.clone());b.makeEmpty();}modelBoxes.forEach(b=>b.copy(b.userDataOriginal));active=true;animation.open();draw();
 }
 function reassemble(){if(!active||animation.running||animation.time!==25)return;if(occupied([...savedBoxes.values()])){notify('Step away from the scanner before reassembly.');return;}annotations.userData.learning.close();modelBoxes.forEach(b=>b.copy(b.userDataOriginal));animation.reverse();draw();}
 function sync(){if(!active)return;const openingHold=animation.time<3&&animation.direction>=0;
  for(const [o,v]of hidden)o.visible=openingHold&&o!==mri.fx.patient&&o!==mri.fx.anchor?v:false;
  model.visible=!openingHold;annotations.visible=animation.time>=23;annotations.userData.learning.markers.material.opacity=animation.labelOpacity;
  if(annotations.visible)annotations.userData.learning.update();
  if(animation.time===25&&!animation.running){meshes.forEach((o,i)=>{modelBoxes[i].setFromObject(o);if(o.userData.rectangularPanel)modelBoxes[i].max.y=Math.max(modelBoxes[i].max.y,.2);});}
 }
 const controls={explode,reassemble,pause(){if(active){animation.pause();draw();}},reset:restore};
 mri.workstation.bindExploded(controls);draw();return {update(dt=0){if(!active)return;animation.update(dt);if(animation.time===0&&!animation.running){restore();return;}sync();draw();},hitRay(ray){if(!active||animation.running||animation.time!==25)return null;const hit=annotations.userData.learning.hitRay(ray);if(!hit)return null;for(const b of solids){if(modelBoxes.includes(b)||b.isEmpty())continue;const p=ray.ray.intersectBox(b,new THREE.Vector3());if(p&&p.distanceTo(ray.ray.origin)<hit.distance-.07)return null;}return hit;},...controls,toggle:explode,screen,panel,get active(){return active;},get model(){return model;},get animation(){return animation;},get annotations(){return annotations;}};
}
