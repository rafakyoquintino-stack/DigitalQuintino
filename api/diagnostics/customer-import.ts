import { normalizeEmail, validEmail, customerFromRequest, purchasesFor } from "../../lib/customer.js";
export default function handler(req:any,res:any){
 res.setHeader("Cache-Control","no-store");
 if(req.method!=="GET")return res.status(405).json({error:"Método não permitido."});
 return res.status(200).json({ok:true,imports:{normalizeEmail:typeof normalizeEmail,validEmail:typeof validEmail,customerFromRequest:typeof customerFromRequest,purchasesFor:typeof purchasesFor}});
}
