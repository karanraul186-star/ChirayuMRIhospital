// Adapt quality slowly; never resize an XR framebuffer during an immersive session.
export function createRenderBudget(renderer,{pixelRatio=1,quality='balanced',readingUI=()=>false}={}){
 let mode=quality,scale=1,time=0,frames=0,cooldown=0,lastXR=false,foveation=.25;
 const ceiling=()=>Math.min(pixelRatio,mode==='high'?1.75:mode==='performance'?1:1.25);
 function apply(){if(!renderer.xr.isPresenting)renderer.setPixelRatio(ceiling()*scale);}
 function xrScale(){if(!renderer.xr.isPresenting)renderer.xr.setFramebufferScaleFactor?.(mode==='high'?1.2:mode==='performance'?.85:1.0);}
 xrScale();
 apply();
 return {setQuality(value){mode=value;scale=1;time=frames=0;cooldown=3;apply();xrScale();},get scale(){return scale;},update(dt){
  const xr=renderer.xr.isPresenting;if(xr&&readingUI()&&foveation>.25){foveation=.25;renderer.xr.setFoveation(foveation);}if(xr!==lastXR){lastXR=xr;time=frames=0;cooldown=3;if(!xr){apply();xrScale();}else{foveation=.25;renderer.xr.setFoveation(foveation);}return;}
  if(!Number.isFinite(dt)||dt<=0||dt>.25){time=frames=0;return;}cooldown=Math.max(0,cooldown-dt);time+=dt;frames++;if(time<3)return;
  const fps=frames/time;time=frames=0;if(cooldown>0)return;
  if(xr){const next=Math.max(.25,Math.min(readingUI()?.25:.65,foveation+(fps<65?.1:fps>70?-.05:0)));if(next!==foveation){foveation=next;renderer.xr.setFoveation(foveation);cooldown=5;}}
  else{const next=Math.max(.65,Math.min(1,scale+(fps<48?-.1:fps>57?.05:0)));if(next!==scale){scale=next;apply();cooldown=5;}}
 }};
}
