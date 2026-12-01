import * as THREE from 'three';
const titles={Consult_Door:['CONSULTING ROOM','ConsultLabel'],Control_Door:['CONTROL ROOM','ControlLabel'],MRI_Scan_Door:['MRI ROOM','ScanLabel']};
export function styleRoomDoor(door,hospital,scene){
 const info=titles[door.name];if(!info)return;
 const wood=new THREE.MeshStandardMaterial({color:'#A7794E',roughness:.78,metalness:0,envMapIntensity:.15});
 wood.onBeforeCompile=s=>{
  s.vertexShader='varying vec3 doorWorld;\n'+s.vertexShader;
  s.vertexShader=s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ndoorWorld=(modelMatrix*vec4(position,1.0)).xyz;');
  s.fragmentShader='varying vec3 doorWorld;\n'+s.fragmentShader;
  s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
float grain=(doorWorld.x+doorWorld.z)*190.0+sin(doorWorld.y*4.0)*.8;
float filtered=1.0-smoothstep(.4,2.0,fwidth(grain));
diffuseColor.rgb*=1.0+.045*sin(grain)*sin(grain*.37)*filtered;
`);
 };wood.customProgramCacheKey=()=> 'hospital-door-wood-v1';door.leaf.material=wood;
 if(door.name==='Control_Door'){
  wood.dispose();
  const glass=new THREE.MeshStandardMaterial({color:'#CBE5E8',transparent:true,opacity:.25,roughness:.12,metalness:.08,envMapIntensity:.65,depthWrite:false,side:THREE.DoubleSide});
  glass.forceSinglePass=true;
  door.leaf.material=glass;
 }
 const frame=new THREE.MeshStandardMaterial({color:'#4AB4B8',roughness:.72,metalness:0});
 hospital.traverse(o=>{if(o.isMesh&&o.name.startsWith(door.name+'_Frame'))o.material=frame;if(o.name===info[1]||o.name.startsWith(info[1]+'.'))o.visible=false;});
 const handle=door.pivot.getObjectByName(door.name+'_Handle');if(handle)handle.material=new THREE.MeshStandardMaterial({color:'#343B40',roughness:.5,metalness:.45});
 const bounds=new THREE.Box3().setFromObject(door.leaf),size=bounds.getSize(new THREE.Vector3()),center=bounds.getCenter(new THREE.Vector3());
 const width=Math.min(.90,Math.max(size.x,size.z)*.73),height=width/4;
 const canvas=document.createElement('canvas');canvas.width=1536;canvas.height=384;
 const c=canvas.getContext('2d');c.fillStyle='#075775';c.beginPath();c.roundRect(4,4,1528,376,40);c.fill();c.fillStyle='#F2F3F1';c.beginPath();c.roundRect(20,20,1496,344,28);c.fill();
 c.fillStyle='#075775';c.textAlign='center';c.textBaseline='middle';let font=136;
 c.font='bold '+font+'px Arial, sans-serif';while(c.measureText(info[0]).width>1410){font--;c.font='bold '+font+'px Arial, sans-serif';}c.fillText(info[0],768,196);
 const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;
 const plate=new THREE.Mesh(new THREE.PlaneGeometry(width,height),new THREE.MeshBasicMaterial({map:texture,transparent:true,toneMapped:false}));
 plate.name=door.name+'_Nameplate';plate.position.copy(center);plate.position.y=bounds.min.y+size.y*.79;
 if(size.x<size.z){plate.position.x=bounds.min.x-.012;plate.rotation.y=-Math.PI/2;}else{plate.position.z=bounds.max.z+.012;}
 scene.add(plate);door.pivot.attach(plate);plate.userData.label=info[0];
 return plate;
}
