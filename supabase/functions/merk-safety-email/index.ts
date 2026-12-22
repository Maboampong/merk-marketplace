Deno.serve(async (req) => {
 const secret=Deno.env.get('MERK_ALERT_WEBHOOK_SECRET');
 if(req.method!=='POST'||!secret||req.headers.get('x-merk-alert-secret')!==secret) return new Response('Unauthorized',{status:401});
 const payload=await req.json();
 const a=payload.record;
 if(payload.type!=='INSERT'||payload.table!=='merk_safety_alerts'||payload.schema!=='public'||!a?.id) return new Response('Invalid event',{status:400});
 const key=Deno.env.get('RESEND_API_KEY'), to=Deno.env.get('MERK_ALERT_EMAIL'), from=Deno.env.get('MERK_ALERT_FROM');
 if(!key||!to||!from) return new Response('Email configuration missing',{status:503});
 const result=await fetch('https://api.resend.com/emails',{method:'POST',headers:{Authorization:`Bearer ${key}`,'Content-Type':'application/json','Idempotency-Key':`merk-alert/${a.id}`},body:JSON.stringify({from,to:[to],subject:'MERK safety alert — review required',text:`User: ${a.display_name}\nUID: ${a.user_id}\nType: ${a.kind}\nReason: ${a.reason}\nListing: ${a.listing_id||'N/A'}\nReview in MERK > My MERK > User Management & Safety. This is an allegation, not a confirmed violation.`})});
 return new Response(result.ok?'Sent':'Email provider rejected request',{status:result.ok?200:502});
});
