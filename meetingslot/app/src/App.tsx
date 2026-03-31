import { useState, useEffect, useMemo, useCallback, useRef } from "react";

// ═══════════════════════════════════════════════════════════
// TYPES
// ═══════════════════════════════════════════════════════════
type Department = "PMO" | "Datos" | "Cliente" | "Arquitectura";
type EventType = "busy" | "tentative" | "free" | "outOfOffice";
type Locale = "es" | "en";
type View = "search" | "calendar" | "people" | "settings";

interface Person { id: string; name: string; role: string; department: Department; email: string; }
interface CalendarEvent { id: string; personId: string; title: string; start: Date; end: Date; isAllDay: boolean; type: EventType; }
interface MeetingSlotResult { start: Date; end: Date; availableCount: number; totalCount: number; availableParticipants: string[]; unavailableParticipants: string[]; score: number; warnings: string[]; }
interface ParticipantSelection { personId: string; required: boolean; }
interface DateExclusion { id: string; start: string; end: string; label: string; }
interface Holiday { date: Date; name: string; nameEn: string; scope: "national" | "regional"; }
// Recurring time blocks — flexible scope: list of personIds and/or departments
interface TimeBlock { id: string; label: string; timeStart: string; timeEnd: string; days: number[]; personIds: string[]; deptIds: Department[]; } // days: 1=Mon..5=Fri, [] = every day. personIds+deptIds: who it applies to. Both empty = everyone

// Suspect free day warning
interface DaySuspect { date: Date; personId: string; freeSlots: number; }

// ═══════════════════════════════════════════════════════════
// DATA
// ═══════════════════════════════════════════════════════════
const people: Person[] = [
  { id:"pmo-01", name:"Laura Martínez", role:"Directora PMO", department:"PMO", email:"laura.martinez@oficinas.sl" },
  { id:"pmo-02", name:"Carlos Ruiz", role:"Coordinador de Proyectos", department:"PMO", email:"carlos.ruiz@oficinas.sl" },
  { id:"pmo-03", name:"Marta Soler", role:"Coordinadora de Proyectos", department:"PMO", email:"marta.soler@oficinas.sl" },
  { id:"pmo-04", name:"Javier Ortega", role:"Analista de Planificación", department:"PMO", email:"javier.ortega@oficinas.sl" },
  { id:"pmo-05", name:"Ana Belén Torres", role:"Gestora de Riesgos", department:"PMO", email:"anabelen.torres@oficinas.sl" },
  { id:"dat-01", name:"Pablo Navarro", role:"Responsable de Datos", department:"Datos", email:"pablo.navarro@oficinas.sl" },
  { id:"dat-02", name:"Elena García", role:"Ingeniera de Datos", department:"Datos", email:"elena.garcia@oficinas.sl" },
  { id:"dat-03", name:"Sergio Molina", role:"Analista de Datos", department:"Datos", email:"sergio.molina@oficinas.sl" },
  { id:"dat-04", name:"Lucía Fernández", role:"Científica de Datos", department:"Datos", email:"lucia.fernandez@oficinas.sl" },
  { id:"dat-05", name:"Raúl Herrero", role:"Ingeniero BI", department:"Datos", email:"raul.herrero@oficinas.sl" },
  { id:"cli-01", name:"Isabel Vidal", role:"Directora de Servicio al Cliente", department:"Cliente", email:"isabel.vidal@oficinas.sl" },
  { id:"cli-02", name:"Fernando López", role:"Gestor de Cuentas Senior", department:"Cliente", email:"fernando.lopez@oficinas.sl" },
  { id:"cli-03", name:"Patricia Moreno", role:"Gestora de Cuentas", department:"Cliente", email:"patricia.moreno@oficinas.sl" },
  { id:"cli-04", name:"Diego Sánchez", role:"Gestor de Cuentas", department:"Cliente", email:"diego.sanchez@oficinas.sl" },
  { id:"cli-05", name:"Carmen Roca", role:"Especialista de Onboarding", department:"Cliente", email:"carmen.roca@oficinas.sl" },
  { id:"cli-06", name:"Andrés Pascual", role:"Soporte Técnico", department:"Cliente", email:"andres.pascual@oficinas.sl" },
  { id:"cli-07", name:"Rosa Ibáñez", role:"Soporte Técnico", department:"Cliente", email:"rosa.ibanez@oficinas.sl" },
  { id:"cli-08", name:"Miguel Ángel Peris", role:"Analista de Satisfacción", department:"Cliente", email:"miguelangel.peris@oficinas.sl" },
  { id:"cli-09", name:"Nuria Blanch", role:"Coordinadora de Proyectos Cliente", department:"Cliente", email:"nuria.blanch@oficinas.sl" },
  { id:"cli-10", name:"Tomás Gil", role:"Gestor de Reclamaciones", department:"Cliente", email:"tomas.gil@oficinas.sl" },
  { id:"arq-01", name:"Adrián Campos", role:"Arquitecto Jefe", department:"Arquitectura", email:"adrian.campos@oficinas.sl" },
  { id:"arq-02", name:"Beatriz Llorens", role:"Arquitecta de Soluciones", department:"Arquitectura", email:"beatriz.llorens@oficinas.sl" },
  { id:"arq-03", name:"Víctor Puig", role:"Arquitecto de Infraestructura", department:"Arquitectura", email:"victor.puig@oficinas.sl" },
  { id:"arq-04", name:"Sandra Montes", role:"Arquitecta de Integración", department:"Arquitectura", email:"sandra.montes@oficinas.sl" },
  { id:"arq-05", name:"Héctor Reig", role:"Arquitecto de Seguridad", department:"Arquitectura", email:"hector.reig@oficinas.sl" },
];

const departments: Department[] = ["PMO", "Datos", "Cliente", "Arquitectura"];
const deptColors: Record<Department, string> = { PMO:"#2D5A3D", Datos:"#4A3D6B", Cliente:"#6B3D3D", Arquitectura:"#3D5A6B" };
const deptColorsBg: Record<Department, string> = { PMO:"#E8F0EB", Datos:"#ECEAF2", Cliente:"#F2EAEA", Arquitectura:"#EAF0F2" };
function getInitials(n: string) { const p = n.split(" "); return (p[0][0] + p[p.length-1][0]).toUpperCase(); }

const holidays: Holiday[] = [
  { date: new Date(2026,0,1), name:"Año Nuevo", nameEn:"New Year's Day", scope:"national" },
  { date: new Date(2026,0,6), name:"Epifanía del Señor", nameEn:"Epiphany", scope:"national" },
  { date: new Date(2026,2,19), name:"San José / Fallas", nameEn:"Saint Joseph / Fallas", scope:"regional" },
  { date: new Date(2026,3,2), name:"Jueves Santo", nameEn:"Holy Thursday", scope:"national" },
  { date: new Date(2026,3,3), name:"Viernes Santo", nameEn:"Good Friday", scope:"national" },
  { date: new Date(2026,3,6), name:"Lunes de Pascua", nameEn:"Easter Monday", scope:"regional" },
  { date: new Date(2026,4,1), name:"Fiesta del Trabajo", nameEn:"Labour Day", scope:"national" },
  { date: new Date(2026,5,24), name:"San Juan", nameEn:"Saint John's Day", scope:"regional" },
  { date: new Date(2026,7,15), name:"Asunción de la Virgen", nameEn:"Assumption of Mary", scope:"national" },
  { date: new Date(2026,9,9), name:"Día de la Comunitat Valenciana", nameEn:"Valencian Community Day", scope:"regional" },
  { date: new Date(2026,9,12), name:"Fiesta Nacional de España", nameEn:"National Day", scope:"national" },
  { date: new Date(2026,10,2), name:"Todos los Santos", nameEn:"All Saints' Day", scope:"national" },
  { date: new Date(2026,11,7), name:"Día de la Constitución", nameEn:"Constitution Day", scope:"national" },
  { date: new Date(2026,11,8), name:"Inmaculada Concepción", nameEn:"Immaculate Conception", scope:"national" },
  { date: new Date(2026,11,25), name:"Navidad", nameEn:"Christmas Day", scope:"national" },
];
function isHoliday(date: Date): Holiday | undefined {
  return holidays.find(h => h.date.getFullYear()===date.getFullYear() && h.date.getMonth()===date.getMonth() && h.date.getDate()===date.getDate());
}

function seededRandom(seed: number) { let s=seed; return()=>{s=(s*16807)%2147483647;return(s-1)/2147483646;}; }
const meetingTitles: Record<Department,string[]> = {
  PMO:["Seguimiento de proyectos","Comité de cambios","Revisión de riesgos","Planning semanal","Sync con dirección","Revisión de hitos"],
  Datos:["Daily datos","Revisión de pipelines","Sprint planning","Demo de dashboards","Sesión de calidad de datos","Retrospectiva"],
  Cliente:["Reunión de cuenta","Seguimiento de incidencias","Onboarding nuevo cliente","Review de satisfacción","Comité de servicio","Planning semanal"],
  Arquitectura:["Review de arquitectura","Sesión de diseño","Evaluación tecnológica","Sync con desarrollo","Comité de seguridad","Spike técnico"],
};

