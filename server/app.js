import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import {User,Destination,Package,Booking,Review,Service,Photo,Contact} from './models.js';
import {fail,required,email,password,bookingData,reviewData,calculateTotal,imageUrl} from './validators.js';
const wrap=fn=>(req,res,next)=>Promise.resolve(fn(req,res,next)).catch(next);
export function createApp({secret}){
 if(!secret||secret.length<24)throw new Error('JWT_SECRET must contain at least 24 characters.');
 const app=express(); app.disable('x-powered-by');app.use(express.json({limit:'100kb'}));
 const api=express.Router();app.use('/api',api);
 const auth=wrap(async(req,res,next)=>{const token=req.get('authorization')?.match(/^Bearer (.+)$/i)?.[1];if(!token)fail(401,'Please log in.');let claims;try{claims=jwt.verify(token,secret);}catch{fail(401,'Session expired. Please log in again.');}req.user=await User.findById(claims.sub);if(!req.user)fail(401,'Account not found.');next();});
 const admin=(req,res,next)=>req.user.role==='admin'?next():next(Object.assign(new Error('Admin access required.'),{status:403}));
 const safeUser=u=>({id:u.id,username:u.username,email:u.email,role:u.role});
 const session=u=>({user:safeUser(u),token:jwt.sign({sub:u.id},secret,{expiresIn:'8h'})});
 const get=async(M,id,filter={})=>{if(!mongoose.isValidObjectId(id))fail(404,'Not found.');const obj=await M.findOne({_id:id,...filter});if(!obj)fail(404,'Not found.');return obj;};
 const aggregate=async(filter={})=>Destination.aggregate([{$match:filter},{$lookup:{from:'reviews',localField:'_id',foreignField:'destination',as:'ratingData'}},{$addFields:{avgRating:{$ifNull:[{$avg:'$ratingData.rating'},0]},reviewCount:{$size:'$ratingData'}}},{$project:{ratingData:0}},{$sort:{name:1}}]);
 api.get('/health',(req,res)=>res.json({status:'ok',database:mongoose.connection.readyState===1?'connected':'disconnected'}));
 api.post('/auth/register',wrap(async(req,res)=>{const username=required(req.body.username,'Username',50),e=email(req.body.email),pw=password(req.body.password);const u=await User.create({username,email:e,passwordHash:await bcrypt.hash(pw,12)});res.status(201).json(session(u));}));
 api.post('/auth/login',wrap(async(req,res)=>{const e=email(req.body.email);const u=await User.findOne({email:e}).select('+passwordHash');if(!u||typeof req.body.password!=='string'||!(await bcrypt.compare(req.body.password,u.passwordHash)))fail(401,'Incorrect email or password.');res.json(session(u));}));
 api.get('/auth/me',auth,(req,res)=>res.json(safeUser(req.user)));
 api.get('/destinations',wrap(async(req,res)=>{const q=String(req.query.q||'').slice(0,100).trim();const r=q.replace(/[.*+?^$${}()|[\]\\]/g,'\\$&');res.json(await aggregate(q?{$or:[{name:{$regex:r,$options:'i'}},{location:{$regex:r,$options:'i'}}]}:{}));}));
 api.get('/ratings',wrap(async(req,res)=>res.json(await aggregate())));
 api.get('/destinations/:id',wrap(async(req,res)=>{const d=await get(Destination,req.params.id);const [packages,reviews,stats]=await Promise.all([Package.find({destination:d.id,isAvailable:true}),Review.find({destination:d.id}).populate('user','username').sort('-createdAt'),aggregate({_id:d._id})]);res.json({destination:stats[0],packages,reviews});}));
 api.get('/packages',wrap(async(req,res)=>res.json(await Package.find({isAvailable:true}).populate('destination').sort('name'))));
 api.get('/packages/:id',wrap(async(req,res)=>res.json(await (await get(Package,req.params.id,{isAvailable:true})).populate('destination'))));
 api.get('/bookings',auth,wrap(async(req,res)=>res.json(await Booking.find({user:req.user.id}).populate({path:'package',populate:{path:'destination'}}).sort('-createdAt'))));
 api.post('/bookings',auth,wrap(async(req,res)=>{const p=await get(Package,req.body.packageId,{isAvailable:true});const data=bookingData(req.body);const b=await Booking.create({...data,user:req.user.id,package:p.id,unitPrice:p.price,total:calculateTotal(p.price,data.travelers)});res.status(201).json(b);}));
 api.patch('/bookings/:id/cancel',auth,wrap(async(req,res)=>{const b=await get(Booking,req.params.id,{user:req.user.id});b.status='Cancelled';await b.save();res.json(b);}));
 api.post('/destinations/:id/reviews',auth,wrap(async(req,res)=>{const d=await get(Destination,req.params.id);const data=reviewData(req.body);const r=await Review.findOneAndUpdate({user:req.user.id,destination:d.id},{$set:data},{upsert:true,new:true,runValidators:true,setDefaultsOnInsert:true});res.status(201).json(r);}));
 api.get('/services',wrap(async(req,res)=>res.json(await Service.find().sort('name'))));
 api.get('/gallery',wrap(async(req,res)=>res.json(await Photo.find().sort('title'))));
 api.post('/contact',wrap(async(req,res)=>{const c=await Contact.create({name:required(req.body.name,'Name'),email:email(req.body.email),message:required(req.body.message,'Message',3000)});res.status(201).json({id:c.id,message:'Your message has been received.'});}));
 const resources={destinations:Destination,packages:Package,services:Service,gallery:Photo,bookings:Booking,reviews:Review,contacts:Contact,users:User};
 function resource(key){if(!Object.hasOwn(resources,key))fail(404,'Unknown resource.');return resources[key];}
 async function fields(key,b){switch(key){
 case 'destinations':return {name:required(b.name,'Name'),location:required(b.location,'Location'),description:required(b.description,'Description',6000),imageUrl:imageUrl(b.imageUrl)};
 case 'packages':{const d=await get(Destination,b.destination);const price=Number(b.price);if(b.price===''||!Number.isFinite(price)||price<0)fail(400,'Price must be non-negative.');return {destination:d.id,name:required(b.name,'Name'),description:required(b.description,'Description',6000),duration:required(b.duration,'Duration',100),price,isAvailable:b.isAvailable===true};}
 case 'services':return {name:required(b.name,'Name'),description:required(b.description,'Description',3000),icon:typeof b.icon==='string'?b.icon.slice(0,12):'✦'};
 case 'gallery':return {title:required(b.title,'Title'),location:required(b.location,'Location'),imageUrl:imageUrl(b.imageUrl,false),credit:typeof b.credit==='string'?b.credit.slice(0,500):''};
 default:fail(405,'Operation not allowed.');
 }}
 api.use('/admin',auth,admin);
 api.get('/admin/summary',wrap(async(req,res)=>{const entries=await Promise.all(Object.entries(resources).map(async([k,m])=>[k,await m.countDocuments()]));res.json(Object.fromEntries(entries));}));
 api.get('/admin/:resource',wrap(async(req,res)=>{const k=req.params.resource;let q=resource(k).find().sort('-createdAt');if(k==='packages')q=q.populate('destination','name');if(k==='reviews')q=q.populate('destination','name').populate('user','username email');if(k==='bookings')q=q.populate('package','name').populate('user','username email');res.json(await q);}));
 api.post('/admin/:resource',wrap(async(req,res)=>{const k=req.params.resource;res.status(201).json(await resource(k).create(await fields(k,req.body)));}));
 api.put('/admin/:resource/:id',wrap(async(req,res)=>{const k=req.params.resource;const obj=await get(resource(k),req.params.id);if(k==='bookings'){if(!['Pending','Confirmed','Cancelled'].includes(req.body.status))fail(400,'Invalid booking status.');obj.status=req.body.status;}else if(k==='contacts'){if(!['New','Resolved'].includes(req.body.status))fail(400,'Invalid message status.');obj.status=req.body.status;}else Object.assign(obj,await fields(k,req.body));await obj.save();res.json(obj);}));
 api.delete('/admin/:resource/:id',wrap(async(req,res)=>{const k=req.params.resource;const obj=await get(resource(k),req.params.id);if(!['destinations','packages','services','gallery','reviews','contacts'].includes(k))fail(405,'Deletion not permitted.');if(k==='destinations'&&(await Package.exists({destination:obj.id})||await Review.exists({destination:obj.id})))fail(409,'Remove related packages and reviews first.');if(k==='packages'&&await Booking.exists({package:obj.id}))fail(409,'This package has bookings; mark it unavailable instead.');await obj.deleteOne();res.status(204).end();}));
 api.use((req,res)=>res.status(404).json({message:'API route not found.'}));
 app.use((err,req,res,next)=>{if(res.headersSent)return next(err);const status=err.status|| (err.code===11000?409:err.name==='ValidationError'||err.name==='CastError'?400:500);if(status===500)console.error(err);res.status(status).json({message:err.code===11000?'That record already exists.':status===500?'Something went wrong.':err.message});});
 return app;
}
