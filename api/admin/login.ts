import {createHmac,timingSafeEqual} from "node:crypto";
export default function handler(req:any,res:any){
 res.setHeader("Cache-Control","no-store");
 if(req.method!=="POST"){res.setHeader("Allow","POST");return res.status(405).json({error:"Método não permitido."});}
 const env=process.env;
 if(!env.ADMIN_USERNAME||!env.ADMIN_PASSWORD||!env.ADMIN_SESSION_SECRET)return res.status(503).json({error:"Configure as três variáveis de administrador na Vercel."});
 const body=typeof req.body==="string"?JSON.parse(req.body||"{}"):(req.body||{});
 if(body.username!==env.ADMIN_USERNAME||body.password!==env.ADMIN_PASSWORD)return res.status(401).json({error:"Usuário ou senha incorretos."});
 const payload=Buffer.from(JSON.stringify({exp:Date.now()+8*60*60*1000})).toString("base64url");
 const sig=createHmac("sha256",env.ADMIN_SESSION_SECRET).update(payload).digest("base64url");
 res.setHeader("Set-Cookie","dq_admin="+payload+"."+sig+"; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=28800");
 return res.status(200).json({ok:true});
}