function generateEvents(): CalendarEvent[] {
  const events: CalendarEvent[] = []; const rand=seededRandom(42); let eid=0;
  const now=new Date(); const startDate=new Date(now);
  startDate.setDate(startDate.getDate()+((8-startDate.getDay())%7||7)); startDate.setHours(0,0,0,0);
  const vacations=[{personId:"cli-04",weekOffset:1,days:5},{personId:"dat-03",weekOffset:2,days:3},{personId:"arq-05",weekOffset:3,days:4}];
  for(const person of people){
    const titles=meetingTitles[person.department]; const vac=vacations.find(v=>v.personId===person.id);
    for(let week=0;week<4;week++){
      const ws=new Date(startDate); ws.setDate(ws.getDate()+week*7);
      if(vac&&vac.weekOffset===week){
        for(let d=0;d<vac.days&&d<5;d++){const day=new Date(ws);day.setDate(day.getDate()+d);if(isHoliday(day))continue;
          events.push({id:`e${++eid}`,personId:person.id,title:"Vacaciones",start:new Date(day.getFullYear(),day.getMonth(),day.getDate(),0,0),end:new Date(day.getFullYear(),day.getMonth(),day.getDate(),23,59),isAllDay:true,type:"outOfOffice"});}
        continue;}
      const mon=new Date(ws);
      if(!isHoliday(mon)){events.push({id:`e${++eid}`,personId:person.id,title:"Standup semanal",start:new Date(mon.getFullYear(),mon.getMonth(),mon.getDate(),9,0),end:new Date(mon.getFullYear(),mon.getMonth(),mon.getDate(),9,30),isAllDay:false,type:"busy"});}
      const fri=new Date(ws);fri.setDate(fri.getDate()+4);
      if(!isHoliday(fri)){events.push({id:`e${++eid}`,personId:person.id,title:"Revisión semanal",start:new Date(fri.getFullYear(),fri.getMonth(),fri.getDate(),16,0),end:new Date(fri.getFullYear(),fri.getMonth(),fri.getDate(),17,0),isAllDay:false,type:"busy"});}
      const extra=Math.floor(rand()*5)+1;
      for(let e=0;e<extra;e++){
        const dayOff=Math.floor(rand()*5);const day=new Date(ws);day.setDate(day.getDate()+dayOff);if(isHoliday(day))continue;
        if(rand()<0.05){events.push({id:`e${++eid}`,personId:person.id,title:"Formación interna",start:new Date(day.getFullYear(),day.getMonth(),day.getDate(),0,0),end:new Date(day.getFullYear(),day.getMonth(),day.getDate(),23,59),isAllDay:true,type:"busy"});continue;}
        const h=Math.floor(rand()*8)+9;const m=rand()<0.5?0:30;const dur=[30,60,60,90][Math.floor(rand()*4)];
        const st=new Date(day.getFullYear(),day.getMonth(),day.getDate(),h,m);const en=new Date(st.getTime()+dur*60000);if(en.getHours()>18)en.setHours(18,0,0,0);
        const types:EventType[]=["busy","busy","busy","tentative"];
        events.push({id:`e${++eid}`,personId:person.id,title:titles[Math.floor(rand()*titles.length)],start:st,end:en,isAllDay:false,type:types[Math.floor(rand()*types.length)]});
      }
    }
  }
  return events;
}

// ═══════════════════════════════════════════════════════════
// ENGINE
// ═══════════════════════════════════════════════════════════
function isWeekday(d:Date){const day=d.getDay();return day>=1&&day<=5;}
function rangesOverlap(aS:Date,aE:Date,bS:Date,bE:Date){return aS<bE&&aE>bS;}

function findSlots(participants:string[],requiredIds:string[],duration:number,searchFrom:Date,searchTo:Date,allEvents:CalendarEvent[],workingDaysOnly:boolean,timeStart:string,timeEnd:string,treatTentativeAsBusy:boolean,maxResults:number,exclusions:DateExclusion[],timeBlocks:TimeBlock[]):MeetingSlotResult[]{
  const[sh,sm]=timeStart.split(":").map(Number);const[eh,em]=timeEnd.split(":").map(Number);
  const requiredSet=new Set(requiredIds);const candidates:{start:Date;end:Date}[]=[];
  const cur=new Date(searchFrom);cur.setHours(0,0,0,0);
  while(cur<=searchTo){
    if(workingDaysOnly&&!isWeekday(cur)){cur.setDate(cur.getDate()+1);continue;}
    if(isHoliday(cur)){cur.setDate(cur.getDate()+1);continue;}
    const dayStr=cur.toISOString().split("T")[0];
    const excluded=exclusions.some(ex=>dayStr>=ex.start&&dayStr<=ex.end);
    if(excluded){cur.setDate(cur.getDate()+1);continue;}
    const rs=new Date(cur);rs.setHours(sh,sm,0,0);const re=new Date(cur);re.setHours(eh,em,0,0);let ss=new Date(rs);
    while(true){const se=new Date(ss.getTime()+duration*60000);if(se>re)break;candidates.push({start:new Date(ss),end:new Date(se)});ss=new Date(ss.getTime()+15*60000);}
    cur.setDate(cur.getDate()+1);
  }
  // Build a lookup: personId -> department
  const personDept:Record<string,Department>={};people.forEach(p=>{personDept[p.id]=p.department;});
  // Pre-compute which time blocks apply to which person
  const personBlocks:Record<string,TimeBlock[]>={};
  for(const pid of participants){
    const dept=personDept[pid];
    personBlocks[pid]=timeBlocks.filter(tb=>{
      if(tb.personIds.length===0&&tb.deptIds.length===0)return true; // applies to everyone
      if(tb.personIds.includes(pid))return true;
      if(tb.deptIds.includes(dept))return true;
      return false;
    });
  }
  const results:MeetingSlotResult[]=[];
  for(const slot of candidates){
    const avail:string[]=[];const unavail:string[]=[];
    const slotDay=slot.start.getDay(); // 0=Sun..6=Sat
    for(const pid of participants){
      const pEvents=allEvents.filter(e=>e.personId===pid);let busy=false;
      // Check recurring time blocks first
      for(const tb of (personBlocks[pid]||[])){
        if(tb.days.length>0&&!tb.days.includes(slotDay))continue;
        const[tbsh,tbsm]=tb.timeStart.split(":").map(Number);const[tbeh,tbem]=tb.timeEnd.split(":").map(Number);
        const tbStart=new Date(slot.start);tbStart.setHours(tbsh,tbsm,0,0);
        const tbEnd=new Date(slot.start);tbEnd.setHours(tbeh,tbem,0,0);
        if(rangesOverlap(slot.start,slot.end,tbStart,tbEnd)){busy=true;break;}
      }
      if(!busy){
        for(const ev of pEvents){
          if(ev.isAllDay&&ev.type!=="free"){if(ev.start.toDateString()===slot.start.toDateString()){busy=true;break;}}
          if(!rangesOverlap(slot.start,slot.end,ev.start,ev.end))continue;
          if(ev.type==="free")continue;if(ev.type==="busy"||ev.type==="outOfOffice"){busy=true;break;}
          if(ev.type==="tentative"&&treatTentativeAsBusy){busy=true;break;}
        }
      }
      if(busy)unavail.push(pid);else avail.push(pid);
    }
    const allRequired=requiredIds.every(id=>avail.includes(id));
    if(requiredIds.length>0&&!allRequired)continue;
    const total=participants.length;const ratio=total>0?avail.length/total:0;
    const reqRatio=requiredIds.length>0?avail.filter(id=>requiredSet.has(id)).length/requiredIds.length:1;
    const score=Math.round(ratio*60+reqRatio*40);
    // Detect suspect free days: if someone has 0 events on this day, warn
    const warnings:string[]=[];
    const slotDateStr=slot.start.toDateString();
    for(const pid of avail){
      const dayEvts=allEvents.filter(e=>e.personId===pid&&(e.start.toDateString()===slotDateStr||e.end.toDateString()===slotDateStr)&&e.type!=="free");
      if(dayEvts.length===0){
        const pName=people.find(p=>p.id===pid)?.name||pid;
        warnings.push(pName);
      }
    }
    results.push({start:slot.start,end:slot.end,availableCount:avail.length,totalCount:total,availableParticipants:avail,unavailableParticipants:unavail,score,warnings});
  }
  results.sort((a,b)=>b.score-a.score);
  return results.slice(0,maxResults);
}

// ═══════════════════════════════════════════════════════════
// i18n
// ═══════════════════════════════════════════════════════════
const T:Record<Locale,Record<string,string>>={
  es:{
    "app.subtitle":"Búsqueda inteligente de disponibilidad",
    "nav.search":"Búsqueda","nav.calendar":"Calendario","nav.people":"Personas","nav.settings":"Configuración",
    "search.participants":"Participantes","search.placeholder":"Buscar por nombre o departamento…",
    "search.required":"Req","search.optional":"Opc",
    "search.from":"Desde","search.to":"Hasta","search.duration":"Duración",
    "search.workingDays":"Solo días laborables","search.timeRange":"Franja horaria",
    "search.tentative":"Tentativo = ocupado","search.maxResults":"Máx. resultados",
    "search.button":"Buscar huecos","search.searching":"Buscando…","search.clear":"Limpiar",
    "results.title":"Resultados","results.empty":"No se encontraron huecos disponibles.",
    "results.emptyHint":"Prueba a ampliar el rango o reducir participantes requeridos.",
    "results.available":"disponibles","results.of":"de",
    "results.copy":"Copiar","results.copied":"¡Copiado!",
    "results.suspect":"Sin eventos ese día — ¿día libre no registrado?",
    "results.noSearch":"Selecciona participantes y busca huecos.","results.viewCal":"Ver",
    "calendar.prev":"←","calendar.next":"→","calendar.today":"Hoy","calendar.slots":"Huecos encontrados",
    "people.title":"Personas","people.all":"Todos",
    "settings.title":"Configuración","settings.holidays":"Festivos cargados",
    "settings.national":"Nacional","settings.regional":"C. Valenciana",
    "settings.language":"Idioma","settings.exclusions":"Exclusiones personalizadas",
    "settings.addExclusion":"Añadir exclusión","settings.noExclusions":"No hay exclusiones añadidas.",
    "settings.label":"Nombre","settings.remove":"Eliminar",
    "settings.timeBlocks":"Bloqueos horarios recurrentes",
    "settings.timeBlocks.hint":"Franjas horarias protegidas que el motor respeta al buscar huecos.",
    "settings.tb.label":"Nombre","settings.tb.from":"Desde","settings.tb.to":"Hasta",
    "settings.tb.scope":"Aplica a","settings.tb.days":"Días","settings.tb.add":"Añadir bloqueo",
    "settings.tb.none":"No hay bloqueos configurados.",
    "settings.tb.allDays":"Todos","settings.tb.everyday":"L-V",
    "settings.tb.all":"Todos","settings.tb.preset":"Presets",
    "day.1":"Lun","day.2":"Mar","day.3":"Mié","day.4":"Jue","day.5":"Vie",
    "dept.PMO":"PMO","dept.Datos":"Datos","dept.Cliente":"Cliente","dept.Arquitectura":"Arquitectura",
  },
  en:{
    "app.subtitle":"Smart availability search",
    "nav.search":"Search","nav.calendar":"Calendar","nav.people":"People","nav.settings":"Settings",
    "search.participants":"Participants","search.placeholder":"Search by name or department…",
    "search.required":"Req","search.optional":"Opt",
    "search.from":"From","search.to":"To","search.duration":"Duration",
    "search.workingDays":"Working days only","search.timeRange":"Time range",
    "search.tentative":"Tentative = busy","search.maxResults":"Max results",
    "search.button":"Find slots","search.searching":"Searching…","search.clear":"Clear",
    "results.title":"Results","results.empty":"No available slots found.",
    "results.emptyHint":"Try widening the search range or reducing required participants.",
    "results.available":"available","results.of":"of",
    "results.copy":"Copy","results.copied":"Copied!",
    "results.suspect":"No events that day — unregistered day off?",
    "results.noSearch":"Select participants and search for slots.","results.viewCal":"View",
    "calendar.prev":"←","calendar.next":"→","calendar.today":"Today","calendar.slots":"Found slots",
    "people.title":"People","people.all":"All",
    "settings.title":"Settings","settings.holidays":"Loaded holidays",
    "settings.national":"National","settings.regional":"C. Valenciana",
    "settings.language":"Language","settings.exclusions":"Custom exclusions",
    "settings.addExclusion":"Add exclusion","settings.noExclusions":"No exclusions added.",
    "settings.label":"Label","settings.remove":"Remove",
    "settings.timeBlocks":"Recurring time blocks",
    "settings.timeBlocks.hint":"Protected time slots the engine respects when searching.",
    "settings.tb.label":"Label","settings.tb.from":"From","settings.tb.to":"To",
    "settings.tb.scope":"Applies to","settings.tb.days":"Days","settings.tb.add":"Add block",
    "settings.tb.none":"No blocks configured.",
    "settings.tb.allDays":"All","settings.tb.everyday":"Mon-Fri",
    "settings.tb.all":"Everyone","settings.tb.preset":"Presets",
    "day.1":"Mon","day.2":"Tue","day.3":"Wed","day.4":"Thu","day.5":"Fri",
    "dept.PMO":"PMO","dept.Datos":"Data","dept.Cliente":"Client","dept.Arquitectura":"Architecture",
  },
};

