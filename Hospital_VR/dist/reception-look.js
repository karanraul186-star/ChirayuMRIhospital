import * as THREE from 'three';

// The scanned head has a baked ~45-degree right turn relative to the torso.
// Undo that bind-pose yaw before applying the requested world-facing direction.
export const RECEPTION_BIND_HEAD_YAW=Math.PI/4;

// The supplied receptionist is two static meshes: deform them together on the GPU.
export function setupReceptionLook(hospital,camera,renderer){
 const meshes=['Object_5001','Object_6'].map(n=>hospital.getObjectByName(n)).filter(o=>o?.isMesh);
 if(!meshes.length)return {update(){}};
 hospital.updateMatrixWorld(true);
 const bounds=new THREE.Box3();for(const mesh of meshes)bounds.union(new THREE.Box3().setFromObject(mesh));
 const centre=bounds.getCenter(new THREE.Vector3()),height=bounds.max.y-bounds.min.y;
 const neck=new THREE.Vector3(centre.x,bounds.min.y+height*.82,6.18);
 const waist=new THREE.Vector3(centre.x,bounds.min.y+height*.53,centre.z);
 const eyes=new THREE.Vector3(centre.x,bounds.min.y+height*.92,neck.z+.09);
 const angles={value:new THREE.Vector3()},target=new THREE.Vector3();
 const localTarget=new THREE.Vector3(),movedEyes=new THREE.Vector3(),direction=new THREE.Vector3();
 const up=new THREE.Vector3(0,1,0),headRotation=new THREE.Euler(0,0,0,'YXZ');
 // Eye midpoint sits forward of the neck in the supplied model.
 const eyeOffset=eyes.clone().sub(neck);
 const common=`
uniform vec3 receptionLookAngles,receptionLookNeck,receptionLookWaist;
uniform float receptionBindHeadYaw;
uniform vec2 receptionLookHeight;
uniform mat4 receptionLookWorld,receptionLookInverse;
mat3 receptionYaw(float a){float c=cos(a),s=sin(a);return mat3(c,0.,-s,0.,1.,0.,s,0.,c);}
mat3 receptionPitch(float a){float c=cos(a),s=sin(a);return mat3(1.,0.,0.,0.,c,s,0.,-s,c);}
vec2 receptionWeights(vec3 p){float h=(p.y-receptionLookHeight.x)/receptionLookHeight.y;return vec2(smoothstep(.79,.87,h),smoothstep(.46,.68,h));}
`;
 for(const mesh of [...meshes,...(hospital.userData.receptionEyeMeshes||[])]){
  const material=mesh.material,previous=material.onBeforeCompile,cache=material.customProgramCacheKey.bind(material);
  const world=mesh.matrixWorld.clone(),inverse=world.clone().invert();
  material.onBeforeCompile=shader=>{
   previous.call(material,shader);
   Object.assign(shader.uniforms,{receptionBindHeadYaw:{value:RECEPTION_BIND_HEAD_YAW},receptionLookAngles:angles,receptionLookNeck:{value:neck},receptionLookWaist:{value:waist},receptionLookHeight:{value:new THREE.Vector2(bounds.min.y,height)},receptionLookWorld:{value:world},receptionLookInverse:{value:inverse}});
   shader.vertexShader=common+shader.vertexShader;
   shader.vertexShader=shader.vertexShader.replace('#include <beginnormal_vertex>',`#include <beginnormal_vertex>
vec3 receptionBind=(receptionLookWorld*vec4(position,1.)).xyz;
vec2 receptionWeight=receptionWeights(receptionBind);
mat3 receptionHead=receptionYaw(receptionLookAngles.x*receptionWeight.x)*receptionPitch(receptionLookAngles.y*receptionWeight.x)*receptionYaw(-receptionBindHeadYaw*receptionWeight.x);
mat3 receptionBody=receptionYaw(receptionLookAngles.z*receptionWeight.y);
objectNormal=transpose(mat3(receptionLookWorld))*receptionBody*receptionHead*transpose(mat3(receptionLookInverse))*objectNormal;
`);
   shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
vec3 receptionMoved=receptionHead*(receptionBind-receptionLookNeck)+receptionLookNeck;
receptionMoved=receptionBody*(receptionMoved-receptionLookWaist)+receptionLookWaist;
transformed=(receptionLookInverse*vec4(receptionMoved,1.)).xyz;
`);
  };
  const key=cache();material.customProgramCacheKey=()=>key+'-patient-look-calibrated-v2';material.needsUpdate=true;
  // Expand culling bounds once for the modest head/shoulder turn.
  mesh.geometry.computeBoundingSphere();mesh.geometry.boundingSphere.radius+=.2;
 }
 return {angles,target,update(dt,frame){
  readPatientPOV(target,camera,renderer,frame);
  const dx=target.x-eyes.x,dz=target.z-eyes.z,distance=Math.hypot(dx,dz),yaw=Math.atan2(dx,dz);
  const engaged=distance>.3&&distance<5&&Math.abs(yaw)<Math.PI*.56;
  const step=Math.min(Math.max(Number.isFinite(dt)?dt:0,0),.05);
  const body=engaged?THREE.MathUtils.clamp(yaw*.22,-.175,.175):0;
  angles.value.z=THREE.MathUtils.damp(angles.value.z,body,3,step);
  let head=0,pitch=0;
  if(engaged){
   // Aim from the moving face, compensating for the torso's current rotation.
   localTarget.copy(target).sub(waist).applyAxisAngle(up,-angles.value.z).add(waist);
   head=angles.value.x;pitch=angles.value.y;
   for(let i=0;i<3;i++){
    headRotation.set(pitch,head,0,'YXZ');
    movedEyes.copy(eyeOffset).applyEuler(headRotation).add(neck);
    direction.copy(localTarget).sub(movedEyes);
    head=THREE.MathUtils.clamp(Math.atan2(direction.x,direction.z),-.70,.70);
    pitch=THREE.MathUtils.clamp(-Math.atan2(direction.y,Math.hypot(direction.x,direction.z)),-.35,.35);
   }
  }
  angles.value.x=THREE.MathUtils.damp(angles.value.x,head,9,step);
  angles.value.y=THREE.MathUtils.damp(angles.value.y,pitch,9,step);
 }};
}

// Current XR viewer pose is the eye midpoint, independent of controller positions.
export function readPatientPOV(out,camera,renderer,frame){
 const reference=renderer?.xr?.isPresenting?renderer.xr.getReferenceSpace?.():null;
 const pose=reference&&frame?.getViewerPose(reference);
 if(pose){
  const p=pose.transform.position;out.set(p.x,p.y,p.z);
  if(camera.parent){camera.parent.updateWorldMatrix(true,false);out.applyMatrix4(camera.parent.matrixWorld);}
 }else camera.getWorldPosition(out);
 return out;
}
