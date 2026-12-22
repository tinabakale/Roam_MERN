import 'dotenv/config';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import {readFileSync} from 'node:fs';
import {Destination,Package,Service,Photo,User} from './models.js';
const data=JSON.parse(readFileSync(new URL('./sample-data.json',import.meta.url),'utf8'));
try{
 await mongoose.connect(process.env.MONGODB_URI||'mongodb://127.0.0.1:27017/roam_mern',{serverSelectionTimeoutMS:5000});
 for(const item of data){
 const {package:p,credit,source,...d}=item;
 const dest=await Destination.findOneAndUpdate({name:d.name},{$setOnInsert:d},{upsert:true,new:true,runValidators:true});
 await Package.updateOne({name:p.name},{$setOnInsert:{...p,destination:dest._id}},{upsert:true,runValidators:true});
 await Photo.updateOne({title:d.name},{$setOnInsert:{title:d.name,location:d.location,imageUrl:d.imageUrl,credit:credit+' · '+source}},{upsert:true,runValidators:true});
 }
 for(const [name,icon,description] of [
 ['Accommodation','⌂','Find comfortable stays, cosy homestays and hotels suited to your travel plans.'],
 ['Transportation','↗','Plan airport transfers, road trips and convenient local transport.'],
 ['Tour Guides','✳','Discover local stories, history and culture with knowledgeable guides.'],
 ['Adventure Activities','△','Explore trekking, nature trails and outdoor experiences.'],
 ['Trip Planning','✦','Build a thoughtful itinerary around your interests and travel dates.'],
 ['Travel Assistance','♡','Ask us for help with travel arrangements and questions before your journey.']]){
 await Service.updateOne({name},{$setOnInsert:{name,icon,description}},{upsert:true,runValidators:true});
 }
 const email=(process.env.ADMIN_EMAIL||'admin@roam.local').toLowerCase();
 const existing=await User.findOne({email});
 if(existing&&existing.role!=='admin')throw Error('Admin email is already registered as a normal user. Choose a different ADMIN_EMAIL.');
 if(!existing)await User.create({username:'Roam Admin',email,passwordHash:await bcrypt.hash(process.env.ADMIN_PASSWORD||'RoamAdmin@123',12),role:'admin'});
 console.log('Seed complete: 6 destinations, 6 packages, 6 services, 6 gallery photos. Admin:',email);
}catch(e){console.error('Seed failed:',e.message);process.exitCode=1;}finally{await mongoose.disconnect();}
