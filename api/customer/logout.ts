export default function handler(req:any,res:any){
 res.setHeader("Cache-Control","no-store");
 if(req.method!=="POST")return res.status(405).json({error:"Método não permitido."});
 res.setHeader("Set-Cookie","dq_customer=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0");
 return res.status(200).json({ok:true});
}
