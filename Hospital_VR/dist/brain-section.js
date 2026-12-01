// Intersects real anatomical mesh triangles. These contours are NOT MRI voxels.
export const AXES={Axial:{axis:1,u:0,v:2},Sagittal:{axis:0,u:2,v:1},Coronal:{axis:2,u:0,v:1}};
export function sectionContours(parts,orientation,offset){
 const {axis,u,v}=AXES[orientation],out=[],names=[];
 for(let p=0;p<parts.length;p++){
  const {positions:a,index}=parts[p];let touched=false;const count=index?.length??a.length/3;
  for(let t=0;t<count;t+=3){
   const ids=[index?index[t]*3:t*3,index?index[t+1]*3:(t+1)*3,index?index[t+2]*3:(t+2)*3];
   const d=ids.map(i=>a[i+axis]-offset);if(d.every(x=>x>=0)||d.every(x=>x<0))continue;
   const pts=[];for(let e=0;e<3;e++){const n=(e+1)%3;if((d[e]<0)===(d[n]<0))continue;const f=d[e]/(d[e]-d[n]),i=ids[e],j=ids[n];pts.push([a[i+u]+f*(a[j+u]-a[i+u]),a[i+v]+f*(a[j+v]-a[i+v])]);}
   if(pts.length===2){out.push(pts[0][0],pts[0][1],pts[1][0],pts[1][1],parts[p].category);touched=true;}
  }if(touched)names.push(p);
 }
 return {segments:new Float32Array(out),names};
}
