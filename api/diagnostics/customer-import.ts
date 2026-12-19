import { normalizeEmail, validEmail, customerFromRequest, purchasesFor } from "../../lib/customer.js";
import { list, get } from "@vercel/blob";
export default async function handler(req:any,res:any){
 res.setHeader("Cache-Control","no-store");
 if(req.method!=="GET")return res.status(405).json({error:"Método não permitido."});
 const result:any={ok:true,imports:{normalizeEmail:typeof normalizeEmail,validEmail:typeof validEmail,customerFromRequest:typeof customerFromRequest,purchasesFor:typeof purchasesFor,list:typeof list,get:typeof get}};
 try{
  const blobs=await list({prefix:"kiwify-events/",limit:5});
  result.blobList={ok:true,count:blobs.blobs.length,hasMore:!!blobs.hasMore};
  if(blobs.blobs.length){
   const item=await get(blobs.blobs[0].pathname,{access:"private"});
   const chunks:Uint8Array[]=[];for await(const c of item.stream)chunks.push(c);
   const record=JSON.parse(Buffer.concat(chunks).toString("utf8"));
   let map:any={},mapValid=true;try{map=JSON.parse(process.env.KIWIFY_PRODUCT_MAP||"{}");}catch{mapValid=false;}
   result.record={ok:true,hasCustomerEmail:typeof record.customerEmail==="string",productIdPresent:typeof record.productId==="string",state:record.state??null,mapValid,productMapped:!!map[record.productId]};
   if(typeof record.customerEmail==="string"){
    try{const purchases=await purchasesFor(record.customerEmail);result.purchaseLookup={ok:true,count:purchases.length};}
    catch(e:any){result.purchaseLookup={ok:false,error:e?.name||"Error",message:String(e?.message||"").slice(0,160)};}
   }
  }else result.record={skipped:true};
 }catch(e:any){result.blobList={ok:false,error:e?.name||"Error",message:String(e?.message||"").slice(0,160)};}
 return res.status(200).json(result);
}
