import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';

// The uploaded GLB contains two independent, opposing three-seat sofas.
// Normalise each exported orientation before fitting the original chair rows.
export const WAITING_SOFA_LAYOUT={length:2.80,carpetInset:.04,floorGap:.006};
export function installWaitingSofas(hospital,asset){
 hospital.updateMatrixWorld(true);asset.updateMatrixWorld(true);
 const rows={L:[],R:[]},rowBounds={L:new THREE.Box3(),R:new THREE.Box3()};
 hospital.traverse(o=>{const match=/^Wait_([LR])_[0-2]_/.exec(o.name);if(!match)return;rows[match[1]].push(o);if(o.isMesh)rowBounds[match[1]].union(new THREE.Box3().setFromObject(o));});
 if(Object.values(rowBounds).some(b=>b.isEmpty()))throw Error('The original waiting-area chair rows could not be located.');
 const sofaRoots=asset.children.filter(root=>{let seats=0;root.traverse(o=>{if(o.isMesh&&/^white_seat_cushion/.test(o.name))seats++;});return seats===3;});
 if(sofaRoots.length!==2)throw Error('Expected two three-seat sofas in the uploaded model.');
 const carpet=hospital.getObjectByName('WaitingCarpet');
 if(!carpet)throw Error('Waiting-area carpet was not found.');
 const carpetBox=new THREE.Box3().setFromObject(carpet),floor=carpetBox.max.y+WAITING_SOFA_LAYOUT.floorGap;
 const prepared=[];
 for(const [i,side] of ['L','R'].entries()){
  const source=sofaRoots[i],normalised=new THREE.Group(),frontBox=new THREE.Box3(),backBox=new THREE.Box3();
  source.traverse(o=>{if(!o.isMesh)return;if(/^white_seat_cushion/.test(o.name))frontBox.union(new THREE.Box3().setFromObject(o));if(/^white_back_pillow/.test(o.name))backBox.union(new THREE.Box3().setFromObject(o));});
  const forward=frontBox.getCenter(new THREE.Vector3()).sub(backBox.getCenter(new THREE.Vector3()));forward.y=0;forward.normalize();
  normalised.attach(source);normalised.rotation.y=-Math.atan2(forward.x,forward.z);normalised.updateMatrixWorld(true);
  const original=new THREE.Box3().setFromObject(normalised),size=original.getSize(new THREE.Vector3());
  const scale=Math.min(WAITING_SOFA_LAYOUT.length,rowBounds[side].max.z-rowBounds[side].min.z)/size.x;
  normalised.scale.setScalar(scale);normalised.updateMatrixWorld(true);
  const scaled=new THREE.Box3().setFromObject(normalised),centre=scaled.getCenter(new THREE.Vector3());
  normalised.position.set(-centre.x,-scaled.min.y,-centre.z);
  const sofa=new THREE.Group();sofa.name='WaitingSofa_'+side;sofa.add(normalised);sofa.rotation.y=side==='L'?Math.PI/2:-Math.PI/2;sofa.updateMatrixWorld(true);
  const fitted=new THREE.Box3().setFromObject(sofa),depth=fitted.max.x-fitted.min.x;
  // Align the sofas with the carpet edges so the central-table passages remain usable.
  const x=side==='L'?carpetBox.min.x+WAITING_SOFA_LAYOUT.carpetInset+depth/2:carpetBox.max.x-WAITING_SOFA_LAYOUT.carpetInset-depth/2;
  sofa.position.set(x,floor,(rowBounds[side].min.z+rowBounds[side].max.z)/2);
  let seatIndex=0,partIndex=0;
  sofa.traverse(o=>{if(!o.isMesh)return;const isSeat=/^white_seat_cushion/.test(o.name);o.userData.originalSofaName=o.name;o.name=`WaitingSofa_${side}_${isSeat?'Cushion_'+seatIndex++:'Part_'+partIndex++}`;
   if(isSeat){o.userData.waitingSofaSeat=true;o.userData.seatForward=[side==='L'?1:-1,0,0];o.userData.seatPrefix=`WaitingSofa_${side}_`;}
  });
  sofa.updateMatrixWorld(true);prepared.push(sofa);
 }
 // Replace only the six referenced chairs after both new sofas are prepared.
 for(const side of ['L','R'])for(const o of rows[side])o.removeFromParent();
 hospital.updateMatrixWorld(true);for(const sofa of prepared)hospital.attach(sofa);
 hospital.updateMatrixWorld(true);
 return prepared;
}
export async function replaceWaitingChairs(hospital){
 const gltf=await new GLTFLoader().loadAsync(new URL('./assets/waiting-sofas.glb',import.meta.url).href);
 return installWaitingSofas(hospital,gltf.scene);
}
