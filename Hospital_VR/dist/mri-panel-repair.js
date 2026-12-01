import * as THREE from 'three';
import {PANEL_TRIANGLES} from './mri-panel-triangles.js';
export const PANEL_NAMES=['Housing_Left_3','Housing_Right_3'];
export const PANEL_CLEARANCE=.025;
function rectangle(width,depth,thickness){
 const bevel=.002,r=.004,w=width/2-bevel,d=depth/2-bevel,s=new THREE.Shape();
 s.moveTo(-w+r,-d);s.lineTo(w-r,-d);s.quadraticCurveTo(w,-d,w,-d+r);s.lineTo(w,d-r);s.quadraticCurveTo(w,d,w-r,d);s.lineTo(-w+r,d);s.quadraticCurveTo(-w,d,-w,d-r);s.lineTo(-w,-d+r);s.quadraticCurveTo(-w,-d,-w+r,-d);
 const g=new THREE.ExtrudeGeometry(s,{depth:thickness-2*bevel,steps:1,bevelEnabled:true,bevelThickness:bevel,bevelSize:bevel,bevelSegments:2,curveSegments:3});
 g.rotateX(-Math.PI/2);g.translate(0,-thickness/2+bevel,0);g.computeBoundingBox();g.computeBoundingSphere();return g;
}
function removeTriangles(g,removed){
 const indices=[],remap=new Map(),used=[];for(let t=0;t<g.index.count/3;t++){if(removed.has(t))continue;for(let j=0;j<3;j++){const old=g.index.getX(t*3+j);if(!remap.has(old)){remap.set(old,used.length);used.push(old);}indices.push(remap.get(old));}}
 const clean=new THREE.BufferGeometry();for(const [name,attr]of Object.entries(g.attributes)){const a=new attr.array.constructor(used.length*attr.itemSize);for(let i=0;i<used.length;i++)for(let j=0;j<attr.itemSize;j++)a[i*attr.itemSize+j]=attr.array[used[i]*attr.itemSize+j];clean.setAttribute(name,new THREE.BufferAttribute(a,attr.itemSize,attr.normalized));}clean.setIndex(indices);clean.computeBoundingBox();clean.computeBoundingSphere();return clean;
}
export function rebuildScannerPanels(hospital){
 const scanner=hospital.getObjectByName('NewMRI_MRI'),floor=hospital.getObjectByName('Hospital_Floor');if(!scanner||!floor)return null;if(scanner.userData.rectangularPanels)return scanner.userData.rectangularPanels;
 hospital.updateMatrixWorld(true);if(scanner.geometry.index?.count!==269754||scanner.geometry.attributes.position.count!==51137)throw Error('MRI scanner asset does not match the verified panel repair.');
 const bounds=new THREE.Box3().setFromObject(scanner),floorY=new THREE.Box3().setFromObject(floor).max.y;scanner.userData.mriOriginalBounds=bounds.clone();
 // Measure the actual 910 source faces before removing them. No guess at floor Y.
 const base=new THREE.Box3(),p=scanner.geometry.attributes.position,v=new THREE.Vector3();for(const t of PANEL_TRIANGLES)for(let j=0;j<3;j++)base.expandByPoint(v.fromBufferAttribute(p,scanner.geometry.index.getX(t*3+j)).applyMatrix4(scanner.matrixWorld));
 const cx=bounds.getCenter(new THREE.Vector3()).x,half=Math.min(cx-base.min.x,base.max.x-cx),gap=.012,top=base.max.y,bottom=floorY+PANEL_CLEARANCE,thickness=top-bottom;
 if(thickness<=.008)throw Error('MRI panel clearance leaves insufficient thickness.');
 const definitions=[-1,1].map(side=>({center:new THREE.Vector3(cx+side*(half/2+gap/4),(top+bottom)/2,(base.min.z+base.max.z)/2),width:half-gap/2,depth:base.max.z-base.min.z,thickness}));
 const old=scanner.geometry;scanner.geometry=removeTriangles(old,new Set(PANEL_TRIANGLES));old.dispose();
 const material=new THREE.MeshStandardMaterial({name:'Deep Medical Teal',color:'#175B63',metalness:0,roughness:.48,side:THREE.DoubleSide});
 const panels=definitions.map((d,i)=>{const g=rectangle(d.width,d.depth,d.thickness);g.translate(...d.center.toArray());g.applyMatrix4(scanner.matrixWorld.clone().invert());const mesh=new THREE.Mesh(g,material);mesh.name='NewMRI_Rectangular_Panel_'+(i?'Right':'Left');scanner.add(mesh);mesh.userData.rectangularPanel=true;return mesh;});
 const result={panels,definitions,floorY,removedTriangles:PANEL_TRIANGLES.length};scanner.userData.rectangularPanels=result;return result;
}
export function rebuildExplodedPanels(model,scanner){
 const repair=scanner.userData.rectangularPanels;if(!repair)return;model.updateMatrixWorld(true);
 for(let i=0;i<2;i++){const o=model.getObjectByName(PANEL_NAMES[i]);if(!o)throw Error('Missing MRI housing panel '+PANEL_NAMES[i]);if(o.userData.rectangularPanel)continue;const d=repair.definitions[i],g=rectangle(d.width,d.depth,d.thickness);g.translate(...d.center.toArray());g.applyMatrix4(o.matrixWorld.clone().invert());const old=o.geometry;o.geometry=g;old.dispose();o.userData.rectangularPanel=true;}
 model.updateMatrixWorld(true);
}