// ═══════════════════════════════════════════════════════════
// UTILS
// ═══════════════════════════════════════════════════════════
function fmtDate(d:Date,locale:Locale){return d.toLocaleDateString(locale==="es"?"es-ES":"en-GB",{weekday:"short",day:"numeric",month:"short"});}
function fmtTime(d:Date){return d.toLocaleTimeString("es-ES",{hour:"2-digit",minute:"2-digit",hour12:false});}
function fmtDateInput(d:Date){const y=d.getFullYear();const m=String(d.getMonth()+1).padStart(2,"0");const dd=String(d.getDate()).padStart(2,"0");return`${y}-${m}-${dd}`;}
function addDays(d:Date,n:number){const r=new Date(d);r.setDate(r.getDate()+n);return r;}
function getMonday(d:Date){const r=new Date(d);const day=r.getDay();r.setDate(r.getDate()-day+(day===0?-6:1));r.setHours(0,0,0,0);return r;}
function isSameDay(a:Date,b:Date){return a.getFullYear()===b.getFullYear()&&a.getMonth()===b.getMonth()&&a.getDate()===b.getDate();}

// ═══════════════════════════════════════════════════════════
// STYLES
// ═══════════════════════════════════════════════════════════
const STYLES = `
@import url('https://fonts.googleapis.com/css2?family=Playfair+Display:wght@400;500;600;700&family=Source+Sans+3:wght@300;400;500;600&display=swap');
:root {
  --ink:#1A1A1A;--ink-light:#555;--ink-muted:#999;--bg:#FAFAF8;--bg-panel:#FFF;--bg-hover:#F5F5F2;--bg-selected:#F0EDE8;
  --border:#E5E2DC;--border-light:#EDEBE6;--accent:#2D5A3D;--accent-light:#E8F0EB;
  --amber:#B8860B;--amber-light:#FFF8E7;--red:#8B3A3A;--red-light:#FDF0F0;--green:#2D5A3D;--green-light:#E8F0EB;
  --slot-highlight:rgba(45,90,61,0.13);--slot-border:#2D5A3D;
  --ink-hover:#333;--purple:#6B3D9A;--purple-light:#E8E0F0;
  --font-display:'Playfair Display',Georgia,serif;--font-body:'Source Sans 3','Source Sans Pro',system-ui,sans-serif;
}
*{margin:0;padding:0;box-sizing:border-box;}
body{font-family:var(--font-body);color:var(--ink);background:var(--bg);-webkit-font-smoothing:antialiased;}
.ms-app{display:flex;height:100vh;overflow:hidden;}

.ms-sidebar{width:210px;min-width:210px;background:var(--bg-panel);border-right:1px solid var(--border);display:flex;flex-direction:column;padding:24px 0;transition:width .2s;}
.ms-logo{padding:0 18px;margin-bottom:4px;}
.ms-logo h1{font-family:var(--font-display);font-size:22px;font-weight:600;letter-spacing:-.5px;}
.ms-logo p{font-size:10px;color:var(--ink-muted);margin-top:2px;letter-spacing:.3px;text-transform:uppercase;}
.ms-nav{margin-top:24px;display:flex;flex-direction:column;gap:1px;padding:0 8px;}
.ms-nav-item{display:flex;align-items:center;gap:9px;padding:8px 10px;font-size:13px;font-weight:500;color:var(--ink-light);cursor:pointer;transition:all .1s;border:none;background:none;width:100%;text-align:left;font-family:var(--font-body);}
.ms-nav-item:hover{color:var(--ink);background:var(--bg-hover);}
.ms-nav-item.active{color:var(--ink);background:var(--bg-selected);font-weight:600;}
.ms-nav-icon{width:15px;height:15px;opacity:.5;flex-shrink:0;}
.ms-nav-item.active .ms-nav-icon{opacity:1;}
.ms-sidebar-footer{margin-top:auto;padding:12px 18px;border-top:1px solid var(--border-light);}
.ms-lang-toggle{display:flex;border:1px solid var(--border);}
.ms-lang-btn{flex:1;padding:8px 4px;font-size:10px;font-weight:600;background:none;border:none;cursor:pointer;color:var(--ink-muted);transition:all .1s;font-family:var(--font-body);letter-spacing:.3px;}
.ms-lang-btn.active{background:var(--ink);color:white;}

.ms-main{flex:1;display:flex;flex-direction:column;overflow:hidden;min-width:0;}
.ms-header{padding:16px 24px 14px;border-bottom:1px solid var(--border-light);background:var(--bg-panel);display:flex;align-items:center;justify-content:space-between;flex-shrink:0;}
.ms-header h2{font-family:var(--font-display);font-size:20px;font-weight:600;letter-spacing:-.3px;}
.ms-content{flex:1;overflow-y:auto;padding:18px 24px 80px;}

.ms-search-layout{display:grid;grid-template-columns:340px 1fr;gap:20px;}
.ms-panel{background:var(--bg-panel);border:1px solid var(--border);padding:18px;}
.ms-panel-title{font-family:var(--font-display);font-size:14px;font-weight:600;margin-bottom:14px;letter-spacing:-.2px;}
.ms-label{font-size:10px;font-weight:600;text-transform:uppercase;letter-spacing:.5px;color:var(--ink-muted);margin-bottom:5px;display:block;}
.ms-input{width:100%;padding:6px 9px;border:1px solid var(--border);background:var(--bg);font-family:var(--font-body);font-size:12.5px;color:var(--ink);outline:none;transition:border-color .1s;}
.ms-input:focus{border-color:var(--ink);}
.ms-input::placeholder{color:var(--ink-muted);}

.ms-chips{display:flex;flex-wrap:wrap;gap:4px;margin-bottom:10px;min-height:24px;}
.ms-chip{display:inline-flex;align-items:center;gap:4px;padding:2px 7px 2px 2px;border:1px solid var(--border);font-size:11px;font-weight:500;background:var(--bg);}
.ms-chip-avatar{width:20px;height:20px;display:flex;align-items:center;justify-content:center;font-size:8px;font-weight:700;color:white;flex-shrink:0;}
.ms-chip-req{font-size:8px;font-weight:700;text-transform:uppercase;letter-spacing:.2px;padding:1px 3px;cursor:pointer;user-select:none;}
.ms-chip-req.required{background:var(--accent-light);color:var(--accent);}
.ms-chip-req.optional{background:var(--bg-hover);color:var(--ink-muted);}
.ms-chip-remove{font-size:12px;color:var(--ink-muted);cursor:pointer;line-height:1;}
.ms-chip-remove:hover{color:var(--red);}

.ms-dept-quick{display:flex;gap:3px;margin-bottom:8px;flex-wrap:wrap;}
.ms-dept-quick-btn{padding:6px 10px;font-size:9px;font-weight:600;font-family:var(--font-body);background:none;border:1px solid var(--border);color:var(--ink-muted);cursor:pointer;transition:all .1s;letter-spacing:.2px;text-transform:uppercase;}
.ms-dept-quick-btn:hover{border-color:var(--ink);color:var(--ink);}

.ms-dropdown{position:relative;}
.ms-dropdown-list{position:absolute;top:100%;left:0;right:0;background:var(--bg-panel);border:1px solid var(--border);border-top:none;max-height:200px;overflow-y:auto;z-index:100;box-shadow:0 6px 16px rgba(0,0,0,.06);}
.ms-dropdown-group{padding:5px 0;}
.ms-dropdown-group-label{padding:2px 9px;font-size:9px;font-weight:700;text-transform:uppercase;letter-spacing:.6px;color:var(--ink-muted);}
.ms-dropdown-item{display:flex;align-items:center;gap:7px;padding:5px 9px;cursor:pointer;transition:background .06s;}
.ms-dropdown-item:hover{background:var(--bg-hover);}
.ms-dropdown-item.disabled{opacity:.3;cursor:default;}
.ms-dropdown-item-name{font-size:12px;font-weight:500;}
.ms-dropdown-item-role{font-size:10px;color:var(--ink-muted);}

.ms-filters{display:flex;flex-direction:column;gap:12px;margin-top:14px;padding-top:14px;border-top:1px solid var(--border-light);}
.ms-row{display:flex;gap:8px;align-items:center;}
.ms-row>*{flex:1;}
.ms-select{width:100%;padding:6px 9px;border:1px solid var(--border);background:var(--bg);font-family:var(--font-body);font-size:12.5px;color:var(--ink);cursor:pointer;outline:none;appearance:none;-webkit-appearance:none;background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='10' viewBox='0 0 10 10'%3E%3Cpath d='M2 4l3 3 3-3' stroke='%23999' fill='none' stroke-width='1.5'/%3E%3C/svg%3E");background-repeat:no-repeat;background-position:right 7px center;}
.ms-checkbox-row{display:flex;align-items:center;gap:6px;font-size:12.5px;cursor:pointer;}
.ms-checkbox-row input{accent-color:var(--accent);cursor:pointer;}

.ms-btn-row{display:flex;gap:6px;margin-top:14px;}
.ms-search-btn{flex:1;padding:9px;background:var(--ink);color:white;border:none;font-family:var(--font-body);font-size:12.5px;font-weight:600;letter-spacing:.2px;cursor:pointer;transition:all .1s;}
.ms-search-btn:hover{background:var(--ink-hover);}
.ms-search-btn:disabled{background:var(--border);color:var(--ink-muted);cursor:not-allowed;}
.ms-clear-btn{padding:9px 14px;background:none;border:1px solid var(--border);font-family:var(--font-body);font-size:12.5px;font-weight:500;color:var(--ink-light);cursor:pointer;transition:all .1s;}
.ms-clear-btn:hover{border-color:var(--ink);color:var(--ink);}

.ms-results-empty{display:flex;flex-direction:column;align-items:center;justify-content:center;height:260px;color:var(--ink-muted);text-align:center;}
.ms-results-empty p{font-size:12.5px;max-width:240px;line-height:1.5;}
.ms-results-empty .icon{font-size:36px;margin-bottom:10px;opacity:.2;}
.ms-results-scroll{max-height:calc(100vh - 160px);overflow-y:auto;}

.ms-result-card{border:1px solid var(--border);background:var(--bg-panel);padding:14px;margin-bottom:8px;transition:all .1s;position:relative;animation:fadeIn .25s ease both;cursor:pointer;}
.ms-result-card:hover{border-color:var(--ink);box-shadow:0 2px 6px rgba(0,0,0,.03);}
.ms-result-top{display:flex;align-items:baseline;justify-content:space-between;margin-bottom:8px;}
.ms-result-date{font-family:var(--font-display);font-size:15px;font-weight:600;}
.ms-result-time{font-size:12px;color:var(--ink-light);margin-left:8px;}
.ms-result-score{font-size:20px;font-family:var(--font-display);font-weight:700;}
.ms-result-score.perfect{color:var(--green);}.ms-result-score.good{color:var(--amber);}.ms-result-score.low{color:var(--red);}
.ms-result-bar{height:2px;background:var(--border-light);margin-bottom:10px;overflow:hidden;}
.ms-result-bar-fill{height:100%;transition:width .4s ease;}
.ms-result-bar-fill.perfect{background:var(--green);}.ms-result-bar-fill.good{background:var(--amber);}.ms-result-bar-fill.low{background:var(--red);}
.ms-result-people{display:flex;flex-wrap:wrap;gap:2px;}
.ms-result-person{width:24px;height:24px;display:flex;align-items:center;justify-content:center;font-size:7.5px;font-weight:700;color:white;position:relative;}
.ms-result-person.unavailable{opacity:.2;}
.ms-result-person .tooltip{display:none;position:absolute;bottom:100%;left:50%;transform:translateX(-50%);background:var(--ink);color:white;padding:2px 6px;font-size:9px;font-weight:500;white-space:nowrap;z-index:10;pointer-events:none;margin-bottom:2px;}
.ms-result-person:hover .tooltip{display:block;}
.ms-result-footer{display:flex;justify-content:space-between;align-items:center;margin-top:10px;padding-top:8px;border-top:1px solid var(--border-light);}
.ms-result-count{font-size:11px;color:var(--ink-light);}
.ms-result-actions{display:flex;gap:4px;}
.ms-copy-btn,.ms-view-btn{padding:4px 8px;font-size:10px;font-weight:600;font-family:var(--font-body);background:none;border:1px solid var(--border);color:var(--ink-light);cursor:pointer;transition:all .1s;letter-spacing:.1px;}
.ms-copy-btn:hover,.ms-view-btn:hover{border-color:var(--ink);color:var(--ink);}
.ms-copy-btn.copied{border-color:var(--green);color:var(--green);}

.ms-result-warning{display:flex;align-items:flex-start;gap:5px;margin-top:8px;padding:6px 8px;background:var(--amber-light);border:1px solid rgba(184,134,11,.2);font-size:10px;line-height:1.4;color:var(--amber);font-weight:500;}

.ms-cal-controls{display:flex;align-items:center;justify-content:space-between;margin-bottom:14px;flex-wrap:wrap;gap:8px;}
.ms-cal-week-label{font-family:var(--font-display);font-size:16px;font-weight:600;}
.ms-cal-nav{display:flex;gap:4px;align-items:center;}
.ms-cal-nav-btn{padding:4px 10px;font-size:12px;font-weight:500;font-family:var(--font-body);background:none;border:1px solid var(--border);color:var(--ink-light);cursor:pointer;transition:all .1s;}
.ms-cal-nav-btn:hover{border-color:var(--ink);color:var(--ink);}
.ms-cal-nav-btn.today{font-weight:600;}
.ms-cal-participants{display:flex;flex-wrap:wrap;gap:3px;margin-bottom:12px;}
.ms-cal-p-btn{padding:6px 8px;font-size:10px;font-weight:600;font-family:var(--font-body);background:none;border:1px solid var(--border);color:var(--ink-light);cursor:pointer;transition:all .1s;}
.ms-cal-p-btn.active{color:white;border-color:transparent;}

.ms-cal-slots-banner{margin-bottom:10px;padding:7px 10px;background:var(--accent-light);border:1px solid rgba(45,90,61,.2);font-size:11px;font-weight:600;color:var(--accent);display:flex;align-items:center;gap:6px;}
.ms-cal-slots-banner svg{width:14px;height:14px;}

.ms-cal-grid{display:grid;grid-template-columns:48px repeat(5,1fr);border:1px solid var(--border);background:var(--border-light);gap:1px;font-size:11px;}
.ms-cal-corner{background:var(--bg-panel);padding:4px;}
.ms-cal-day-header{background:var(--bg-panel);padding:7px 4px;text-align:center;font-size:10px;font-weight:600;text-transform:uppercase;letter-spacing:.3px;color:var(--ink-light);}
.ms-cal-day-header.holiday{color:var(--red);background:var(--red-light);}
.ms-cal-day-header .hol-name{font-size:7px;font-weight:400;text-transform:none;letter-spacing:0;display:block;margin-top:1px;}
.ms-cal-time{background:var(--bg-panel);padding:1px 4px;font-size:9px;color:var(--ink-muted);text-align:right;height:40px;display:flex;align-items:flex-start;justify-content:flex-end;}
.ms-cal-cell{background:var(--bg-panel);height:40px;position:relative;overflow:hidden;}
.ms-cal-cell.holiday-cell{background:var(--red-light);}
.ms-cal-event{position:absolute;left:1px;right:1px;font-size:9px;font-weight:600;padding:2px 3px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;z-index:2;line-height:1.2;}
.ms-cal-event.busy{background:#E8D8D8;color:var(--red);}
.ms-cal-event.tentative{background:#FFF8E7;color:var(--amber);border:1px dashed var(--amber);}
.ms-cal-event.outOfOffice{background:var(--purple-light);color:var(--purple);}

.ms-cal-slot-hl{position:absolute;left:0;right:0;background:var(--slot-highlight);border-left:2px solid var(--slot-border);z-index:1;display:flex;align-items:center;justify-content:center;}
.ms-cal-slot-lbl{font-size:9px;font-weight:700;color:var(--accent);letter-spacing:.2px;}

.ms-cal-legend{display:flex;gap:14px;margin-top:10px;padding:8px 0;border-top:1px solid var(--border-light);flex-wrap:wrap;}
.ms-cal-legend-item{display:flex;align-items:center;gap:4px;font-size:10px;color:var(--ink-light);}
.ms-cal-legend-color{width:10px;height:10px;flex-shrink:0;}

.ms-people-filters{display:flex;gap:5px;margin-bottom:18px;flex-wrap:wrap;}
.ms-dept-btn{padding:4px 10px;font-size:11px;font-weight:500;font-family:var(--font-body);background:none;border:1px solid var(--border);color:var(--ink-light);cursor:pointer;transition:all .1s;}
.ms-dept-btn.active{color:white;border-color:transparent;}
.ms-people-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:8px;}
.ms-person-card{border:1px solid var(--border);background:var(--bg-panel);padding:14px;display:flex;align-items:center;gap:10px;transition:all .1s;}
.ms-person-card:hover{border-color:var(--ink);}
.ms-person-avatar{width:36px;height:36px;display:flex;align-items:center;justify-content:center;font-size:13px;font-weight:700;color:white;flex-shrink:0;}
.ms-person-info h3{font-size:13px;font-weight:600;margin-bottom:1px;}
.ms-person-info p{font-size:11px;color:var(--ink-muted);}
.ms-person-dept{margin-left:auto;padding:2px 6px;font-size:9px;font-weight:600;text-transform:uppercase;letter-spacing:.3px;}

.ms-settings-section{margin-bottom:24px;}
.ms-settings-section h3{font-family:var(--font-display);font-size:14px;font-weight:600;margin-bottom:12px;}
.ms-holiday-list{display:flex;flex-direction:column;gap:4px;}
.ms-holiday-item{display:flex;align-items:center;gap:8px;padding:7px 10px;border:1px solid var(--border-light);background:var(--bg-panel);}
.ms-holiday-date{font-size:11px;font-weight:600;color:var(--ink-light);min-width:80px;}
.ms-holiday-name{font-size:12px;font-weight:500;flex:1;}
.ms-holiday-scope{font-size:9px;font-weight:600;text-transform:uppercase;letter-spacing:.3px;padding:1px 6px;}
.ms-holiday-scope.national{background:var(--amber-light);color:var(--amber);}
.ms-holiday-scope.regional{background:var(--purple-light);color:var(--purple);}

.ms-excl-form{display:flex;gap:6px;align-items:flex-end;margin-bottom:10px;flex-wrap:wrap;}
.ms-excl-form>div{display:flex;flex-direction:column;gap:2px;}
.ms-excl-add-btn{padding:6px 12px;font-size:11px;font-weight:600;font-family:var(--font-body);background:var(--ink);color:white;border:none;cursor:pointer;align-self:flex-end;white-space:nowrap;}
.ms-excl-add-btn:hover{background:var(--ink-hover);}
.ms-excl-list{display:flex;flex-direction:column;gap:4px;}
.ms-excl-item{display:flex;align-items:center;gap:8px;padding:7px 10px;border:1px solid var(--border-light);background:var(--bg-panel);}
.ms-excl-item-label{flex:1;font-size:12px;font-weight:500;}
.ms-excl-item-dates{font-size:11px;color:var(--ink-light);}
.ms-excl-remove{padding:2px 6px;font-size:10px;font-weight:500;font-family:var(--font-body);background:none;border:1px solid var(--border);color:var(--ink-muted);cursor:pointer;}
.ms-excl-remove:hover{border-color:var(--red);color:var(--red);}
.ms-excl-empty{font-size:12px;color:var(--ink-muted);font-style:italic;}

.ms-tb-form{display:flex;gap:6px;align-items:flex-end;margin-bottom:10px;flex-wrap:wrap;}

@keyframes fadeIn{from{opacity:0;transform:translateY(5px);}to{opacity:1;transform:translateY(0);}}
.ms-result-card:nth-child(1){animation-delay:0s;}.ms-result-card:nth-child(2){animation-delay:.03s;}.ms-result-card:nth-child(3){animation-delay:.06s;}.ms-result-card:nth-child(4){animation-delay:.09s;}.ms-result-card:nth-child(5){animation-delay:.12s;}.ms-result-card:nth-child(6){animation-delay:.15s;}.ms-result-card:nth-child(7){animation-delay:.18s;}.ms-result-card:nth-child(8){animation-delay:.21s;}

*:focus-visible{outline:2px solid var(--ink);outline-offset:2px;}
button:focus:not(:focus-visible),input:focus:not(:focus-visible),select:focus:not(:focus-visible){outline:none;}

::-webkit-scrollbar{width:4px;}::-webkit-scrollbar-track{background:transparent;}::-webkit-scrollbar-thumb{background:var(--border);}

@media(prefers-reduced-motion:reduce){*,*::before,*::after{animation-duration:0.01ms !important;animation-iteration-count:1 !important;transition-duration:0.01ms !important;scroll-behavior:auto !important;}}

@media(max-width:960px){
  .ms-sidebar{width:52px;min-width:52px;padding:14px 0;}
  .ms-logo{padding:0;text-align:center;}.ms-logo h1{font-size:12px;padding:0 2px;}.ms-logo p{display:none;}
  .ms-nav{padding:0 4px;}.ms-nav-item{justify-content:center;padding:9px 0;gap:0;}.ms-nav-item span{display:none;}
  .ms-sidebar-footer{padding:6px;}.ms-lang-toggle{flex-direction:column;}.ms-lang-btn{padding:3px 1px;font-size:9px;}
  .ms-search-layout{grid-template-columns:1fr;}.ms-content{padding:12px;}
  .ms-header{padding:12px 14px;}.ms-header h2{font-size:16px;}
}
@media(max-width:600px){
  .ms-sidebar{display:none;}
  .ms-mobile-nav{display:flex !important;}
  .ms-content{padding:10px 10px 70px;}
}
.ms-mobile-nav{display:none;position:fixed;bottom:0;left:0;right:0;background:var(--bg-panel);border-top:1px solid var(--border);z-index:200;padding:4px 0;}
.ms-mobile-nav-btn{flex:1;display:flex;flex-direction:column;align-items:center;gap:1px;padding:4px 0;background:none;border:none;cursor:pointer;color:var(--ink-muted);font-size:9px;font-family:var(--font-body);font-weight:500;}
.ms-mobile-nav-btn.active{color:var(--ink);}
.ms-mobile-nav-btn svg{width:16px;height:16px;}
`;

