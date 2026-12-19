import { normalizeEmail, validEmail, purchasesFor, putJson, challengePath, newOtp, otpHash } from "../../lib/customer.js";
export default async function handler(req:any,res:any){
 res.setHeader("Cache-Control","no-store");
 if(req.method!=="POST")return res.status(405).json({error:"Método não permitido."});
 const email=normalizeEmail(req.body?.email);
 if(!validEmail(email))return res.status(400).json({error:"Informe um e-mail válido."});
 if(!process.env.CUSTOMER_AUTH_SECRET||!process.env.RESEND_API_KEY||!process.env.RESEND_FROM_EMAIL)return res.status(503).json({error:"A autenticação por e-mail ainda não está configurada."});
 try{
  const purchases=await purchasesFor(email);
  if(purchases.length){
   const code=newOtp();
   await putJson(challengePath(email),{email,codeHash:otpHash(email,code),expiresAt:Date.now()+10*60*1000,attempts:0,createdAt:Date.now()});
   const response=await fetch("https://api.resend.com/emails",{method:"POST",headers:{"Authorization":"Bearer "+process.env.RESEND_API_KEY,"Content-Type":"application/json"},body:JSON.stringify({from:process.env.RESEND_FROM_EMAIL,to:[email],subject:"Seu código de acesso — DigitalQuintino",text:"Seu código de acesso é "+code+". Ele expira em 10 minutos. Se você não solicitou este código, ignore esta mensagem."})});
   if(!response.ok)return res.status(502).json({error:"Não foi possível enviar o e-mail. Verifique a configuração do remetente."});
  }
  return res.status(200).json({ok:true,message:"Se este e-mail tiver uma compra aprovada, enviaremos um código de acesso."});
 }catch{return res.status(500).json({error:"Não foi possível processar a solicitação."});}
}
