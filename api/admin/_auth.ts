const env=(globalThis as any).process?.env||{};
const cookieName="__Host-dq_admin";
const enc=(s:string)=>btoa(unescape(encodeURIComponent(s))).replace(/=/g,"").replace(/\+/g,"-").replace(/\//g,"_");
const dec=(s:string)=>decodeURIComponent(escape(atob(s.replace(/-/g,"+").replace(/_/g,"/"))));
async function signature(value:string){const secret=env.ADMIN_SESSION_SECRET;if(!secret)throw new Error("ADMIN_SESSION_SECRET não configurado");const key=await crypto.subtle.importKey("raw",new TextEncoder().encode(secret),{name:"HMAC",hash:"SHA-256"},false,["sign"]);const bytes=new Uint8Array(await crypto.subtle.sign("HMAC",key,new TextEncoder().encode(value)));return enc(String.fromCharCode(...bytes));}
export async function makeSession(){const payload=enc(JSON.stringify({exp:Date.now()+8*60*60*1000}));return payload+"."+await signature(payload);}
export async function validSession(req:any){try{const raw=String(req.headers.cookie||"").split(";").map((x:string)=>x.trim()).find((x:string)=>x.startsWith(cookieName+"="))?.slice(cookieName.length+1);if(!raw)return false;const [payload,sig]=raw.split(".");if(!payload||!sig||sig!==await signature(payload))return false;return JSON.parse(dec(payload)).exp>Date.now()}catch{return false}}
export function cookie(value:string,maxAge:number){return cookieName+"="+value+"; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age="+maxAge;}
export function clearCookie(){return cookie("",0);}
export function configured(){return Boolean(env.ADMIN_USERNAME&&env.ADMIN_PASSWORD&&env.ADMIN_SESSION_SECRET);}
