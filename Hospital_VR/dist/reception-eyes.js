import * as THREE from 'three';
// Landmarks measured on the supplied receptionist, after undoing the baked
// 45-degree head turn. All generated geometry is returned to that bind pose
// and receives the same existing GPU head/torso deformation as the face.
export function improveReceptionEyes(hospital){
 if(hospital.userData.receptionEyeMeshes)return hospital.userData.receptionEyeMeshes;
 const faceMeshes=['Object_5001','Object_6'].map(n=>hospital.getObjectByName(n)).filter(o=>o?.isMesh);
 if(faceMeshes.length!==2)return [];
 hospital.updateMatrixWorld(true);const bounds=new THREE.Box3();faceMeshes.forEach(o=>bounds.union(new THREE.Box3().setFromObject(o)));
 const mid=bounds.getCenter(new THREE.Vector3()),neck=new THREE.Vector3(mid.x,bounds.min.y+(bounds.max.y-bounds.min.y)*.82,6.18),up=new THREE.Vector3(0,1,0);
 const eyes=[{x:-3.784,y:1.768,z:6.294,inner:1},{x:-3.711,y:1.768,z:6.297,inner:-1}];
 // Recess only the old protruding eye patches under the fitted replacement lids.
 // Keep topology, face identity, UVs, skin texture, hair and body intact.
 const p=new THREE.Vector3();let modified=0;
 for(const mesh of faceMeshes){mesh.geometry=mesh.geometry.clone();const attr=mesh.geometry.attributes.position,oldNormals=mesh.geometry.attributes.normal?.array.slice(),changed=new Set();
  for(let i=0;i<attr.count;i++){p.fromBufferAttribute(attr,i).applyMatrix4(mesh.matrixWorld).sub(neck).applyAxisAngle(up,-Math.PI/4).add(neck);
   for(const e of eyes){const d=Math.hypot((p.x-e.x)/.023,(p.y-e.y)/.016);if(d<1&&p.z>6.275){p.z-=.008*(1-THREE.MathUtils.smoothstep(d,.55,1));p.sub(neck).applyAxisAngle(up,Math.PI/4).add(neck);mesh.worldToLocal(p);attr.setXYZ(i,p.x,p.y,p.z);changed.add(i);modified++;break;}}
  }attr.needsUpdate=true;mesh.geometry.computeVertexNormals();if(oldNormals){const normals=mesh.geometry.attributes.normal;for(let i=0;i<normals.count;i++)if(!changed.has(i))normals.setXYZ(i,oldNormals[i*3],oldNormals[i*3+1],oldNormals[i*3+2]);normals.needsUpdate=true;}mesh.geometry.computeBoundingBox();mesh.geometry.computeBoundingSphere();
 }
 const added=[],skin=new THREE.MeshStandardMaterial({color:0xffffff,vertexColors:true,roughness:.67,side:THREE.DoubleSide}),crease=new THREE.MeshStandardMaterial({color:'#895640',roughness:.85}),lash=new THREE.MeshStandardMaterial({color:'#3B2F2A',roughness:.9,side:THREE.DoubleSide}),tear=new THREE.MeshStandardMaterial({color:'#A96F68',roughness:.48});
 const samples=[];for(const mesh of faceMeshes){const pos=mesh.geometry.attributes.position,uv=mesh.geometry.attributes.uv;for(let i=0;i<pos.count;i++){p.fromBufferAttribute(pos,i).applyMatrix4(mesh.matrixWorld).sub(neck).applyAxisAngle(up,-Math.PI/4).add(neck);if(p.y>1.735&&p.y<1.805&&p.z>6.27&&p.x> -3.825&&p.x< -3.67)samples.push({x:p.x,y:p.y,z:p.z,u:uv.getX(i),v:uv.getY(i)});}}
 const source=faceMeshes[0].material.map?.image;let pixels=null,tw=0,th=0;
 if(source){const sampler=document.createElement('canvas');tw=sampler.width=source.width;th=sampler.height=source.height;const sc=sampler.getContext('2d',{willReadFrequently:true});sc.drawImage(source,0,0);pixels=sc.getImageData(0,0,tw,th).data;}
 const skinBase=new THREE.Color('#B97A57'),colour=new THREE.Color();
 function sampleFace(x,y){let best=null,distance=Infinity;for(const s of samples){const d=(s.x-x)**2+(s.y-y)**2;if(d<distance){distance=d;best=s;}}return best||{z:6.285,u:0,v:0};}
 function skinColour(s){if(!pixels)return skinBase.clone();const x=Math.max(0,Math.min(tw-1,Math.round(s.u*(tw-1)))),y=Math.max(0,Math.min(th-1,Math.round(s.v*(th-1)))),i=(y*tw+x)*4;colour.setRGB(pixels[i]/255,pixels[i+1]/255,pixels[i+2]/255,THREE.SRGBColorSpace);return new THREE.Color().setRGB(skinBase.r*THREE.MathUtils.clamp(colour.r/.888,.3,1.5),skinBase.g*THREE.MathUtils.clamp(colour.g/.584,.3,1.5),skinBase.b*THREE.MathUtils.clamp(colour.b/.397,.3,1.5));}
 const canvas=document.createElement('canvas');canvas.width=512;canvas.height=256;const c=canvas.getContext('2d');
 const sclera=c.createLinearGradient(0,0,0,256);sclera.addColorStop(0,'#AAA697');sclera.addColorStop(.45,'#D1CCBF');sclera.addColorStop(1,'#BBB4A4');c.fillStyle=sclera;c.fillRect(0,0,512,256);
 // A shared iris atlas. Physical UV proportions keep the iris circular.
 c.save();c.translate(256,128);c.scale(1,.5/.4667);const R=94;
 c.fillStyle='#30231D';c.beginPath();c.arc(0,0,R,0,Math.PI*2);c.fill();
 const radial=c.createRadialGradient(0,0,18,0,0,R);radial.addColorStop(0,'#7C573A');radial.addColorStop(.5,'#493126');radial.addColorStop(.88,'#4F3829');radial.addColorStop(1,'#211A17');c.fillStyle=radial;c.beginPath();c.arc(0,0,R,0,Math.PI*2);c.fill();
 for(let i=0;i<200;i++){const a=i*Math.PI*2/200,v=(Math.sin(i*12.9898)*43758.5453)%1;c.strokeStyle=i%3?'rgba(151,111,67,.25)':'rgba(22,16,12,.38)';c.lineWidth=.6+(Math.abs(v));c.beginPath();c.moveTo(Math.cos(a)*32,Math.sin(a)*32);c.lineTo(Math.cos(a+.012)*86,Math.sin(a+.012)*86);c.stroke();}
 c.fillStyle='#100E0C';c.beginPath();c.arc(0,0,35,0,Math.PI*2);c.fill();c.restore();
 const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=2;
 const eyeMaterial=new THREE.MeshPhysicalMaterial({map:texture,roughness:.27,metalness:0,clearcoat:.35,clearcoatRoughness:.13});
 function add(geometry,material,name){const a=geometry.attributes.position;for(let i=0;i<a.count;i++){p.fromBufferAttribute(a,i).sub(neck).applyAxisAngle(up,Math.PI/4).add(neck);hospital.worldToLocal(p);a.setXYZ(i,p.x,p.y,p.z);}geometry.computeVertexNormals();const mesh=new THREE.Mesh(geometry,material.clone());mesh.name=name;mesh.userData.receptionEyeDetail=true;mesh.castShadow=false;hospital.add(mesh);added.push(mesh);return mesh;}
 for(const [i,e]of eyes.entries()){
  const vertices=[],uv=[],indices=[],N=64,K=10,w=.016,hTop=.0067,hBottom=.0053;
  // Curved almond surface: lid corners taper naturally instead of round bulging globes.
  for(let r=0;r<=K;r++)for(let j=0;j<=N;j++){const a=j/N*Math.PI*2,q=r/K,x=w*Math.cos(a)*q,y=(Math.sin(a)>=0?hTop:hBottom)*Math.sin(a)*Math.pow(Math.abs(Math.sin(a)),.25)*q;vertices.push(e.x+x,e.y+y,e.z+.0025+.003*(1-q*q));uv.push(.5+x/.032,.5+y/.014);}
  for(let r=0;r<K;r++)for(let j=0;j<N;j++){const a=r*(N+1)+j,b=a+N+1;indices.push(a,b,a+1,b,b+1,a+1);}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(indices);add(g,eyeMaterial,'Reception_Eye_'+i);
  const lid=[],lidColours=[],li=[];
  for(let r=0;r<=3;r++)for(let j=0;j<=N;j++){const a=j/N*Math.PI*2,q=r/3,si=Math.sin(a),innerY=(si>=0?hTop:hBottom)*si*Math.pow(Math.abs(si),.25);const x=THREE.MathUtils.lerp(w,.023,q)*Math.cos(a),y=THREE.MathUtils.lerp(innerY,si*.016,q);const outer=sampleFace(e.x+.023*Math.cos(a),e.y+si*.016),skinSample=sampleFace(e.x+x,e.y+(si>=0?.013:-.014));const col=skinColour(skinSample).lerp(skinColour(outer),q);lidColours.push(col.r,col.g,col.b);lid.push(e.x+x,e.y+y,THREE.MathUtils.lerp(e.z+.0027,outer.z+.0004,q)+.001*Math.sin(q*Math.PI));}
  for(let r=0;r<3;r++)for(let j=0;j<N;j++){const a=r*(N+1)+j,b=a+N+1;li.push(a,a+1,b,b,a+1,b+1);}
  const lg=new THREE.BufferGeometry();lg.setAttribute('position',new THREE.Float32BufferAttribute(lid,3));lg.setAttribute('color',new THREE.Float32BufferAttribute(lidColours,3));lg.setIndex(li);add(lg,skin,'Reception_Eyelids_'+i);
  const pts=[];for(let j=0;j<=24;j++){const a=j/24*Math.PI;pts.push(new THREE.Vector3(e.x+w*Math.cos(a),e.y+.002+hTop*Math.sin(a),e.z+.002));}
  add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),24,.00032,4,false),crease,'Reception_Lid_Crease_'+i);
  const duct=new THREE.SphereGeometry(.0012,8,6);duct.scale(1,.65,.5);duct.translate(e.x+e.inner*.0151,e.y-.0004,e.z+.003);add(duct,tear,'Reception_Tear_Duct_'+i);
  const lashes=[];for(let j=0;j<10;j++){const a=(j+1)/11*Math.PI,x=w*Math.cos(a),y=hTop*Math.sin(a);lashes.push(e.x+x-.00025,e.y+y,e.z+.0029,e.x+x+.00025,e.y+y,e.z+.0029,e.x+x+Math.cos(a)*.001,e.y+y+.0012,e.z+.0035);}
  const lashGeo=new THREE.BufferGeometry();lashGeo.setAttribute('position',new THREE.Float32BufferAttribute(lashes,3));add(lashGeo,lash,'Reception_Lashes_'+i);
 }
 hospital.userData.receptionEyeMeshes=added;hospital.userData.receptionEyeAudit={modifiedVertices:modified,meshes:added.length,landmarks:eyes};hospital.updateMatrixWorld(true);return added;
}
