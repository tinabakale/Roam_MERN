import 'dotenv/config';
import mongoose from 'mongoose';
import express from 'express';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {existsSync} from 'node:fs';
import {createApp} from './app.js';
const port=Number(process.env.PORT||5000);
try{
 await mongoose.connect(process.env.MONGODB_URI||'mongodb://127.0.0.1:27017/roam_mern',{serverSelectionTimeoutMS:5000});
 const app=createApp({secret:process.env.JWT_SECRET||'roam-local-demo-change-this-long-secret-before-deployment'});
 const dist=fileURLToPath(new URL('../dist/',import.meta.url));
 if(existsSync(path.join(dist,'index.html'))){app.use(express.static(dist));app.get('*',(req,res)=>res.sendFile(path.join(dist,'index.html')));}
 app.listen(port,()=>console.log('Roam API ready at http://localhost:'+port+' — MongoDB connected'));
}catch(err){console.error('Startup failed:',err.message,'\nCheck that MongoDB is running and .env is correct.');process.exit(1);}
