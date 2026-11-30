function json(data,status=200){
  return new Response(JSON.stringify(data),{status,headers:{
    "Content-Type":"application/json; charset=utf-8",
    "Cache-Control":"no-store",
    "Access-Control-Allow-Origin":"https://kasuhanet.store",
    "Vary":"Origin"
  }});
}
function maskName(value){
  const clean=String(value||"").trim().replace(/\s+/g," ");
  if(!clean)return "Customer";
  return clean.split(" ").map(part=>{
    const chars=Array.from(part);
    if(chars.length<=1)return chars[0]||"*";
    return chars.slice(0,Math.min(4,chars.length)).join("")+"***";
  }).join(" ");
}
export async function onRequestGet({env}){
  if(!env.DB)return json({error:"Database unavailable"},503);
  try{
    const result=await env.DB.prepare(`
      SELECT customer_name, description, paid_at
      FROM sales_invoices
      WHERE payment_status='paid'
      ORDER BY COALESCE(paid_at,issued_at) DESC
      LIMIT 20
    `).all();
    const purchases=(result.results||[]).map(row=>({
      name:maskName(row.customer_name),
      package:String(row.description||"Website package"),
      paidAt:row.paid_at||null
    }));
    return json({purchases});
  }catch{
    return json({error:"Unable to retrieve verified purchases"},500);
  }
}
