import * as THREE from 'three';
// Names match the supplied exploded GLB. Descriptions explain functions without
// attributing model-specific field strengths or dimensions to this teaching asset.
export const MRI_PART_LABELS=[
 ['Housing_Left_0','Left outer cover','Protects the parts','inside the scanner.'],
 ['Main_Magnet_Cryostat','Main magnet','Creates the strong','magnetic field.'],
 ['Gradient_Coil_Assembly','Gradient coils','Help locate signals','inside the body.'],
 ['RF_Coil_And_Bore_Sleeve','RF coil','Sends radio pulses','and detects signals.'],
 ['Original_Bore_Liner_2','Patient tunnel','The opening where','the patient lies.'],
 ['Front_Champagne_Ring_1','Front inner ring','Frames the opening','of the patient tunnel.'],
 ['Housing_Right_0','Right outer cover','Covers and protects','internal equipment.'],
 ['Front_Outer_Cover_0','Front outer cover','Forms the front face','of the scanner.'],
 ['Left_Control_Panel_0','Left control panel','Controls near the','patient table.'],
 ['Right_Control_Panel_0','Right control panel','Provides controls','beside the scanner.'],
 ['Top_Display_4','Top display','Shows information','about the scanner.'],
 ['Table_0','Patient table','Supports the patient','during the scan.'],
 ['Table_Upper_Rail','Table rails','Guide the table into','and out of the tunnel.'],
 ['Cup_med_0','Table support base','Supports the table','and keeps it stable.']
];
// One shared information canvas; markers use one atlas and one instanced draw.
export function createMRIPartLabels(model,{camera}={}){
 model.updateMatrixWorld(true);
 const group=new THREE.Group();group.name='MRI_Part_Labels';group.visible=false;
 const entries=MRI_PART_LABELS.map(([name,title,a,b],index)=>{
  const part=model.getObjectByName(name);if(!part)throw Error('MRI label target missing: '+name);
  const box=new THREE.Box3().setFromObject(part);return {part,title,a,b,index,box,center:box.getCenter(new THREE.Vector3())};
 });
 const canvas=document.createElement('canvas');canvas.width=2048;canvas.height=1024;
 const ctx=canvas.getContext('2d');
 function makeTexture(c){const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.minFilter=t.magFilter=THREE.LinearFilter;t.generateMipmaps=false;return t;}
 const texture=makeTexture(canvas);
 const panel=new THREE.Mesh(new THREE.PlaneGeometry(1.6,.8),new THREE.MeshBasicMaterial({map:texture,toneMapped:false}));
 panel.name='MRI_Selected_Part_Info';panel.visible=false;group.add(panel);
 const atlas=document.createElement('canvas');atlas.width=2048;atlas.height=512;const ac=atlas.getContext('2d');
 for(let i=0;i<14;i++){const x=(i%8)*256,y=Math.floor(i/8)*256;ac.fillStyle='#152B38';ac.beginPath();ac.arc(x+128,y+128,112,0,Math.PI*2);ac.fill();ac.strokeStyle='#00D9FF';ac.lineWidth=9;ac.stroke();ac.fillStyle='#F5F9FC';ac.font='bold 140px Arial, sans-serif';ac.textAlign='center';ac.textBaseline='middle';ac.fillText(String(i+1),x+128,y+130);}
 const markerGeometry=new THREE.PlaneGeometry(.17,.17);
 const markerMaterial=new THREE.MeshBasicMaterial({map:makeTexture(atlas),transparent:true,alphaTest:.1,toneMapped:false});
 markerMaterial.onBeforeCompile=shader=>{shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nattribute vec2 atlasOffset;').replace('#include <uv_vertex>','#include <uv_vertex>\nvMapUv = vMapUv * vec2(0.125, 0.5) + atlasOffset;');};
 markerGeometry.setAttribute('atlasOffset',new THREE.InstancedBufferAttribute(new Float32Array(entries.flatMap(e=>[(e.index%8)/8,1-(Math.floor(e.index/8)+1)/2])),2));
 const markers=new THREE.InstancedMesh(markerGeometry,markerMaterial,entries.length);markers.frustumCulled=false;markers.name='MRI_Numbered_Markers';group.add(markers);
 const lineGeometry=new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(),new THREE.Vector3()]);
 const line=new THREE.Line(lineGeometry,new THREE.LineBasicMaterial({color:'#00D9FF',transparent:true,opacity:.7}));line.visible=false;line.frustumCulled=false;group.add(line);
 const outline=new THREE.Group();outline.visible=false;group.add(outline);
 const outlineMaterial=new THREE.MeshBasicMaterial({color:'#00D9FF',side:THREE.BackSide,transparent:true,opacity:.55,depthWrite:false,toneMapped:false});
 let selected=null;const eye=new THREE.Vector3(),lastEye=new THREE.Vector3(Infinity,0,0),lastMarkerQ=new THREE.Quaternion(0,0,0,0),q=new THREE.Quaternion(),dummy=new THREE.Object3D();
 const stagger={Gradient_Coil_Assembly:1.54,RF_Coil_And_Bore_Sleeve:1.04,Original_Bore_Liner_2:.54};
 const markerPositions=entries.map(e=>new THREE.Vector3(e.center.x,stagger[e.part.name]??e.center.y,e.box.max.z+.09));
 const partMeshes=[];const owners=new Map();entries.forEach(e=>e.part.traverse(o=>{if(o.isMesh){partMeshes.push(o);owners.set(o,e);}}));
 function close(){selected=null;panel.visible=line.visible=outline.visible=false;outline.clear();markers.visible=true;}
 function select(index){const e=entries[index];if(!e)return;selected=e;outline.clear();e.box.setFromObject(e.part);e.center.copy(e.box.getCenter(new THREE.Vector3()));e.part.traverse(o=>{if(!o.isMesh)return;const shell=new THREE.Mesh(o.geometry,outlineMaterial);o.matrixWorld.decompose(shell.position,shell.quaternion,shell.scale);shell.scale.multiplyScalar(1.012);outline.add(shell);});outline.visible=true;
  ctx.fillStyle='#152B38';ctx.fillRect(0,0,2048,1024);ctx.strokeStyle='#00D9FF';ctx.lineWidth=10;ctx.strokeRect(5,5,2038,1014);
  ctx.textAlign='left';ctx.fillStyle='#00D9FF';ctx.font='bold 56px Arial, sans-serif';ctx.fillText('MRI PART '+(index+1)+' / '+entries.length,100,105);
  ctx.fillStyle='#F5F9FC';ctx.font='bold 104px Arial, sans-serif';ctx.fillText(e.title,100,270,1848);ctx.font='80px Arial, sans-serif';ctx.fillText(e.a,100,440);ctx.fillText(e.b,100,550);
  ctx.font='bold 68px Arial, sans-serif';for(const [x,w,label]of [[100,650,'Close'],[830,1118,'Show All Parts']]){ctx.fillStyle='#204454';ctx.fillRect(x,740,w,180);ctx.strokeStyle='#00D9FF';ctx.lineWidth=4;ctx.strokeRect(x,740,w,180);ctx.fillStyle='#F5F9FC';ctx.fillText(label,x+60,850);}
  texture.needsUpdate=true;panel.visible=line.visible=true;lastEye.set(Infinity,0,0);update();
 }
 // Anchor the single selected card directly above its component, with a small
 // clearance below the card. Viewing direction changes orientation, not location.
 function positionPanel(){
  const clearance=Math.max(selected.box.max.y,...entries.filter(e=>e.box.max.x>=selected.center.x-.8&&e.box.min.x<=selected.center.x+.8).map(e=>e.box.max.y));
  // Keep tall-part cards below the 3.03 m ceiling and in front of the part.
  const above=clearance+.48;panel.position.set(selected.center.x,Math.min(2.5,above),above>2.5?selected.box.max.z+.65:selected.center.z);
  panel.lookAt(eye);panel.updateMatrixWorld(true);
  const end=new THREE.Vector3(0,-.4,0).applyMatrix4(panel.matrixWorld),a=lineGeometry.attributes.position;
  a.setXYZ(0,selected.center.x,selected.box.max.y,selected.center.z);a.setXYZ(1,end.x,end.y,end.z);a.needsUpdate=true;lineGeometry.computeBoundingSphere();
 }
 function update(){if(!group.visible||!camera)return;camera.getWorldPosition(eye);camera.getWorldQuaternion(q);
  // Existing animation loop owns this update; no timers or event subscriptions.
  if(!q.equals(lastMarkerQ)){for(let i=0;i<entries.length;i++){dummy.position.copy(markerPositions[i]);dummy.quaternion.copy(q);dummy.updateMatrix();markers.setMatrixAt(i,dummy.matrix);}markers.instanceMatrix.needsUpdate=true;lastMarkerQ.copy(q);}
  if(selected){if(eye.distanceToSquared(lastEye)>1e-8){positionPanel();lastEye.copy(eye);}}
  group.updateMatrixWorld(true);
 }
 function hitRay(ray){if(!group.visible)return null;update();
  const panelHit=panel.visible?ray.intersectObject(panel,false)[0]:null;
  const hits=ray.intersectObjects([markers,...partMeshes],false);const hit=hits[0];
  if(panelHit&&(!hit||panelHit.distance<hit.distance)){panelHit.object.userData.action=h=>{const x=h.uv.x*2048,y=(1-h.uv.y)*1024;if(y>=740&&y<=920&&((x>=100&&x<=750)||(x>=830&&x<=1948)))close();};panelHit.object.userData.label='Close / Show All Parts';return panelHit;}
  if(!hit)return null;const e=hit.object===markers?entries[hit.instanceId]:owners.get(hit.object);if(!e)return null;
  // Return a proxy action without modifying GLB materials, transforms or userData.
  return {...hit,object:{name:'MRI_Part_Target',userData:{label:e.title,action:()=>select(e.index)}}};
 }
 group.userData.learning={entries,markers,panel,texture,line,select,close,update,hitRay,get selected(){return selected;}};
 return group;
}
