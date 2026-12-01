import * as THREE from 'three';
// The supplied GLB bakes four fans into one mesh. Split at each ceiling mount.
export function setupFans(hospital,scene){
 const original=hospital.getObjectByName('Fan_Fan_0');if(!original?.geometry)return {rotors:[],update(){}};
 hospital.updateMatrixWorld(true);const g=original.geometry.clone().applyMatrix4(original.matrixWorld),p=g.attributes.position;
 let maxY=-Infinity;for(let i=0;i<p.count;i++)maxY=Math.max(maxY,p.getY(i));
 const clusters=[];for(let i=0;i<p.count;i++){if(p.getY(i)<maxY-.005)continue;const x=p.getX(i),z=p.getZ(i);let c=clusters.find(c=>Math.hypot(c.x/c.n-x,c.z/c.n-z)<.4);if(!c){c={x:0,z:0,n:0,minX:x,maxX:x,minZ:z,maxZ:z};clusters.push(c);}c.x+=x;c.z+=z;c.n++;c.minX=Math.min(c.minX,x);c.maxX=Math.max(c.maxX,x);c.minZ=Math.min(c.minZ,z);c.maxZ=Math.max(c.maxZ,z);}
 const centers=clusters.map(c=>new THREE.Vector3((c.minX+c.maxX)/2,maxY-.35,(c.minZ+c.maxZ)/2));if(!centers.length){g.dispose();return {rotors:[],update(){}};}
 const buckets=Array.from({length:centers.length+1},()=>[]),indices=g.index;const count=indices?indices.count:p.count;
 for(let t=0;t<count;t+=3){const ids=[0,1,2].map(j=>indices?indices.getX(t+j):t+j);let k=centers.length;if(Math.min(...ids.map(i=>p.getY(i)))<maxY-.23){const x=ids.reduce((s,i)=>s+p.getX(i),0)/3,z=ids.reduce((s,i)=>s+p.getZ(i),0)/3;let best=Infinity;centers.forEach((c,i)=>{const d=(c.x-x)**2+(c.z-z)**2;if(d<best){best=d;k=i;}});}buckets[k].push(...ids);}
 const rotors=[];buckets.forEach((ids,k)=>{if(!ids.length)return;const geo=new THREE.BufferGeometry();for(const [name,a] of Object.entries(g.attributes)){const values=new a.array.constructor(ids.length*a.itemSize);ids.forEach((id,i)=>{for(let j=0;j<a.itemSize;j++)values[i*a.itemSize+j]=a.array[id*a.itemSize+j];});geo.setAttribute(name,new THREE.BufferAttribute(values,a.itemSize,a.normalized));}const center=centers[k];if(center)geo.translate(-center.x,-center.y,-center.z);const mesh=new THREE.Mesh(geo,original.material);mesh.name=center?'Animated ceiling fan '+(k+1):'Fixed fan mounts';if(center){mesh.position.copy(center);rotors.push(mesh);}scene.add(mesh);});original.visible=false;g.dispose();return {rotors,update(dt){for(const r of rotors)r.rotation.y=(r.rotation.y+dt*Math.PI*1.5)%(Math.PI*2);}};
}
