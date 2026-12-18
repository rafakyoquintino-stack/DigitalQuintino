import {createHmac,timingSafeEqual} from "node:crypto";
export default function handler(req:any,res:any){
 res.setHeader("Cache-Control","no-store");
 if(req.method!=="GET"){res.setHeader("Allow","GET");return res.status(405).json({authenticated:false});}
 const env=process.env;
 if(!env.ADMIN_USERNAME||!env.ADMIN_PASSWORD||!env.ADMIN_SESSION_SECRET)return res.status(200).json({authenticated:false,configured:false});
 try{
  const raw=String(req.headers.cookie||"").split(";").map((v:string)=>v.trim()).find((v:string)=>v.startsWith("dq_admin="))?.slice(9);
  if(!raw)return res.status(200).json({authenticated:false,configured:true});
  const [payload,sig]=raw.split(".");
  if(!payload||!sig)return res.status(200).json({authenticated:false,configured:true});
  const expected=createHmac("sha256",env.ADMIN_SESSION_SECRET).update(payload).digest();
  const actual=Buffer.from(sig,"base64url");
  if(actual.length!==expected.length||!timingSafeEqual(actual,expected))return res.status(200).json({authenticated:false,configured:true});
  const data=JSON.parse(Buffer.from(payload,"base64url").toString("utf8"));
  return res.status(200).json({authenticated:Number(data.exp)>Date.now(),configured:true});
 }catch{return res.status(200).json({authenticated:false,configured:true});}
}