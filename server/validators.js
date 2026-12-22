export class HttpError extends Error{constructor(status,message){super(message);this.status=status;}}
export const fail=(status,message)=>{throw new HttpError(status,message);};
export const required=(value,label,max=200)=>{if(typeof value!=='string'||!value.trim()||value.trim().length>max)fail(400,label+' is required (maximum '+max+' characters).');return value.trim();};
export function email(value){const e=required(value,'Email',254).toLowerCase();if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e))fail(400,'Enter a valid email address.');return e;}
export function password(value){if(typeof value!=='string'||value.length<8||value.length>72||Buffer.byteLength(value)>72)fail(400,'Password must be 8–72 bytes.');return value;}
export function bookingData(body,today=new Date().toLocaleDateString('en-CA',{timeZone:'Asia/Kolkata'})){
 const date=body.travelDate; const travelers=Number(body.travelers);
 if(typeof date!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(date)||!Number.isFinite(Date.parse(date))||new Date(date).toISOString().slice(0,10)!==date||date<today)fail(400,'Choose a valid travel date today or later.');
 if(!Number.isInteger(travelers)||travelers<1||travelers>100)fail(400,'Enter 1–100 travelers.');
 return {travelDate:date,travelers};
}
export function reviewData(body){const rating=Number(body.rating);if(!Number.isInteger(rating)||rating<1||rating>5)fail(400,'Choose a rating from 1 to 5.');return {rating,comment:required(body.comment,'Review',2000)};}
export function calculateTotal(price,travelers){return Math.round(price*travelers*100)/100;}
export function imageUrl(v,optional=true){if(!v&&optional)return '';const value=required(v,'Image URL',2000);if(!/^https?:\/\//i.test(value)&&!/^\/images\/[\w.-]+$/.test(value))fail(400,'Use an HTTP(S) image URL or a local /images/ path.');return value;}
