import { get } from "@vercel/blob";
import { Readable } from "node:stream";
import { customerFromRequest,purchasesFor } from "../../lib/customer.js";
export default async function handler(req:any,res:any){
 res.setHeader("Cache-Control","private, no-store");
 if(req.method!=="GET")return res.status(405).json({error:"Método não permitido."});
 const email=customerFromRequest(req);if(!email)return res.status(401).json({error:"Faça login novamente."});
 const productId=String(req.query.productId||"");
 try{
  const purchases=await purchasesFor(email);
  if(!purchases.some(p=>p.productId===productId))return res.status(403).json({error:"Este e-book não está liberado para sua conta."});
  const map=JSON.parse(process.env.KIWIFY_PRODUCT_MAP||"{}"),entry=map[productId];
  if(!entry?.blobPath||!String(entry.blobPath).startsWith("ebooks/"))return res.status(404).json({error:"Arquivo ainda não cadastrado."});
  const file=await get(entry.blobPath,{access:"private",useCache:false});
  if(!file||file.statusCode!==200)return res.status(404).json({error:"Arquivo ainda não foi enviado."});
  res.setHeader("Content-Type",file.blob.contentType||"application/pdf");
  res.setHeader("Content-Disposition","inline; filename=\"ebook.pdf\"");
  res.setHeader("X-Content-Type-Options","nosniff");
  Readable.fromWeb(file.stream as any).pipe(res);
 }catch{return res.status(500).json({error:"Não foi possível abrir o e-book."});}
}
