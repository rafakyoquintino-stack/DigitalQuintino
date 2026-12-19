import { get, list, put } from "@vercel/blob";
export default function handler(req:any,res:any){
 res.setHeader("Cache-Control","no-store");
 if(req.method!=="GET")return res.status(405).json({error:"Método não permitido."});
 return res.status(200).json({ok:true,imports:{get:typeof get,list:typeof list,put:typeof put}});
}
