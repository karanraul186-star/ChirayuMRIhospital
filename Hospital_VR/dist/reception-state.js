export const STORAGE_KEY='chirayu.reception.v1';
export function validateDetails(mode, values){
 const name=String(values.name||'').trim().replace(/\s+/g,' '),contact=String(values.contact||'').trim(),age=String(values.age||'').trim();
 if(!name)throw Error('Please enter your name.');
 if(name.length>60)throw Error('Use 60 characters or fewer for your name.');
 if(!/^\d{10}$/.test(contact))throw Error('Contact number must contain exactly 10 digits.');
 if(mode==='appointment'){
  return {name,age:null,contact,registrationStatus:false,appointmentVerificationStatus:true,currentStage:'waiting',waitSeconds:0,receptionComplete:false};
 }
 if(!/^\d{1,3}$/.test(age)||Number(age)<1||Number(age)>120)throw Error('Age must be a whole number from 1 to 120.');
 return {name,age:Number(age),contact,registrationStatus:true,appointmentVerificationStatus:false,currentStage:'waiting',waitSeconds:0,receptionComplete:false};
}
export function saveVisit(storage,visit){try{storage.setItem(STORAGE_KEY,JSON.stringify(visit));return true;}catch{return false;}}
export function restoreVisit(storage){try{const x=JSON.parse(storage.getItem(STORAGE_KEY));if(!x)return null;const checked=validateDetails(x.appointmentVerificationStatus?'appointment':'registration',x);if(['waiting','consultation','mri','mri_preparation','mri_scanning','mri_images','journey_complete'].includes(x.currentStage))checked.currentStage=x.currentStage==='mri_scanning'?'mri':x.currentStage;checked.receptionComplete=x.receptionComplete!==false;checked.waitSeconds=Math.max(0,Math.min(20,Number(x.waitSeconds)||0));if(checked.currentStage==='consultation'&&x.waitSeconds===undefined)checked.currentStage='waiting';checked.consultationPage=Math.max(0,Math.min(3,Number(x.consultationPage)||0));if(x.prescription)checked.prescription={scan:"Brain MRI",status:"Simulation only"};return checked;}catch{return null;}}
export const doorSwingSign=name=>['Consult_Door','Control_Door','EntranceDoor_R'].includes(name)?-1:1;
