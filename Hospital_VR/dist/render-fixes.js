import {makeObservationGlassFrameless} from './frameless-glass.js?v=rectangular-panels-r12';
import {improveReceptionEyes} from './reception-eyes.js?v=rectangular-panels-r12';
import {styleMRIMaterials} from './mri-materials.js?v=rectangular-panels-r12';
import * as THREE from 'three';
import {styleReceptionMaterial} from './reception-material.js?v=rectangular-panels-r12';
import {styleReceptionDecor} from './reception-decor.js?v=rectangular-panels-r12';
// Named, verified assets only. Glass, displays and unrelated materials are untouched.
export function repairHospitalRendering(hospital,renderer){
 const audit={meshes:0,triangles:0,hiddenDuplicates:[],materialFixes:[]},seen=new Map();hospital.updateMatrixWorld(true);
 hospital.traverse(o=>{if(!o.isMesh)return;audit.meshes++;audit.triangles+=(o.geometry.index?.count||o.geometry.attributes.position.count)/3;
  // The export repeats these static surfaces at identical transforms. Keep original meshes for names/collisions.
  if(/^(Reception_|Object_13|Hospital_Inside_Wooden_Ceiling|Hospital_Roof_OuterWood)/.test(o.name)){
   const p=o.geometry.attributes.position,b=new THREE.Box3().setFromObject(o),key=[o.geometry.index?.count,p.count,...b.min.toArray(),...b.max.toArray()].map(x=>typeof x==='number'?x.toFixed(5):x).join(':');
   const previous=seen.get(key);let coincident=!!previous;
   if(previous){const v=new THREE.Vector3(),w=new THREE.Vector3();for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld);w.fromBufferAttribute(previous.geometry.attributes.position,i).applyMatrix4(previous.matrixWorld);if(v.distanceToSquared(w)>1e-10){coincident=false;break;}}}
   if(coincident){o.visible=false;o.userData.duplicateSurface=true;audit.hiddenDuplicates.push(o.name);}else seen.set(key,o);
  }
  if(/^Reception_(White|Rose_Wood)_/.test(o.name)&&o.material.isMeshBasicMaterial){const old=o.material;o.material=new THREE.MeshStandardMaterial({name:old.name+' lit',map:old.map,color:old.color,side:old.side,roughness:.78,metalness:0});audit.materialFixes.push(o.name);}
  // This single verified slab spans every hospital room. Clone to isolate floor-only edits.
  if(o.name==='Hospital_Floor'){
   o.material=o.material.clone();o.material.color.set('#C5C8C6');o.material.map=null;
   o.material.roughness=.82;o.material.roughnessMap=null;o.material.metalness=0;
   o.material.envMapIntensity=.25;o.material.needsUpdate=true;audit.materialFixes.push(o.name);
  }
  if(o.name==='Object_5001'||o.name==='Object_6'){
   o.material=styleReceptionMaterial(o.material);
   o.frustumCulled=true;o.geometry.computeBoundingBox();o.geometry.computeBoundingSphere();audit.materialFixes.push(o.name);
  }
  for(const m of Array.isArray(o.material)?o.material:[o.material]){
   if(m.map)m.map.anisotropy=Math.min(o.name==='Object_5001'||o.name==='Object_6'?4:2,renderer.capabilities.getMaxAnisotropy());
   if(m.name==='H_White')m.roughness=.65;
  }
 });
 audit.glass=makeObservationGlassFrameless(hospital);
 improveReceptionEyes(hospital);
 styleMRIMaterials(hospital);
 audit.decorFixes=styleReceptionDecor(hospital);
 return audit;
}
// Receptionist is static by request. No runtime animation hooks are installed.
