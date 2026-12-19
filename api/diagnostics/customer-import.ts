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
   try{
    const item=await get(blobs.blobs[0].pathname,{access:"private"});
    const chunks:Uint8Array[]=[];for await(const c of item.stream)chunks.push(c);
    const record=JSON.parse(Buffer.concat(chunks).toString("utf8"));
    result.record={ok:true,keys:Object.keys(record),hasCustomerEmail:typeof record.customerEmail==="string",productId:typeof record.productId==="string"?record.productId:null,state:record.state??null,hasOrderId:!!record.orderId,hasReceivedAt:!!record.receivedAt};
   }catch(e:any){result.record={ok:false,error:e?.name||"Error",message:String(e?.message||"").slice(0,160)};}
  }else result.record={skipped:true};
 }catch(e:any){result.blobList={ok:false,error:e?.name||"Error",message:String(e?.message||"").slice(0,160)};}
 return res.status(200).json(result);
}
