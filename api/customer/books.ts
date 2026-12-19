import { customerFromRequest,purchasesFor } from "../../lib/customer.js";
export default async function handler(req:any,res:any){
 res.setHeader("Cache-Control","no-store");
 if(req.method!=="GET")return res.status(405).json({error:"Método não permitido."});
 const email=customerFromRequest(req);if(!email)return res.status(401).json({error:"Faça login para ver seus e-books."});
 try{
  const map=JSON.parse(process.env.KIWIFY_PRODUCT_MAP||"{}");
  const purchases=await purchasesFor(email);
  const books=purchases.map(p=>({...(map[p.productId]||{}),productId:p.productId,orderId:p.orderId})).filter(b=>b.bookId&&b.blobPath);
  return res.status(200).json({books});
 }catch{return res.status(500).json({error:"Não foi possível carregar seus e-books."});}
}
