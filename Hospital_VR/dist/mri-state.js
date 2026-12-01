export const MRI_TIMING=Object.freeze({inserting:5,scanning:25,withdrawing:5});
export const PREPARATION=['education','safety','metal','hearing','positioned'];
export function scanBlockReason(visit,prep){if(!visit?.receptionComplete)return 'Complete reception first.';if(visit.prescription?.scan!=='Brain MRI')return 'Complete the waiting area and seated doctor consultation to receive a Brain MRI prescription.';const missing=PREPARATION.find(k=>!prep[k]);return missing?`Complete MRI preparation: ${missing}.`:'';}
// Zero velocity and acceleration at each endpoint for a gentler table start/stop.
const smooth=t=>t*t*t*(t*(t*6-15)+10);
export class BrainMRI{
 constructor(onChange=()=>{}){this.state='Idle';this.elapsed=0;this.offset=0;this.percentage=0;this.returnFrom=0;this.returnEnd='Complete';this.onChange=onChange;}
 transition(state){this.state=state;this.elapsed=0;this.onChange(state);}
 get effectOn(){return this.state==='Scanning';}
 get active(){return ['Inserting','Scanning','Withdrawing'].includes(this.state);}
 get remaining(){return this.state==='Inserting'?35-this.elapsed:this.state==='Scanning'?30-this.elapsed:this.state==='Withdrawing'?5-this.elapsed:0;}
 start(visit,prep){const reason=scanBlockReason(visit,prep);if(reason)throw Error(reason);if(this.state==='Emergency')throw Error('Emergency Stop is latched. Select Reset to recover the table.');if(this.state!=='Idle'&&this.state!=='Complete'&&this.state!=='Stopped')throw Error('The machine is already moving or scanning.');if(this.offset>1e-6)throw Error('Return the table with Reset before starting.');this.percentage=0;this.transition('Inserting');}
 stop(){if(!this.active)return false;this.returnFrom=this.offset;this.returnEnd='Stopped';this.transition('Withdrawing');return true;}
 emergency(){this.transition('Emergency');}
 reset(){this.percentage=0;if(this.offset>1e-6){this.returnFrom=this.offset;this.returnEnd='Idle';this.transition('Withdrawing');}else{this.offset=0;this.transition('Idle');}}
 update(dt){if(!Number.isFinite(dt)||dt<0)return;let left=dt;while(this.active&&left>1e-9){const duration=this.state==='Inserting'?5:this.state==='Scanning'?25:5;const step=Math.min(left,duration-this.elapsed);this.elapsed+=step;left-=step;const t=Math.min(1,this.elapsed/duration);if(this.state==='Inserting')this.offset=smooth(t);else if(this.state==='Scanning'){this.offset=1;this.percentage=100*t;}else this.offset=this.returnFrom*(1-smooth(t));if(this.elapsed>=duration-1e-8){if(this.state==='Inserting')this.transition('Scanning');else if(this.state==='Scanning'){this.percentage=100;this.returnFrom=1;this.returnEnd='Complete';this.transition('Withdrawing');}else{this.offset=0;this.transition(this.returnEnd);}}}}
}
