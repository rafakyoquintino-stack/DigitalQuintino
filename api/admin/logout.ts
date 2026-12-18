import {clearCookie} from "./_auth";
export default function handler(req:any,res:any){res.setHeader("Cache-Control","no-store");if(req.method!=="POST"){res.setHeader("Allow","POST");return res.status(405).json({error:"Método não permitido."})}res.setHeader("Set-Cookie",clearCookie());return res.status(200).json({ok:true})}
