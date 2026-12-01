import * as THREE from 'three';
import {walkStep} from './navigation.js?v=rectangular-panels-r12';
// Respond to tracked headset movement only; teleport and snap-turn move the rig.
export function createRoomscaleCollision(rig,camera,getBoxes){
 const world=new THREE.Vector3(),local=new THREE.Vector3(),previous=new THREE.Vector3(),delta=new THREE.Vector3(),rotation=new THREE.Quaternion();let initialized=false;
 return {update(enabled){
  if(!enabled){initialized=false;return;}
  camera.getWorldPosition(world);local.copy(world);rig.worldToLocal(local);
  if(!initialized){previous.copy(local);initialized=true;return;}
  delta.copy(local).sub(previous);previous.copy(local);delta.y=0;
  rig.getWorldQuaternion(rotation);delta.applyQuaternion(rotation);
  if(delta.lengthSq()<1e-10)return;
  const startX=world.x-delta.x,startZ=world.z-delta.z;
  const safe=walkStep(startX,startZ,delta.x,delta.z,getBoxes());
  rig.position.x+=safe.x-world.x;rig.position.z+=safe.z-world.z;
 }};
}
