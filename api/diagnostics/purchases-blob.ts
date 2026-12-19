import { list, get } from "@vercel/blob";
export default async function handler(req:any,res:any){
 res.setHeader("Cache-Control","no-store");
 if(req.method!=="GET")return res.status(405).json({error:"Método não permitido."});
 try{
  const result=await list({prefix:"kiwify-events/",limit:5});
  let sampleGet="not-tested";
  if(result.blobs.length){
   try{
    const item=await get(result.blobs[0].pathname,{access:"private"});
    sampleGet=item?{statusCode:item.statusCode,hasStream:!!item.stream}:"null";
   }catch(e:any){sampleGet={error:e?.name||"Error",message:String(e?.message||"").slice(0,180)};}
  }
  return res.status(200).json({ok:true,count:result.blobs.length,hasMore:!!result.hasMore,sampleGet});
 }catch(e:any){
  return res.status(500).json({ok:false,error:e?.name||"Error",message:String(e?.message||"").slice(0,180)});
 }
}
