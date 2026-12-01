import * as THREE from 'three';
export const MRI_TV_WIDTH=2.7;
export const MRI_TV_GAP=.2;
// Centre the full scanner/table/side-display arrangement in the extended scan room.
export function centerMRIEquipment(hospital){
 if(hospital.userData.mriPlacementOffset)return;
 hospital.updateMatrixWorld(true);
 const scanner=hospital.getObjectByName('NewMRI_MRI'),table=hospital.getObjectByName('NewMRI_Table');
 if(!scanner||!table)return;
 const scannerBounds=new THREE.Box3().setFromObject(scanner);
 const assembly=scannerBounds.clone().union(new THREE.Box3().setFromObject(table));
 assembly.min.x=Math.min(assembly.min.x,scannerBounds.min.x-MRI_TV_GAP-MRI_TV_WIDTH-.12);
 const center=assembly.getCenter(new THREE.Vector3());
 const offset=new THREE.Vector3(-center.x,0,(-17-4.6)/2-center.z);
 hospital.userData.mriPlacementOffset=offset;
 const equipment=[],chairs=[];
 hospital.traverse(o=>{if(o.name.startsWith('NewMRI_')||o.name==='MRI_Patient')equipment.push(o);if(o.name.startsWith('ScanChair_'))chairs.push(o);});
 // Move only roots if a future asset groups equipment under other equipment.
 const selected=new Set(equipment);
 for(const object of equipment){
  let ancestor=object.parent,nested=false;while(ancestor){if(selected.has(ancestor)){nested=true;break;}ancestor=ancestor.parent;}
  if(nested)continue;
  const position=object.getWorldPosition(new THREE.Vector3()).add(offset);
  object.position.copy(object.parent.worldToLocal(position));object.updateMatrix();
 }
 chairs.forEach(chair=>chair.removeFromParent());
 arrangeMRIFurniture(hospital);
 hospital.updateMatrixWorld(true);
}

function arrangeMRIFurniture(hospital){
 // Remove the complete IV stand and cabinet before navigation collision boxes are generated.
 for(const name of ['IVBase','IVPole','IVTop'])hospital.getObjectByName(name)?.removeFromParent();
 const parts=[];hospital.traverse(o=>{if(o.isMesh&&o.name.startsWith('ScanCart'))parts.push(o);});
 parts.forEach(part=>part.removeFromParent());
}

export function placeMRICornerTable(hospital, table, scaleX=2.0, scaleY=1.4, scaleZ=1.4){
 table.name='MRI_Corner_Table';
 hospital.add(table);
 table.scale.set(scaleX, scaleY, scaleZ);
 table.rotation.y=-Math.PI/2;
 table.updateMatrixWorld(true);
 const bounds=new THREE.Box3().setFromObject(table);
 const eastObj=hospital.getObjectByName('EastWall');
 const partObj=hospital.getObjectByName('Observation_LowWall');
 const east=eastObj?new THREE.Box3().setFromObject(eastObj):null;
 const partition=partObj?new THREE.Box3().setFromObject(partObj):null;
 const shift=new THREE.Vector3(
  (east?east.min.x:7.92)-.15-bounds.max.x,
  -bounds.min.y,
  (partition?partition.min.z:-4.68)-.25-bounds.max.z
 );
 const target=table.getWorldPosition(new THREE.Vector3()).add(shift);
 table.position.copy(hospital.worldToLocal(target));
 table.updateMatrix();
 table.updateMatrixWorld(true);
 table.traverse(o=>{
  if(o.isMesh){
   if(!o.name.startsWith('MRI_Corner_Table'))o.name='MRI_Corner_Table_'+o.name;
   o.userData.tableMesh=true;
  }
 });
 return table;
}

export async function addMRICornerTable(hospital, loader, scaleX=2.0, scaleY=1.4, scaleZ=1.4){
 if(!loader){
  const {GLTFLoader}=await import('three/addons/loaders/GLTFLoader.js');
  loader=new GLTFLoader();
 }
 const gltf=await loader.loadAsync('./assets/table.glb');
 return placeMRICornerTable(hospital, gltf.scene, scaleX, scaleY, scaleZ);
}
