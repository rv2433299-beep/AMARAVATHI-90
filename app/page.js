
'use client';
import {useEffect,useMemo,useState} from 'react';
import {supabase} from '../lib/supabase';

export default function Page(){
 const [user,setUser]=useState(null);const [email,setEmail]=useState('');const [password,setPassword]=useState('');
 const [workers,setWorkers]=useState([]);const [attendance,setAttendance]=useState({});
 const [dept,setDept]=useState('All');const [sup,setSup]=useState('All');const [search,setSearch]=useState('');
 const [date,setDate]=useState(new Date().toISOString().slice(0,10));const [live,setLive]=useState('Connecting');
 const [feed,setFeed]=useState([]);

 async function load(){
   const {data:w}=await supabase.from('workers').select('id,full_name,department_id,supervisor_id,departments(name),profiles!workers_supervisor_id_fkey(full_name)').order('full_name').range(0,5999);
   setWorkers(w||[]);
   const {data:a}=await supabase.from('attendance').select('*').eq('attendance_date',date);
   const map={};(a||[]).forEach(x=>map[x.worker_id]=x.status);setAttendance(map);
 }
 useEffect(()=>{supabase.auth.getUser().then(({data})=>setUser(data.user));},[]);
 useEffect(()=>{if(!user)return;load();
   const ch=supabase.channel('attendance-live')
    .on('postgres_changes',{event:'*',schema:'public',table:'attendance'},payload=>{
      const r=payload.new; if(r.attendance_date===date) setAttendance(p=>({...p,[r.worker_id]:r.status}));
      setFeed(f=>[{time:new Date().toLocaleTimeString(),text:`Worker ${r.worker_id} marked ${r.status}`},...f].slice(0,20));
    }).subscribe(s=>setLive(s==='SUBSCRIBED'?'LIVE':'Connecting'));
   return ()=>supabase.removeChannel(ch);
 },[user,date]);

 const departments=['All',...new Set(workers.map(w=>w.departments?.name).filter(Boolean))];
 const supervisors=['All',...new Set(workers.filter(w=>dept==='All'||w.departments?.name===dept).map(w=>w.profiles?.full_name).filter(Boolean))];
 const filtered=workers.filter(w=>(dept==='All'||w.departments?.name===dept)&&(sup==='All'||w.profiles?.full_name===sup)&&(w.full_name.toLowerCase().includes(search.toLowerCase())||w.id.includes(search)));
 const counts=useMemo(()=>{let c={present:0,absent:0,leave:0,half_day:0};Object.values(attendance).forEach(s=>c[s]!==undefined&&c[s]++);return c;},[attendance]);

 async function mark(w,status){
   setAttendance(p=>({...p,[w.id]:status}));
   const {error}=await supabase.from('attendance').upsert({worker_id:w.id,attendance_date:date,status,created_by:user.id,updated_by:user.id},{onConflict:'worker_id,attendance_date'});
   if(error) alert(error.message);
 }
 function downloadExcel(monthly=false){
   let rows=monthly?[['Worker ID','Name','Department','Supervisor','Present','Absent','Leave','Half Day']]:[['Worker ID','Name','Department','Supervisor','Date','Status']];
   filtered.forEach(w=>rows.push(monthly?[w.id,w.full_name,w.departments?.name,w.profiles?.full_name,attendance[w.id]==='present'?1:0,attendance[w.id]==='absent'?1:0,attendance[w.id]==='leave'?1:0,attendance[w.id]==='half_day'?1:0]:[w.id,w.full_name,w.departments?.name,w.profiles?.full_name,date,attendance[w.id]||'not_marked']));
   const csv=rows.map(r=>r.map(x=>`"${x??''}"`).join(',')).join('\n');
   const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv'}));a.download=monthly?'Amaravathi_Textiles_Monthly_Attendance.csv':`Amaravathi_Textiles_Daily_Attendance_${date}.csv`;a.click();
 }
 if(!user)return <main style={{maxWidth:380,margin:'60px auto',background:'#fff',padding:24,borderRadius:12}}><h2>AMARAVATHI Textiles</h2><input placeholder='Email' style={{width:'100%',padding:10,margin:'8px 0'}} onChange={e=>setEmail(e.target.value)}/><input type='password' placeholder='Password' style={{width:'100%',padding:10,margin:'8px 0'}} onChange={e=>setPassword(e.target.value)}/><button style={{width:'100%',padding:11,background:'#1455d9',color:'#fff',border:0,borderRadius:8}} onClick={async()=>{const {data,error}=await supabase.auth.signInWithPassword({email,password});error?alert(error.message):setUser(data.user);}}>Login</button></main>;
 return <main style={{maxWidth:1200,margin:'0 auto',padding:20}}>
  <h1>AMARAVATHI Textiles <span style={{color:'green',fontSize:14}}>● {live}</span></h1>
  <p>Total: {workers.length} | Present: {counts.present} | Absent: {counts.absent} | Leave: {counts.leave} | Half Day: {counts.half_day}</p>
  <div style={{display:'flex',gap:8,flexWrap:'wrap',margin:'16px 0'}}>
   <input type='date' value={date} onChange={e=>setDate(e.target.value)}/>
   <select value={dept} onChange={e=>{setDept(e.target.value);setSup('All');}}>{departments.map(d=><option key={d}>{d}</option>)}</select>
   <select value={sup} onChange={e=>setSup(e.target.value)}>{supervisors.map(s=><option key={s}>{s}</option>)}</select>
   <input placeholder='Search worker' onChange={e=>setSearch(e.target.value)}/>
   <button onClick={()=>downloadExcel(false)}>Daily Excel</button><button onClick={()=>downloadExcel(true)}>Monthly Excel</button>
   <button onClick={async()=>{await supabase.auth.signOut();setUser(null);}}>Logout</button>
  </div>
  <div style={{background:'#fff',borderRadius:12,padding:16}}>
   {filtered.slice(0,50).map(w=><div key={w.id} style={{display:'flex',justifyContent:'space-between',padding:'10px 0',borderBottom:'1px solid #eee'}}><span><b>{w.full_name}</b><br/><small>{w.departments?.name} • {w.profiles?.full_name}</small></span><span>{['present','absent','leave','half_day'].map(s=><button key={s} onClick={()=>mark(w,s)} style={{marginLeft:6,background:attendance[w.id]===s?'#1455d9':'#eee',color:attendance[w.id]===s?'#fff':'#111',border:0,padding:'7px 10px',borderRadius:20}}>{s}</button>)}</span></div>)}
   <p>Showing {Math.min(50,filtered.length)} of {filtered.length} filtered workers</p>
  </div>
  <h3>Live Activity</h3>{feed.map((f,i)=><p key={i}>{f.time} - {f.text}</p>)}
 </main>;
}
