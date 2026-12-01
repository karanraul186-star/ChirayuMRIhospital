// Circle-versus-box clearance on the floor. Keep this independent of rendering.
export function canStand(x,z,boxes,radius=.23){
 if(!Number.isFinite(x)||!Number.isFinite(z)||x< -7.65||x>7.65||z< -16.65||z>12.55)return false;
 for(const b of boxes){if(b.max.y<.18||b.min.y>1.8)continue;const nx=Math.max(b.min.x,Math.min(x,b.max.x)),nz=Math.max(b.min.z,Math.min(z,b.max.z));if((x-nx)**2+(z-nz)**2<radius**2)return false;}
 return true;
}
export function walkStep(x,z,dx,dz,boxes){
 // Split long moves to prevent tunnelling through thin walls during frame stalls.
 const n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.08));for(let i=0;i<n;i++){if(canStand(x+dx/n,z,boxes))x+=dx/n;if(canStand(x,z+dz/n,boxes))z+=dz/n;}return {x,z};
}
