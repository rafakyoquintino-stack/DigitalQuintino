import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { get, list, put } from "@vercel/blob";

export type Purchase = { orderId:string; productId:string; state:string; receivedAt:string };
const secret = () => process.env.CUSTOMER_AUTH_SECRET || process.env.ADMIN_SESSION_SECRET || "";
const emailKey = (email:string) => createHmac("sha256", secret()).update(email).digest("hex");
export function normalizeEmail(value:unknown){return typeof value==="string"?value.trim().toLowerCase():"";}
export function validEmail(value:string){return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);}
export async function purchasesFor(email:string):Promise<Purchase[]>{
 const {blobs}=await list({prefix:"kiwify-events/",limit:1000});
 const latest=new Map<string,any>();
 for(const blob of blobs){
  const result=await get(blob.pathname,{access:"private"});
  if(!result||result.statusCode!==200)continue;
  try{
   const chunks:Uint8Array[]=[];for await(const c of result.stream)chunks.push(c);
   const record=JSON.parse(Buffer.concat(chunks).toString("utf8"));
   if(record.customerEmail!==email)continue;
   const old=latest.get(record.orderId);
   if(!old||String(record.receivedAt)>String(old.receivedAt))latest.set(record.orderId,record);
  }catch{}
 }
 const map=JSON.parse(process.env.KIWIFY_PRODUCT_MAP||"{}");
 return [...latest.values()].filter(r=>r.state==="approved"&&map[r.productId]).map(r=>({orderId:r.orderId,productId:r.productId,state:r.state,receivedAt:r.receivedAt}));
}
export async function putJson(path:string,value:unknown){await put(path,JSON.stringify(value),{access:"private",addRandomSuffix:false,allowOverwrite:true,contentType:"application/json",cacheControlMaxAge:0});}
export async function getJson(path:string):Promise<any|null>{
 const result=await get(path,{access:"private",useCache:false});
 if(!result||result.statusCode!==200)return null;
 const chunks:Uint8Array[]=[];for await(const c of result.stream)chunks.push(c);
 return JSON.parse(Buffer.concat(chunks).toString("utf8"));
}
export function sign(value:string){return createHmac("sha256",secret()).update(value).digest("base64url");}
export function setCustomerCookie(res:any,email:string){
 const payload=Buffer.from(JSON.stringify({email,exp:Date.now()+14*24*60*60*1000})).toString("base64url");
 res.setHeader("Set-Cookie","dq_customer="+payload+"."+sign(payload)+"; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=1209600");
}
export function customerFromRequest(req:any):string|null{
 try{
  const raw=String(req.headers.cookie||"").split(";").map((v:string)=>v.trim()).find((v:string)=>v.startsWith("dq_customer="))?.slice(12);
  if(!raw)return null;const [payload,sig]=raw.split(".");if(!payload||!sig)return null;
  const expected=Buffer.from(sign(payload));const actual=Buffer.from(sig);
  if(expected.length!==actual.length||!timingSafeEqual(expected,actual))return null;
  const data=JSON.parse(Buffer.from(payload,"base64url").toString("utf8"));
  return data.exp>Date.now()&&validEmail(data.email)?data.email:null;
 }catch{return null;}
}
export function challengePath(email:string){return "customer-auth/"+emailKey(email)+".json";}
export function newOtp(){return randomBytes(4).readUInt32BE(0).toString().padStart(10,"0").slice(0,6);}
export function otpHash(email:string,code:string){return createHmac("sha256",secret()).update(email+":"+code).digest("hex");}
