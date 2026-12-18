import {env} from 'cloudflare:workers'
export async function POST(req:Request){
 const form=await req.formData(),space=String(form.get('space')),kind=String(form.get('kind')),data=String(form.get('data')),file=form.get('file'),db=env.DB!
 if(!/^[a-f0-9-]{36}$/.test(space)||data.length>80000||!['note','room','message','task','stroke'].includes(kind))return new Response(null,{status:400})
 let obj
 try{obj=JSON.parse(data)}catch{return new Response(null,{status:400})}
 if(!obj||typeof obj!=='object'||Array.isArray(obj)||Object.entries(obj).some(([k,v])=>k!=='points'&&v!==null&&typeof v!=='string'))return new Response(null,{status:400})
 if(kind==='stroke'&&(!Array.isArray(obj.points)||obj.points.length>4000||!obj.points.every((p:any)=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite))||!/^#[0-9a-f]{6}$/.test(obj.color)))return new Response(null,{status:400})
 const id=crypto.randomUUID()
 if(file instanceof File){
 if(file.size>15000000||!['application/pdf','image/jpeg','image/png','text/plain'].includes(file.type))return new Response(null,{status:415})
 await env.BUCKET!.put(id,file.stream(),{httpMetadata:{contentType:file.type}})
 }
 await db.prepare('insert into items values(?,?,?,?,?)').bind(id,space,kind,data,Date.now()).run()
 return Response.json({id})
}
export async function GET(req:Request){
 const p=new URL(req.url).searchParams,id=p.get('id'),space=p.get('space'),db=env.DB!
 if(id){
 const row=await db.prepare("select id,data,time,kind from items where id=? and kind='note'").bind(id).first()
 if(!row)return new Response(null,{status:404})
 if(p.has('file')){
 const f=await env.BUCKET!.get(id)
 return f?new Response(f.body,{headers:{'Content-Type':f.httpMetadata!.contentType!,'X-Content-Type-Options':'nosniff','Content-Security-Policy':"sandbox"}}):new Response(null,{status:404})
 }
 return Response.json(row)
 }
 const rows=await db.prepare('select id,data,kind,time from items where space=? and (kind=\'stroke\')=? order by time desc limit 500').bind(space,p.has('board')?1:0).all()
 return Response.json(rows.results,{headers:{'Cache-Control':'no-store'}})
}
export async function DELETE(req:Request){
 const p=new URL(req.url).searchParams
 const row=await env.DB!.prepare('delete from items where id=? and space=? returning id').bind(p.get('id'),p.get('space')).first()
 if(row)await env.BUCKET!.delete(String(row.id))
 return Response.json(!!row)
}
