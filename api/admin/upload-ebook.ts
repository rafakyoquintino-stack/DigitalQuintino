import { createHmac, timingSafeEqual } from "node:crypto";
import { put } from "@vercel/blob";
export const config={api:{bodyParser:false}};
function adminOk(req:any){
 try{
  const env=process.env;if(!env.ADMIN_SESSION_SECRET)return false;
  const raw=String(req.headers.cookie||"").split(";").map((v:string)=>v.trim()).find((v:string)=>v.startsWith("dq_admin="))?.slice(9);
  if(!raw)return false;const [payload,sig]=raw.split(".");if(!payload||!sig)return false;
  const expected=createHmac("sha256",env.ADMIN_SESSION_SECRET).update(payload).digest();
  const actual=Buffer.from(sig,"base64url");
  if(actual.length!==expected.length||!timingSafeEqual(actual,expected))return false;
  const data=JSON.parse(Buffer.from(payload,"base64url").toString("utf8"));return Number(data.exp)>Date.now();
 }catch{return false;}
}
export default async function handler(req:any,res:any){
 res.setHeader("Cache-Control","no-store");
 if(req.method!=="POST"){res.setHeader("Allow","POST");return res.status(405).json({error:"Método não permitido."});}
 if(!adminOk(req))return res.status(401).json({error:"Acesso administrativo necessário."});
 const bookId=String(req.headers["x-book-id"]||"");
 if(!/^\d{1,12}$/.test(bookId))return res.status(400).json({error:"ID de e-book inválido."});
 if(req.headers["content-type"]!=="application/pdf")return res.status(415).json({error:"Envie um arquivo PDF."});
 const chunks:Buffer[]=[];let size=0;
 try{
  for await(const chunk of req){const part=Buffer.isBuffer(chunk)?chunk:Buffer.from(chunk);size+=part.length;if(size>4*1024*1024)return res.status(413).json({error:"O PDF deve ter até 4 MB."});chunks.push(part);}
  if(!size)return res.status(400).json({error:"Arquivo vazio."});
  const blob=await put("ebooks/"+bookId+".pdf",Buffer.concat(chunks),{access:"private",addRandomSuffix:false,allowOverwrite:true,contentType:"application/pdf",cacheControlMaxAge:0});
  return res.status(200).json({ok:true,pathname:blob.pathname});
 }catch{return res.status(500).json({error:"Não foi possível armazenar o PDF privado."});}
}
