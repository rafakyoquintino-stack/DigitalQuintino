import { timingSafeEqual } from "node:crypto";
import { normalizeEmail,validEmail,getJson,putJson,challengePath,otpHash,setCustomerCookie,purchasesFor } from "../../lib/customer.js";
export default async function handler(req:any,res:any){
 res.setHeader("Cache-Control","no-store");
 if(req.method!=="POST")return res.status(405).json({error:"Método não permitido."});
 const email=normalizeEmail(req.body?.email),code=String(req.body?.code||"").trim();
 if(!validEmail(email)||!/^\d{6}$/.test(code))return res.status(400).json({error:"E-mail ou código inválido."});
 try{
  const path=challengePath(email),challenge=await getJson(path);
  if(!challenge||challenge.expiresAt<Date.now()||challenge.attempts>=5)return res.status(401).json({error:"Código expirado ou inválido. Solicite outro."});
  const expected=Buffer.from(challenge.codeHash,"hex"),actual=Buffer.from(otpHash(email,code),"hex");
  if(expected.length!==actual.length||!timingSafeEqual(expected,actual)){
   challenge.attempts++;await putJson(path,challenge);return res.status(401).json({error:"Código incorreto."});
  }
  const purchases=await purchasesFor(email);
  if(!purchases.length)return res.status(403).json({error:"Nenhuma compra liberada foi encontrada."});
  await putJson(path,{usedAt:Date.now(),expiresAt:0,attempts:5});
  setCustomerCookie(res,email);
  return res.status(200).json({ok:true});
 }catch{return res.status(500).json({error:"Não foi possível validar o acesso."});}
}
