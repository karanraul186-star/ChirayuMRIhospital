import * as THREE from 'three';
// MRI base triangles lie at y≈0. A 2 mm separation removes coplanar depth
// conflicts without moving, deforming or concealing any scanner component.
export const FLOOR_CLEARANCE=.002;
export function repairHospitalFloor(hospital){
 if(hospital.userData.floorRepair)return hospital.userData.floorRepair;
 hospital.updateMatrixWorld(true);const floor=hospital.getObjectByName('Hospital_Floor');if(!floor)return null;
 const before=new THREE.Box3().setFromObject(floor),world=floor.getWorldPosition(new THREE.Vector3());world.y-=FLOOR_CLEARANCE;floor.position.copy(floor.parent.worldToLocal(world));floor.updateMatrix();
 // The old 'joints' were raised boxes up to 13 mm high and penetrated the MRI
 // base. Replace their geometry with world-aligned, antialiased floor shading.
 const joints=[];hospital.traverse(o=>{if(o.isMesh&&/^TileLine_[XY]_/.test(o.name))joints.push(o);});joints.forEach(o=>o.removeFromParent());
 // Extend only existing wall-bottom vertices into the lowered slab, so the
 // depth clearance cannot create a hairline opening at the perimeter.
 let sealedWalls=0;const vertex=new THREE.Vector3();
 hospital.traverse(o=>{if(!o.isMesh||!/Wall/.test(o.name))return;const b=new THREE.Box3().setFromObject(o);if(Math.abs(b.min.y-before.max.y)>1e-5)return;const inv=o.matrixWorld.clone().invert();o.geometry=o.geometry.clone();const p=o.geometry.attributes.position;for(let i=0;i<p.count;i++){vertex.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld);if(Math.abs(vertex.y-before.max.y)<1e-5){vertex.y=before.max.y-FLOOR_CLEARANCE-.001;vertex.applyMatrix4(inv);p.setXYZ(i,vertex.x,vertex.y,vertex.z);}}p.needsUpdate=true;o.geometry.computeBoundingBox();o.geometry.computeBoundingSphere();sealedWalls++;});
 const material=floor.material.clone();floor.material=material;material.color.set('#C5C8C6');material.map=null;material.roughness=.82;material.metalness=0;material.depthWrite=true;material.depthTest=true;material.transparent=false;material.opacity=1;material.polygonOffset=false;
 const footprints=Array.from({length:8},()=>new THREE.Vector4()),strengths=new Float32Array(8);
 material.onBeforeCompile=shader=>{
  shader.uniforms.floorFootprints={value:footprints};shader.uniforms.floorStrengths={value:strengths};
  shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vHospitalFloorWorld;').replace('#include <worldpos_vertex>','#include <worldpos_vertex>\nvHospitalFloorWorld=(modelMatrix*vec4(transformed,1.0)).xyz;');
  shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vHospitalFloorWorld;\nuniform vec4 floorFootprints[8];\nuniform float floorStrengths[8];').replace('#include <color_fragment>',`#include <color_fragment>
   vec2 tileDistance=abs(fract(vHospitalFloorWorld.xz+0.5)-0.5);
   vec2 aa=max(fwidth(vHospitalFloorWorld.xz),vec2(0.0002));
   vec2 joint=1.0-smoothstep(vec2(0.0015)-aa,vec2(0.0015)+aa,tileDistance);
   diffuseColor.rgb*=1.0-0.18*max(joint.x,joint.y);
   float contact=0.0;
   for(int i=0;i<8;i++){
    vec2 q=abs(vHospitalFloorWorld.xz-floorFootprints[i].xy)/max(floorFootprints[i].zw,vec2(0.001));
    float edge=max(q.x,q.y);
    contact=max(contact,floorStrengths[i]*(1.0-smoothstep(0.70,1.18,edge)));
   }
   diffuseColor.rgb*=1.0-contact;
  `);
 };
 material.customProgramCacheKey=()=> 'hospital-floor-flush-joints-r11';material.needsUpdate=true;
 const box=new THREE.Box3(),size=new THREE.Vector3(),center=new THREE.Vector3();let cachedModel=null,explodedSupports=[];
 const originals=[];hospital.traverse(o=>{if(o.isMesh&&/^NewMRI_/.test(o.name))originals.push(o);});
 function update(model){
  if(model!==cachedModel){cachedModel=model;explodedSupports=[];model?.traverse(o=>{if(o.isMesh&&/^(Housing_(Left|Right)_3|Magnet_Support_Rail|cup_low)/.test(o.name))explodedSupports.push(o);});}
  const supports=model?.visible?explodedSupports:originals;strengths.fill(0);let i=0;
  for(const o of supports){if(!o.visible||i>=8)continue;box.setFromObject(o);if(box.min.y>.12||box.max.y<-.01)continue;box.getSize(size);box.getCenter(center);footprints[i].set(center.x,center.z,size.x*.5+.04,size.z*.5+.04);strengths[i]=.12*Math.exp(-Math.max(0,box.min.y)*12);i++;}
 }
 update(null);hospital.updateMatrixWorld(true);
 const result={floor,update,removedJointCount:joints.length,sealedWalls,before,after:new THREE.Box3().setFromObject(floor),footprints,strengths};hospital.userData.floorRepair=result;return result;
}
