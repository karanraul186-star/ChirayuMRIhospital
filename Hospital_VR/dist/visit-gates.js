export const restrictedDoors=new Set(['Consult_Door','Control_Door','MRI_Scan_Door']);
export function receptionComplete(visit){return !!visit&&(visit.registrationStatus===true||visit.appointmentVerificationStatus===true)&&visit.receptionComplete!==false;}
export const permanentDoors=new Set(['EntranceDoor_L','EntranceDoor_R']);
export function doorLocked(name,complete){return permanentDoors.has(name)||(restrictedDoors.has(name)&&!complete);}
export function seatedForConsultation(seatName){return typeof seatName==='string'&&/^Consult(?:.*Chair.*_Seat|StoolSeat)$/.test(seatName);}
