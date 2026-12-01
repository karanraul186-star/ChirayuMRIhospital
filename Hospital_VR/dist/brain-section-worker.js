import {sectionContours} from './brain-section.js';
let parts=[];
self.onmessage=({data})=>{if(data.parts){parts=data.parts;return;}const result=sectionContours(parts,data.orientation,data.offset);self.postMessage({...result,id:data.id,orientation:data.orientation,offset:data.offset},[result.segments.buffer]);};