// ═══════════════════════════════════════════════════════════
// ICONS
// ═══════════════════════════════════════════════════════════
const Icons:Record<View,React.ReactNode>={
  search:(<svg className="ms-nav-icon" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.5"><circle cx="8" cy="8" r="5.5"/><path d="M12 12l4 4"/></svg>),
  calendar:(<svg className="ms-nav-icon" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.5"><rect x="2" y="3" width="14" height="13" rx="0"/><path d="M2 7h14M6 1v4M12 1v4"/></svg>),
  people:(<svg className="ms-nav-icon" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.5"><circle cx="9" cy="6" r="3"/><path d="M3 16c0-3 2.5-5 6-5s6 2 6 5"/></svg>),
  settings:(<svg className="ms-nav-icon" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.5"><circle cx="9" cy="9" r="2.5"/><path d="M9 1v2.5M9 14.5V17M1 9h2.5M14.5 9H17M3.3 3.3l1.8 1.8M12.9 12.9l1.8 1.8M3.3 14.7l1.8-1.8M12.9 5.1l1.8-1.8"/></svg>),
};

// ═══════════════════════════════════════════════════════════
// COMPONENTS
// ═══════════════════════════════════════════════════════════
function ParticipantSelector({selected,onAdd,onRemove,onToggleReq,onAddDept,t}:{selected:ParticipantSelection[];onAdd:(id:string)=>void;onRemove:(id:string)=>void;onToggleReq:(id:string)=>void;onAddDept:(d:Department)=>void;t:(k:string)=>string}){
  const[query,setQuery]=useState("");const[open,setOpen]=useState(false);const ref=useRef<HTMLDivElement>(null);
  const selectedIds=new Set(selected.map(s=>s.personId));
  const filtered=useMemo(()=>{if(!query)return people;const q=query.toLowerCase();return people.filter(p=>p.name.toLowerCase().includes(q)||p.department.toLowerCase().includes(q)||p.role.toLowerCase().includes(q));},[query]);
  const grouped=useMemo(()=>departments.map(d=>({dept:d,items:filtered.filter(p=>p.department===d)})).filter(g=>g.items.length>0),[filtered]);
  useEffect(()=>{const h=(e:MouseEvent)=>{if(ref.current&&!ref.current.contains(e.target as Node))setOpen(false);};document.addEventListener("mousedown",h);return()=>document.removeEventListener("mousedown",h);},[]);
  return(
    <div>
      <label className="ms-label">{t("search.participants")}</label>
      <div className="ms-dept-quick">
        {departments.map(d=><button key={d} className="ms-dept-quick-btn" onClick={()=>onAddDept(d)} style={{borderColor:deptColors[d]+"44",color:deptColors[d]}}>{d}</button>)}
      </div>
      <div className="ms-chips">
        {selected.map(sel=>{const person=people.find(p=>p.id===sel.personId);if(!person)return null;return(
          <span key={sel.personId} className="ms-chip">
            <span className="ms-chip-avatar" style={{background:deptColors[person.department]}}>{getInitials(person.name)}</span>
            <span style={{fontSize:10}}>{person.name.split(" ")[0]}</span>
            <span className={`ms-chip-req ${sel.required?"required":"optional"}`} onClick={()=>onToggleReq(sel.personId)}>{sel.required?t("search.required"):t("search.optional")}</span>
            <span className="ms-chip-remove" onClick={()=>onRemove(sel.personId)}>×</span>
          </span>);})}
      </div>
      <div className="ms-dropdown" ref={ref}>
        <input className="ms-input" placeholder={t("search.placeholder")} value={query} onChange={e=>setQuery(e.target.value)} onFocus={()=>setOpen(true)}/>
        {open&&<div className="ms-dropdown-list">
          {grouped.map(g=><div key={g.dept} className="ms-dropdown-group">
            <div className="ms-dropdown-group-label" style={{color:deptColors[g.dept]}}>{g.dept}</div>
            {g.items.map(p=>{const al=selectedIds.has(p.id);return(
              <div key={p.id} className={`ms-dropdown-item ${al?"disabled":""}`} onClick={()=>{if(!al){onAdd(p.id);setQuery("");}}}>
                <span style={{background:deptColors[p.department],width:22,height:22,fontSize:8,display:"flex",alignItems:"center",justifyContent:"center",color:"white",fontWeight:700,flexShrink:0}}>{getInitials(p.name)}</span>
                <div><div className="ms-dropdown-item-name">{p.name}</div><div className="ms-dropdown-item-role">{p.role}</div></div>
              </div>);})}
          </div>)}
        </div>}
      </div>
    </div>
  );
}

function ResultCard({slot,locale,t,onViewInCal}:{slot:MeetingSlotResult;locale:Locale;t:(k:string)=>string;onViewInCal:(s:MeetingSlotResult)=>void}){
  const[copied,setCopied]=useState(false);
  const sc=slot.score>=90?"perfect":slot.score>=70?"good":"low";
  const handleCopy=(e:React.MouseEvent)=>{e.stopPropagation();
    const avN=slot.availableParticipants.map(id=>people.find(p=>p.id===id)?.name||id);
    const unN=slot.unavailableParticipants.map(id=>people.find(p=>p.id===id)?.name||id);
    const text=[`Reunión: ${fmtDate(slot.start,locale)} ${fmtTime(slot.start)}–${fmtTime(slot.end)}`,`Disponibles (${avN.length}/${slot.totalCount}): ${avN.join(", ")}`,unN.length>0?`No disponibles: ${unN.join(", ")}`:""].filter(Boolean).join("\n");
    navigator.clipboard.writeText(text);setCopied(true);setTimeout(()=>setCopied(false),2000);
  };
  return(
    <div className="ms-result-card" onClick={()=>onViewInCal(slot)}>
      <div className="ms-result-top">
        <div><span className="ms-result-date">{fmtDate(slot.start,locale)}</span><span className="ms-result-time">{fmtTime(slot.start)}–{fmtTime(slot.end)}</span></div>
        <span className={`ms-result-score ${sc}`}>{slot.score}</span>
      </div>
      <div className="ms-result-bar"><div className={`ms-result-bar-fill ${sc}`} style={{width:`${slot.score}%`}}/></div>
      <div className="ms-result-people">
        {slot.availableParticipants.map(id=>{const p=people.find(pp=>pp.id===id);if(!p)return null;return(<div key={id} className="ms-result-person" style={{background:deptColors[p.department]}}>{getInitials(p.name)}<span className="tooltip">{p.name}</span></div>);})}
        {slot.unavailableParticipants.map(id=>{const p=people.find(pp=>pp.id===id);if(!p)return null;return(<div key={id} className="ms-result-person unavailable" style={{background:deptColors[p.department]}}>{getInitials(p.name)}<span className="tooltip">{p.name} ✗</span></div>);})}
      </div>
      {slot.warnings.length>0&&<div className="ms-result-warning">
        <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" style={{width:12,height:12,flexShrink:0}}><path d="M8 1L1 14h14L8 1z"/><path d="M8 6v4M8 11.5v.5"/></svg>
        <span>{slot.warnings.join(", ")}: {t("results.suspect")}</span>
      </div>}
      <div className="ms-result-footer">
        <span className="ms-result-count">{slot.availableCount} {t("results.of")} {slot.totalCount} {t("results.available")}</span>
        <div className="ms-result-actions">
          <button className="ms-view-btn" onClick={(e)=>{e.stopPropagation();onViewInCal(slot);}}>{t("results.viewCal")}</button>
          <button className={`ms-copy-btn ${copied?"copied":""}`} onClick={handleCopy}>{copied?t("results.copied"):t("results.copy")}</button>
        </div>
      </div>
    </div>
  );
}

function CalendarView({events,locale,t,highlightSlots,initialPeople,initialWeek}:{events:CalendarEvent[];locale:Locale;t:(k:string)=>string;highlightSlots:MeetingSlotResult[];initialPeople?:string[];initialWeek?:Date}){
  const[weekStart,setWeekStart]=useState(()=>{
    if(initialWeek)return getMonday(initialWeek);
    const now=new Date();const d=new Date(now);d.setDate(d.getDate()+((8-d.getDay())%7||7));return getMonday(d);
  });
  const[selectedPeople,setSelectedPeople]=useState<string[]>(initialPeople||["pmo-01","pmo-02","dat-01"]);
  useEffect(()=>{if(initialWeek)setWeekStart(getMonday(initialWeek));},[initialWeek]);
  useEffect(()=>{if(initialPeople&&initialPeople.length>0)setSelectedPeople(initialPeople);},[initialPeople]);
  const hours=Array.from({length:10},(_,i)=>i+8);
  const days=Array.from({length:5},(_,i)=>addDays(weekStart,i));
  const dayLabels=locale==="es"?["Lun","Mar","Mié","Jue","Vie"]:["Mon","Tue","Wed","Thu","Fri"];
  const weekEvents=useMemo(()=>{const wEnd=addDays(weekStart,5);return events.filter(e=>selectedPeople.includes(e.personId)&&e.start<wEnd&&e.end>weekStart);},[events,weekStart,selectedPeople]);
  const weekSlots=useMemo(()=>{const wEnd=addDays(weekStart,5);return highlightSlots.filter(s=>s.start<wEnd&&s.end>weekStart);},[highlightSlots,weekStart]);
  const togglePerson=(id:string)=>{setSelectedPeople(prev=>prev.includes(id)?prev.filter(p=>p!==id):[...prev,id]);};
  const goToday=()=>{const now=new Date();const d=new Date(now);d.setDate(d.getDate()+((8-d.getDay())%7||7));setWeekStart(getMonday(d));};

  return(
    <div>
      <div className="ms-cal-participants">
        {people.map(p=>(
          <button key={p.id} className={`ms-cal-p-btn ${selectedPeople.includes(p.id)?"active":""}`}
            onClick={()=>togglePerson(p.id)}
            style={selectedPeople.includes(p.id)?{background:deptColors[p.department],borderColor:deptColors[p.department]}:{}}>
            {getInitials(p.name)}
          </button>
        ))}
      </div>
      <div className="ms-cal-controls">
        <span className="ms-cal-week-label">{fmtDate(weekStart,locale)} — {fmtDate(addDays(weekStart,4),locale)}</span>
        <div className="ms-cal-nav">
          <button className="ms-cal-nav-btn" onClick={()=>setWeekStart(addDays(weekStart,-7))}>{t("calendar.prev")}</button>
          <button className="ms-cal-nav-btn today" onClick={goToday}>{t("calendar.today")}</button>
          <button className="ms-cal-nav-btn" onClick={()=>setWeekStart(addDays(weekStart,7))}>{t("calendar.next")}</button>
        </div>
      </div>
      {weekSlots.length>0&&<div className="ms-cal-slots-banner">
        <svg viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.5"><circle cx="9" cy="9" r="7"/><path d="M9 5v4l3 2"/></svg>
        {t("calendar.slots")}: {weekSlots.length}
      </div>}
      <div className="ms-cal-grid">
        <div className="ms-cal-corner"/>
        {days.map((d,i)=>{const hol=isHoliday(d);return(
          <div key={i} className={`ms-cal-day-header ${hol?"holiday":""}`}>{dayLabels[i]} {d.getDate()}{hol&&<span className="hol-name">{hol.name}</span>}</div>
        );})}
        {hours.map(h=>[
          <div key={`t${h}`} className="ms-cal-time">{String(h).padStart(2,"0")}:00</div>,
          ...days.map((d,di)=>{
            const hol=isHoliday(d);const cs=new Date(d);cs.setHours(h,0,0,0);const ce=new Date(d);ce.setHours(h+1,0,0,0);
            const cellEv=weekEvents.filter(e=>{if(e.isAllDay)return e.start.toDateString()===d.toDateString()&&h===8;return e.start<ce&&e.end>cs;});
            const cellSlots=weekSlots.filter(s=>isSameDay(s.start,d)&&s.start<ce&&s.end>cs);
            return(
              <div key={`c${h}-${di}`} className={`ms-cal-cell ${hol?"holiday-cell":""}`}>
                {cellSlots.map((s,si)=>{
                  const topTime=Math.max(h*60,s.start.getHours()*60+s.start.getMinutes());
                  const botTime=Math.min((h+1)*60,s.end.getHours()*60+s.end.getMinutes());
                  const topPx=(topTime-h*60)/60*40;const heightPx=Math.max(6,(botTime-topTime)/60*40);
                  return<div key={si} className="ms-cal-slot-hl" style={{top:topPx,height:heightPx}}><span className="ms-cal-slot-lbl">{s.score}%</span></div>;
                })}
                {cellEv.slice(0,3).map((ev,ei)=>{
                  const person=people.find(p=>p.id===ev.personId);
                  const topPx=ev.isAllDay?0:Math.max(0,(ev.start.getMinutes()/60)*40);
                  const heightPx=ev.isAllDay?36:Math.min(40-topPx,((ev.end.getTime()-Math.max(ev.start.getTime(),cs.getTime()))/3600000)*40);
                  return(<div key={ev.id+ei} className={`ms-cal-event ${ev.type}`} style={{top:topPx,height:Math.max(10,heightPx)}} title={`${person?.name}: ${ev.title}`}>{person?getInitials(person.name):""} {ev.title}</div>);
                })}
              </div>
            );
          })
        ])}
      </div>
      <div className="ms-cal-legend">
        <div className="ms-cal-legend-item"><div className="ms-cal-legend-color" style={{background:"#E8D8D8"}}/> Busy</div>
        <div className="ms-cal-legend-item"><div className="ms-cal-legend-color" style={{background:"#FFF8E7",border:"1px dashed #B8860B"}}/> Tentative</div>
        <div className="ms-cal-legend-item"><div className="ms-cal-legend-color" style={{background:"#E8E0F0"}}/> Out of Office</div>
        {highlightSlots.length>0&&<div className="ms-cal-legend-item"><div className="ms-cal-legend-color" style={{background:"var(--slot-highlight)",borderLeft:"2px solid var(--slot-border)"}}/> {t("calendar.slots")}</div>}
      </div>
    </div>
  );
}

function PeopleView({t,locale}:{t:(k:string)=>string;locale:Locale}){
  const[dept,setDept]=useState<Department|"all">("all");
  const filtered=dept==="all"?people:people.filter(p=>p.department===dept);
  const counts=useMemo(()=>{const c:Record<string,number>={all:people.length};departments.forEach(d=>{c[d]=people.filter(p=>p.department===d).length;});return c;},[]);
  return(
    <div>
      <div className="ms-people-filters">
        <button className={`ms-dept-btn ${dept==="all"?"active":""}`} onClick={()=>setDept("all")} style={dept==="all"?{background:"var(--ink)",borderColor:"var(--ink)"}:{}}>{t("people.all")} ({counts.all})</button>
        {departments.map(d=><button key={d} className={`ms-dept-btn ${dept===d?"active":""}`} onClick={()=>setDept(d)} style={dept===d?{background:deptColors[d],borderColor:deptColors[d]}:{}}>{t(`dept.${d}`)} ({counts[d]})</button>)}
      </div>
      <div className="ms-people-grid">
        {filtered.map(p=><div key={p.id} className="ms-person-card">
          <div className="ms-person-avatar" style={{background:deptColors[p.department]}}>{getInitials(p.name)}</div>
          <div className="ms-person-info"><h3>{p.name}</h3><p>{p.role}</p></div>
          <span className="ms-person-dept" style={{background:deptColorsBg[p.department],color:deptColors[p.department]}}>{p.department}</span>
        </div>)}
      </div>
    </div>
  );
}

function SettingsView({locale,setLocale,t,exclusions,onAddExclusion,onRemoveExclusion,timeBlocks,onAddTimeBlock,onRemoveTimeBlock}:{locale:Locale;setLocale:(l:Locale)=>void;t:(k:string)=>string;exclusions:DateExclusion[];onAddExclusion:(e:DateExclusion)=>void;onRemoveExclusion:(id:string)=>void;timeBlocks:TimeBlock[];onAddTimeBlock:(tb:TimeBlock)=>void;onRemoveTimeBlock:(id:string)=>void}){
  const[exLabel,setExLabel]=useState("");const[exStart,setExStart]=useState("");const[exEnd,setExEnd]=useState("");
  const handleAdd=()=>{if(!exLabel||!exStart||!exEnd)return;onAddExclusion({id:Date.now().toString(),start:exStart,end:exEnd,label:exLabel});setExLabel("");setExStart("");setExEnd("");};

  // Time block form state
  const[tbLabel,setTbLabel]=useState("");const[tbStart,setTbStart]=useState("10:00");const[tbEnd,setTbEnd]=useState("10:30");
  const[tbDays,setTbDays]=useState<number[]>([]);
  const[tbPersonIds,setTbPersonIds]=useState<string[]>([]);
  const[tbDeptIds,setTbDeptIds]=useState<Department[]>([]);
  const toggleDay=(d:number)=>setTbDays(prev=>prev.includes(d)?prev.filter(x=>x!==d):[...prev,d]);
  const toggleDept=(d:Department)=>{setTbDeptIds(prev=>prev.includes(d)?prev.filter(x=>x!==d):[...prev,d]);};
  const togglePerson=(id:string)=>{setTbPersonIds(prev=>prev.includes(id)?prev.filter(x=>x!==id):[...prev,id]);};
  const[showPeoplePicker,setShowPeoplePicker]=useState(false);
  const[tbSearch,setTbSearch]=useState("");
  const pickerRef=useRef<HTMLDivElement>(null);
  useEffect(()=>{const h=(e:MouseEvent)=>{if(pickerRef.current&&!pickerRef.current.contains(e.target as Node))setShowPeoplePicker(false);};document.addEventListener("mousedown",h);return()=>document.removeEventListener("mousedown",h);},[]);

  const handleAddTb=()=>{if(!tbLabel||!tbStart||!tbEnd)return;
    onAddTimeBlock({id:Date.now().toString(),label:tbLabel,timeStart:tbStart,timeEnd:tbEnd,days:tbDays,personIds:tbPersonIds,deptIds:tbDeptIds});
    setTbLabel("");setTbStart("10:00");setTbEnd("10:30");setTbDays([]);setTbPersonIds([]);setTbDeptIds([]);};

  const presets=[
    {label:locale==="es"?"Almuerzo":"Lunch",ts:"10:00",te:"10:30",days:[] as number[],pIds:[] as string[],dIds:[] as Department[]},
    {label:locale==="es"?"Almuerzo largo jue":"Long lunch Thu",ts:"10:00",te:"11:00",days:[4],pIds:[],dIds:[] as Department[]},
    {label:locale==="es"?"Comida":"Lunch break",ts:"14:00",te:"15:00",days:[],pIds:[],dIds:[] as Department[]},
  ];
  const applyPreset=(p:typeof presets[0])=>{setTbLabel(p.label);setTbStart(p.ts);setTbEnd(p.te);setTbDays(p.days);setTbPersonIds(p.pIds);setTbDeptIds(p.dIds);};

  const dayNames=[{n:1,l:t("day.1")},{n:2,l:t("day.2")},{n:3,l:t("day.3")},{n:4,l:t("day.4")},{n:5,l:t("day.5")}];
  const scopeSummary=(tb:TimeBlock)=>{
    if(tb.personIds.length===0&&tb.deptIds.length===0)return t("settings.tb.all");
    const parts:string[]=[];
    tb.deptIds.forEach(d=>parts.push(t(`dept.${d}`)));
    tb.personIds.forEach(id=>{const p=people.find(pp=>pp.id===id);if(p)parts.push(p.name.split(" ")[0]);});
    return parts.join(", ");
  };
  const daysLabel=(days:number[])=>days.length===0?t("settings.tb.everyday"):days.map(d=>dayNames.find(dn=>dn.n===d)?.l||d).join(", ");

  const filteredPeople=useMemo(()=>{if(!tbSearch)return people;const q=tbSearch.toLowerCase();return people.filter(p=>p.name.toLowerCase().includes(q)||p.department.toLowerCase().includes(q));},[tbSearch]);
  const scopeCount=tbPersonIds.length+tbDeptIds.length;
  return(
    <div>
      <div className="ms-settings-section">
        <h3>{t("settings.language")}</h3>
        <div className="ms-lang-toggle" style={{width:150}}>
          <button className={`ms-lang-btn ${locale==="es"?"active":""}`} onClick={()=>setLocale("es")}>Español</button>
          <button className={`ms-lang-btn ${locale==="en"?"active":""}`} onClick={()=>setLocale("en")}>English</button>
        </div>
      </div>

      <div className="ms-settings-section">
        <h3>{t("settings.timeBlocks")}</h3>
        <p style={{fontSize:11,color:"var(--ink-muted)",marginBottom:12,lineHeight:1.5}}>{t("settings.timeBlocks.hint")}</p>

        <div style={{display:"flex",gap:4,marginBottom:10,flexWrap:"wrap"}}>
          <span style={{fontSize:10,fontWeight:600,color:"var(--ink-muted)",textTransform:"uppercase",letterSpacing:".3px",alignSelf:"center",marginRight:4}}>{t("settings.tb.preset")}:</span>
          {presets.map((p,i)=>(
            <button key={i} className="ms-dept-quick-btn" onClick={()=>applyPreset(p)} style={{fontSize:9}}>{p.label}</button>
          ))}
        </div>

        <div className="ms-tb-form">
          <div><label className="ms-label">{t("settings.tb.label")}</label><input className="ms-input" style={{width:120}} value={tbLabel} onChange={e=>setTbLabel(e.target.value)} placeholder={locale==="es"?"Ej: Almuerzo":"E.g. Lunch"}/></div>
          <div><label className="ms-label">{t("settings.tb.from")}</label><input className="ms-input" type="time" value={tbStart} onChange={e=>setTbStart(e.target.value)} style={{width:90}}/></div>
          <div><label className="ms-label">{t("settings.tb.to")}</label><input className="ms-input" type="time" value={tbEnd} onChange={e=>setTbEnd(e.target.value)} style={{width:90}}/></div>
          <button className="ms-excl-add-btn" onClick={handleAddTb} style={{alignSelf:"flex-end"}}>+ {t("settings.tb.add")}</button>
        </div>

        <div style={{display:"flex",gap:3,marginBottom:8,alignItems:"center"}}>
          <span className="ms-label" style={{marginBottom:0,marginRight:4}}>{t("settings.tb.days")}:</span>
          {dayNames.map(d=>(
            <button key={d.n} onClick={()=>toggleDay(d.n)}
              style={{padding:"3px 7px",fontSize:10,fontWeight:600,fontFamily:"var(--font-body)",border:"1px solid var(--border)",cursor:"pointer",transition:"all .1s",
                background:tbDays.includes(d.n)?"var(--ink)":"none",color:tbDays.includes(d.n)?"white":"var(--ink-light)"}}>{d.l}</button>
          ))}
          <span style={{fontSize:9,color:"var(--ink-muted)",marginLeft:4}}>{tbDays.length===0?`(= ${t("settings.tb.everyday")})`:""}</span>
        </div>

        <div style={{marginBottom:12}}>
          <span className="ms-label">{t("settings.tb.scope")}: {scopeCount===0?t("settings.tb.all"):""}</span>
          <div style={{display:"flex",gap:3,flexWrap:"wrap",marginBottom:6}}>
            {departments.map(d=>(
              <button key={d} onClick={()=>toggleDept(d)}
                style={{padding:"3px 8px",fontSize:9,fontWeight:600,fontFamily:"var(--font-body)",border:"1px solid "+(tbDeptIds.includes(d)?deptColors[d]:"var(--border)"),cursor:"pointer",transition:"all .1s",textTransform:"uppercase",letterSpacing:".2px",
                  background:tbDeptIds.includes(d)?deptColors[d]:"none",color:tbDeptIds.includes(d)?"white":deptColors[d]}}>{t(`dept.${d}`)}</button>
            ))}
          </div>
          <div style={{position:"relative"}} ref={pickerRef}>
            <input className="ms-input" placeholder={locale==="es"?"+ Añadir personas individuales…":"+ Add individual people…"} value={tbSearch} onChange={e=>{setTbSearch(e.target.value);setShowPeoplePicker(true);}} onFocus={()=>setShowPeoplePicker(true)} style={{fontSize:11}}/>
            {showPeoplePicker&&<div className="ms-dropdown-list" style={{maxHeight:160}}>
              {filteredPeople.map(p=>{const sel=tbPersonIds.includes(p.id);return(
                <div key={p.id} className="ms-dropdown-item" onClick={()=>{togglePerson(p.id);setTbSearch("");}}>
                  <span style={{background:deptColors[p.department],width:18,height:18,fontSize:7,display:"flex",alignItems:"center",justifyContent:"center",color:"white",fontWeight:700,flexShrink:0}}>{getInitials(p.name)}</span>
                  <span style={{fontSize:11,fontWeight:sel?600:400}}>{p.name}</span>
                  {sel&&<span style={{marginLeft:"auto",color:"var(--green)",fontSize:11,fontWeight:700}}>✓</span>}
                </div>
              );})}
            </div>}
          </div>
          {tbPersonIds.length>0&&<div style={{display:"flex",flexWrap:"wrap",gap:3,marginTop:5}}>
            {tbPersonIds.map(id=>{const p=people.find(pp=>pp.id===id);if(!p)return null;return(
              <span key={id} style={{display:"inline-flex",alignItems:"center",gap:3,padding:"1px 6px 1px 1px",border:"1px solid var(--border)",fontSize:10,background:"var(--bg)"}}>
                <span style={{background:deptColors[p.department],width:16,height:16,fontSize:7,display:"flex",alignItems:"center",justifyContent:"center",color:"white",fontWeight:700}}>{getInitials(p.name)}</span>
                {p.name.split(" ")[0]}
                <span style={{cursor:"pointer",color:"var(--ink-muted)",fontSize:11}} onClick={()=>togglePerson(id)}>×</span>
              </span>
            );})}
          </div>}
        </div>

        {timeBlocks.length===0?<p className="ms-excl-empty">{t("settings.tb.none")}</p>:
        <div className="ms-excl-list">{timeBlocks.map(tb=>(
          <div key={tb.id} className="ms-excl-item" style={{flexWrap:"wrap",gap:6}}>
            <span style={{width:8,height:8,background:tb.personIds.length===0&&tb.deptIds.length===0?"var(--ink)":tb.deptIds.length>0?deptColors[tb.deptIds[0]]:"var(--accent)",flexShrink:0}}/>
            <span className="ms-excl-item-label" style={{fontWeight:600}}>{tb.label}</span>
            <span className="ms-excl-item-dates">{tb.timeStart}–{tb.timeEnd}</span>
            <span style={{fontSize:10,color:"var(--ink-muted)"}}>{daysLabel(tb.days)}</span>
            <span style={{fontSize:9,padding:"1px 5px",background:"var(--bg-selected)",color:"var(--ink-light)",fontWeight:600,letterSpacing:".2px"}}>{scopeSummary(tb)}</span>
            <button className="ms-excl-remove" onClick={()=>onRemoveTimeBlock(tb.id)}>{t("settings.remove")}</button>
          </div>
        ))}</div>}
      </div>

      <div className="ms-settings-section">
        <h3>{t("settings.exclusions")}</h3>
        <div className="ms-excl-form">
          <div><label className="ms-label">{t("settings.label")}</label><input className="ms-input" style={{width:140}} value={exLabel} onChange={e=>setExLabel(e.target.value)} placeholder={locale==="es"?"Ej: Freeze":"E.g. Freeze"}/></div>
          <div><label className="ms-label">{t("search.from")}</label><input className="ms-input" type="date" value={exStart} onChange={e=>setExStart(e.target.value)}/></div>
          <div><label className="ms-label">{t("search.to")}</label><input className="ms-input" type="date" value={exEnd} onChange={e=>setExEnd(e.target.value)}/></div>
          <button className="ms-excl-add-btn" onClick={handleAdd}>+ {t("settings.addExclusion")}</button>
        </div>
        {exclusions.length===0?<p className="ms-excl-empty">{t("settings.noExclusions")}</p>:
        <div className="ms-excl-list">{exclusions.map(ex=>(
          <div key={ex.id} className="ms-excl-item">
            <span className="ms-excl-item-label">{ex.label}</span>
            <span className="ms-excl-item-dates">{ex.start} → {ex.end}</span>
            <button className="ms-excl-remove" onClick={()=>onRemoveExclusion(ex.id)}>{t("settings.remove")}</button>
          </div>
        ))}</div>}
      </div>
      <div className="ms-settings-section">
        <h3>{t("settings.holidays")} ({holidays.length})</h3>
        <div className="ms-holiday-list">
          {holidays.map((h,i)=><div key={i} className="ms-holiday-item">
            <span className="ms-holiday-date">{fmtDate(h.date,locale)}</span>
            <span className="ms-holiday-name">{locale==="es"?h.name:h.nameEn}</span>
            <span className={`ms-holiday-scope ${h.scope}`}>{h.scope==="national"?t("settings.national"):t("settings.regional")}</span>
          </div>)}
        </div>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════
// APP
// ═══════════════════════════════════════════════════════════
export default function App(){
  const[view,setView]=useState<View>("search");
  const[locale,setLocale]=useState<Locale>("es");
  const[events]=useState<CalendarEvent[]>(()=>generateEvents());
  const[participants,setParticipants]=useState<ParticipantSelection[]>([]);
  const[results,setResults]=useState<MeetingSlotResult[]>([]);
  const[hasSearched,setHasSearched]=useState(false);
  const[isSearching,setIsSearching]=useState(false);
  const[exclusions,setExclusions]=useState<DateExclusion[]>([]);
  const[timeBlocks,setTimeBlocks]=useState<TimeBlock[]>([
    {id:"default-1",label:"Almuerzo",timeStart:"10:00",timeEnd:"10:30",days:[],personIds:[],deptIds:[]},
    {id:"default-2",label:"Almuerzo largo jueves",timeStart:"10:00",timeEnd:"11:00",days:[4],personIds:[],deptIds:[]},
  ]);
  const[calInitialWeek,setCalInitialWeek]=useState<Date|undefined>();
  const[calInitialPeople,setCalInitialPeople]=useState<string[]|undefined>();

  const now=new Date();const defFrom=new Date(now);
  defFrom.setDate(defFrom.getDate()+((8-defFrom.getDay())%7||7));defFrom.setHours(0,0,0,0);
  const defTo=addDays(defFrom,27);

  const[searchFrom,setSearchFrom]=useState(fmtDateInput(defFrom));
  const[searchTo,setSearchTo]=useState(fmtDateInput(defTo));
  const[duration,setDuration]=useState(60);
  const[workingDays,setWorkingDays]=useState(true);
  const[timeStart,setTimeStart]=useState("09:00");
  const[timeEnd,setTimeEnd]=useState("18:00");
  const[tentBusy,setTentBusy]=useState(false);
  const[maxResults,setMaxResults]=useState(10);

  const t=useCallback((k:string)=>T[locale]?.[k]??k,[locale]);
  const addParticipant=(id:string)=>{if(!participants.find(p=>p.personId===id))setParticipants(prev=>[...prev,{personId:id,required:false}]);};
  const removeParticipant=(id:string)=>{setParticipants(prev=>prev.filter(p=>p.personId!==id));};
  const toggleRequired=(id:string)=>{setParticipants(prev=>prev.map(p=>p.personId===id?{...p,required:!p.required}:p));};
  const addDepartment=(dept:Department)=>{const dp=people.filter(p=>p.department===dept);const np=[...participants];dp.forEach(p=>{if(!np.find(pp=>pp.personId===p.id))np.push({personId:p.id,required:false});});setParticipants(np);};
  const clearAll=()=>{setParticipants([]);setResults([]);setHasSearched(false);};

  const handleSearch=()=>{
    if(participants.length===0)return;setIsSearching(true);setHasSearched(true);
    setTimeout(()=>{
      const r=findSlots(participants.map(p=>p.personId),participants.filter(p=>p.required).map(p=>p.personId),duration,new Date(searchFrom+"T00:00:00"),new Date(searchTo+"T23:59:59"),events,workingDays,timeStart,timeEnd,tentBusy,maxResults,exclusions,timeBlocks);
      setResults(r);setIsSearching(false);
    },300);
  };

  const handleViewInCal=(slot:MeetingSlotResult)=>{
    setCalInitialWeek(new Date(slot.start));
    setCalInitialPeople([...slot.availableParticipants,...slot.unavailableParticipants]);
    setView("calendar");
  };

  const viewTitles:Record<View,string>={search:t("nav.search"),calendar:t("nav.calendar"),people:t("people.title"),settings:t("settings.title")};

  return(
    <>
      <style>{STYLES}</style>
      <div className="ms-app">
        <aside className="ms-sidebar">
          <div className="ms-logo"><h1>MeetingSlot</h1><p>{t("app.subtitle")}</p></div>
          <nav className="ms-nav">
            {(["search","calendar","people","settings"] as View[]).map(v=>(
              <button key={v} className={`ms-nav-item ${view===v?"active":""}`} onClick={()=>setView(v)}>{Icons[v]}<span>{t(`nav.${v}`)}</span></button>
            ))}
          </nav>
          <div className="ms-sidebar-footer">
            <div className="ms-lang-toggle">
              <button className={`ms-lang-btn ${locale==="es"?"active":""}`} onClick={()=>setLocale("es")}>ES</button>
              <button className={`ms-lang-btn ${locale==="en"?"active":""}`} onClick={()=>setLocale("en")}>EN</button>
            </div>
          </div>
        </aside>
        <div className="ms-mobile-nav">
          {(["search","calendar","people","settings"] as View[]).map(v=>(
            <button key={v} className={`ms-mobile-nav-btn ${view===v?"active":""}`} onClick={()=>setView(v)}>{Icons[v]}<span>{t(`nav.${v}`)}</span></button>
          ))}
        </div>
        <main className="ms-main">
          <div className="ms-header">
            <h2>{viewTitles[view]}</h2>
            {view==="search"&&participants.length>0&&<span style={{fontSize:11,color:"var(--ink-muted)"}}>{participants.length} {t("search.participants").toLowerCase()}</span>}
          </div>
          <div className="ms-content">
            {view==="search"&&(
              <div className="ms-search-layout">
                <div><div className="ms-panel">
                  <ParticipantSelector selected={participants} onAdd={addParticipant} onRemove={removeParticipant} onToggleReq={toggleRequired} onAddDept={addDepartment} t={t}/>
                  <div className="ms-filters">
                    <div className="ms-row">
                      <div><label className="ms-label">{t("search.from")}</label><input className="ms-input" type="date" value={searchFrom} onChange={e=>setSearchFrom(e.target.value)}/></div>
                      <div><label className="ms-label">{t("search.to")}</label><input className="ms-input" type="date" value={searchTo} onChange={e=>setSearchTo(e.target.value)}/></div>
                    </div>
                    <div><label className="ms-label">{t("search.duration")}</label>
                      <div style={{display:"flex",gap:4,marginBottom:5,flexWrap:"wrap"}}>
                        {[15,30,45,60,90,120].map(m=>(
                          <button key={m} onClick={()=>setDuration(m)} style={{padding:"8px 10px",fontSize:10,fontWeight:duration===m?700:500,fontFamily:"var(--font-body)",border:"1px solid "+(duration===m?"var(--ink)":"var(--border)"),background:duration===m?"var(--ink)":"none",color:duration===m?"white":"var(--ink-light)",cursor:"pointer",transition:"color .1s, border-color .1s, background .1s"}}>
                            {m<60?m+"m":m===60?"1h":m===90?"1.5h":m/60+"h"}
                          </button>
                        ))}
                      </div>
                      <div style={{display:"flex",gap:6,alignItems:"center"}}>
                        <input className="ms-input" type="number" min={15} max={480} step={15} value={duration} onChange={e=>{const v=Math.max(15,Math.min(480,Number(e.target.value)));setDuration(v);}} style={{width:70,textAlign:"center"}}/>
                        <span style={{fontSize:11,color:"var(--ink-muted)"}}>{duration>=60?(duration%60===0?duration/60+"h":(duration/60).toFixed(1)+"h"):"min"} — {Math.floor(duration/60)>0?Math.floor(duration/60)+"h ":"" }{duration%60>0?duration%60+"min":""}</span>
                      </div>
                    </div>
                    <div><label className="ms-label">{t("search.timeRange")}</label>
                      <div className="ms-row"><input className="ms-input" type="time" value={timeStart} onChange={e=>setTimeStart(e.target.value)}/><input className="ms-input" type="time" value={timeEnd} onChange={e=>setTimeEnd(e.target.value)}/></div>
                    </div>
                    <label className="ms-checkbox-row"><input type="checkbox" checked={workingDays} onChange={e=>setWorkingDays(e.target.checked)}/>{t("search.workingDays")}</label>
                    <label className="ms-checkbox-row"><input type="checkbox" checked={tentBusy} onChange={e=>setTentBusy(e.target.checked)}/>{t("search.tentative")}</label>
                    <div><label className="ms-label">{t("search.maxResults")}</label>
                      <select className="ms-select" value={maxResults} onChange={e=>setMaxResults(Number(e.target.value))}>{[5,10,15,20].map(n=><option key={n} value={n}>{n}</option>)}</select>
                    </div>
                  </div>
                  <div className="ms-btn-row">
                    <button className="ms-search-btn" onClick={handleSearch} disabled={participants.length===0||isSearching}>{isSearching?t("search.searching"):t("search.button")}</button>
                    {participants.length>0&&<button className="ms-clear-btn" onClick={clearAll}>{t("search.clear")}</button>}
                  </div>
                </div></div>
                <div><div className="ms-panel" style={{minHeight:320}}>
                  <div className="ms-panel-title">{t("results.title")} {hasSearched&&results.length>0&&<span style={{fontFamily:"var(--font-body)",fontSize:11,fontWeight:400,color:"var(--ink-muted)",marginLeft:6}}>({results.length})</span>}</div>
                  {!hasSearched?<div className="ms-results-empty"><div className="icon">◎</div><p>{t("results.noSearch")}</p></div>
                  :results.length===0?<div className="ms-results-empty"><div className="icon">∅</div><p>{t("results.empty")}</p><p style={{marginTop:5,fontSize:11}}>{t("results.emptyHint")}</p></div>
                  :<div className="ms-results-scroll">{results.map((s,i)=><ResultCard key={i} slot={s} locale={locale} t={t} onViewInCal={handleViewInCal}/>)}</div>}
                </div></div>
              </div>
            )}
            {view==="calendar"&&<CalendarView events={events} locale={locale} t={t} highlightSlots={results} initialPeople={calInitialPeople} initialWeek={calInitialWeek}/>}
            {view==="people"&&<PeopleView t={t} locale={locale}/>}
            {view==="settings"&&<SettingsView locale={locale} setLocale={setLocale} t={t} exclusions={exclusions} onAddExclusion={ex=>setExclusions(prev=>[...prev,ex])} onRemoveExclusion={id=>setExclusions(prev=>prev.filter(e=>e.id!==id))} timeBlocks={timeBlocks} onAddTimeBlock={tb=>setTimeBlocks(prev=>[...prev,tb])} onRemoveTimeBlock={id=>setTimeBlocks(prev=>prev.filter(tb=>tb.id!==id))}/>}
          </div>
        </main>
      </div>
    </>
  );
}
