export class PatientJourney {
 constructor(){this.patient=null;this.step='registration';this.wait=0;this.page=0;this.notice='Register at the reception tablet.';}
 register(name,age){name=String(name).trim().replace(/\s+/g,' ');const n=Number(age);if(name.length<2||name.length>40)throw Error('Enter a name with 2–40 characters.');if(String(age).trim()===''||!Number.isInteger(n)||n<1||n>120)throw Error('Enter an age from 1 to 120.');this.patient={name,age:n};this.step='waiting';this.wait=0;this.page=0;this.notice='Registration complete. Visit the waiting area.';}
 checkIn(){if(this.step!=='waiting')throw Error('Complete reception registration first.');this.step='waiting_timer';this.wait=0;this.notice='Please wait for your consultation call.';}
 tick(dt){if(this.step==='waiting_timer'){this.wait+=dt;if(this.wait>=5){this.step='consultation';this.notice='Your turn. Visit the consultation room.';}}}
 consult(){if(this.step!=='consultation')throw Error('Check in at the waiting area first.');this.page++;if(this.page>=3){this.step='mri';this.notice='Consultation complete. Continue to the MRI room.';}}
 canScan(){return this.step==='mri'||this.step==='scanning'||this.step==='complete';}
 beginScan({demo=false}={}){if(demo&&!this.canScan()){this.demo=true;this.notice='MRI demonstration running. Your visit progress is preserved.';return;}if(!this.canScan())throw Error('Complete registration, waiting and consultation first.');this.step='scanning';this.notice='Scan in progress. View the MRI screen.';}
 stopped(){if(this.demo){this.demo=false;this.notice='MRI demonstration stopped. Start again when ready.';return;}if(this.step==='scanning')this.step='mri';this.notice='Scan stopped. Restart when ready.';}
 complete(){if(this.demo){this.demo=false;this.notice='MRI demonstration complete. You can restart or continue your visit.';return;}if(this.step==='scanning'){this.step='complete';this.notice='Scan complete. Your patient journey is finished.';}}
}
export function scanPercentage(time){return Math.max(0,Math.min(100,Math.floor((time-4)/20*100)));}
