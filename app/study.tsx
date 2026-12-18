'use client'
import {useState,useEffect,useRef} from 'react'
import {Pencil,Eraser,Download,Undo2,BookOpen,Sparkles} from 'lucide-react'
export function Review({body}:{body:string}){
 const [mode,set]=useState(''),[summary,S]=useState(''),[answers,A]=useState<Record<number,string>>({}),[done,D]=useState(false)
 const lines=body.split(/\n+|(?<=[.!?])\s+/).map(x=>x.trim()).filter(Boolean)
 const terms=(s:string)=>s.toLowerCase().match(/[\p{L}\p{N}]{4,}/gu)?.filter(w=>!'this that with from when which what where these have been into their they also then than there think does each about using'.split(' ').includes(w))||[]
 const counts=new Map<string,number>()
 lines.forEach(l=>new Set(terms(l)).forEach(w=>counts.set(w,(counts.get(w)||0)+1)))
 const rank=(w:string)=>counts.get(w)||0
 const best=lines.map((text,i)=>({text,i,score:terms(text).reduce((a,w)=>a+rank(w),0)/Math.sqrt(text.length)})).sort((a,b)=>b.score-a.score)
 const seen=new Set<string>(),questions=best.flatMap(({text})=>{
 const word=terms(text).sort((a,b)=>rank(b)-rank(a)).find(w=>!seen.has(w))
 if(!word||text.length<15)return []
 seen.add(word);return [{word,prompt:text.replace(new RegExp('(?<![\\p{L}\\p{N}])'+word+'(?![\\p{L}\\p{N}])','giu'),'_____')}]
 }).slice(0,5)
 async function summarize(){
 set('summary');S('Preparing the on-device model…')
 try{let model=await (window as any).Summarizer.create({type:'key-points',format:'plain-text',length:'short'});try{S(await model.summarize(body))}finally{model.destroy()}}catch{S('AI is unavailable in this browser. Choose Key points to review the original text.')}
 }
 return <div className="review"><div className="tools"><button onClick={()=>set('key')}><BookOpen/>Key points</button><button onClick={()=>set('quiz')}>Practice quiz</button>{typeof window!=='undefined'&&'Summarizer' in window&&<button onClick={summarize}><Sparkles/>AI summary</button>}</div>
 {mode==='key'&&<ul>{best.slice(0,3).sort((a,b)=>a.i-b.i).map(x=><li key={x.i}>{x.text}</li>)}</ul>}
 {mode==='summary'&&<p style={{whiteSpace:'pre-wrap'}}>{summary}</p>}
 {mode==='quiz'&&(questions.length?<form onSubmit={e=>{e.preventDefault();D(true)}}>{questions.map(({word,prompt},i)=><div key={i}>{prompt}<input required aria-label={'Missing word '+(i+1)} placeholder="Missing word" disabled={done} value={answers[i]||''} onChange={e=>A({...answers,[i]:e.target.value})}/>{done&&<strong>{answers[i].trim().toLowerCase()===word?'Correct':'Answer — '+word}</strong>}</div>)}{done?<button type="button" onClick={()=>{A({});D(false)}}>Try again</button>:<button className="primary">Check answers</button>}</form>:<p>Add longer sentences to generate questions.</p>)}</div>
}
type Stroke={id:string,color:string,points:number[][]}
export function Board({room}:{room:string}){
 const canvas=useRef<HTMLCanvasElement>(null),draft=useRef<Stroke|null>(null),[color,C]=useState('#26233d'),[error,F]=useState(''),[strokes,R]=useState<Stroke[]>([]),pending=useRef(0),version=useRef(0)
 function draw(){
 const ctx=canvas.current?.getContext('2d');if(!ctx)return
 ctx.fillStyle='white';ctx.fillRect(0,0,1200,720)
 for(const s of [...strokes,draft.current]){
 if(!s?.points?.length)continue
 ctx.beginPath();ctx.lineCap=ctx.lineJoin='round';ctx.strokeStyle=s.color;ctx.lineWidth=s.color==='#ffffff'?32:5
 const [x,y]=s.points[0];ctx.moveTo(x,y);ctx.lineTo(x+.1,y)
 for(const [a,b] of s.points)ctx.lineTo(a,b)
 ctx.stroke()
 }
 }
 useEffect(draw,[strokes])
 useEffect(()=>{let active=true
 async function sync(){if(pending.current)return;let v=++version.current
 try{let r=await fetch('/api?board=1&space='+room,{cache:'no-store'});if(!r.ok)throw Error()
 let rows=await r.json() as any[]
 if(active&&v===version.current)R(rows.reverse().map((x:any)=>JSON.parse(x.data)))
 }catch{if(active)F('Unable to refresh the board. Retrying…')}}
 sync();let interval=setInterval(sync,2000);return()=>{active=false;clearInterval(interval)}},[room])
 async function send(s:Stroke){
 pending.current++;version.current++;R(a=>[...a,s]);F('')
 try{let form=new FormData();form.set('kind','stroke');form.set('space',room);form.set('data',JSON.stringify(s))
 let r=await fetch('/api',{method:'POST',body:form});if(!r.ok)throw Error()
 }catch{F('Stroke could not be saved. Please redraw it.')}finally{pending.current--}
 }
 function point(e:React.PointerEvent<HTMLCanvasElement>){let b=e.currentTarget.getBoundingClientRect();return [Math.round((e.clientX-b.left)*1200/b.width),Math.round((e.clientY-b.top)*720/b.height)]}
 function finish(){let s=draft.current;draft.current=null;if(s)send(s)}
 return <div><div className="tools">{['#26233d','#7051df','#de5351','#16826b','#ffffff'].map((c,i)=><button key={c} title={['Ink','Purple','Red','Green','Eraser'][i]} className={color===c?'chosen':''} onClick={()=>C(c)}>{i===4?<Eraser/>:<Pencil color={c}/>}</button>)}<button onClick={()=>{let a=document.createElement('a');a.href=canvas.current!.toDataURL();a.download='study-board.png';a.click()}}><Download/>PNG</button></div>
 <canvas width="1200" height="720" ref={canvas} aria-label="Shared drawing board" onPointerDown={e=>{if(!e.isPrimary)return;e.currentTarget.setPointerCapture(e.pointerId);draft.current={id:crypto.randomUUID(),color,points:[point(e)]};draw()}} onPointerMove={e=>{if(e.isPrimary&&draft.current&&draft.current.points.length<4000){draft.current.points.push(point(e));draw()}}} onPointerUp={e=>{if(e.isPrimary)finish()}} onPointerCancel={finish}/>
 <p>{error||'Shared with this room · Refreshes every 2 seconds · Latest 500 strokes'}</p></div>
}
