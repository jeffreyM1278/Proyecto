import {useEffect,useState} from 'react';
import {seed} from '../data/seed';
import {apiRequest} from './api';

const KEY='medcontrol-demo-v1';

const statusEquipment=(value)=>({
  OPERATIVO:'Operativo',
  ACTIVO:'Operativo',
  EN_MANTENIMIENTO:'En mantenimiento',
  FUERA_DE_SERVICIO:'Fuera de servicio',
})[value]||value||'Operativo';

const statusEquipmentApi=(value)=>({
  'Operativo':'OPERATIVO',
  'En mantenimiento':'EN_MANTENIMIENTO',
  'Fuera de servicio':'FUERA_DE_SERVICIO',
})[value]||'OPERATIVO';

const statusOrder=(value)=>({
  PENDIENTE:'Pendiente',
  EN_PROGRESO:'En proceso',
  COMPLETADA:'Completada',
  CANCELADA:'Cancelada',
})[value]||value||'Pendiente';

const roleUser=(value)=>({
  ADMIN:'Administrador',
  SUPERVISOR:'Supervisor',
  TECNICO:'Técnico',
})[value]||value||'Técnico';

function mapEquipment(row) {
  return {
    id:String(row.id),
    name:row.type||row.model||`Equipo ${row.id}`,
    model:row.model,
    serial:row.serial_number,
    maker:row.brand,
    site:row.location?.name||'Sin sede',
    status:statusEquipment(row.status),
    next:row.last_maintenance||row.next||'',
    category:row.type||'',
  };
}

function mapOrder(row) {
  return {
    id:`OT-${String(row.id).padStart(4,'0')}`,
    numericId:row.id,
    equipment:String(row.equipment_id),
    type:row.type==='PREVENTIVO'?'Preventivo':'Correctivo',
    technician:row.technician?.name||'Sin asignar',
    priority:row.priority==='CRITICA'?'Crítica':(row.priority?.charAt(0)+row.priority?.slice(1).toLowerCase()),
    date:row.scheduled_date||row.date||'',
    status:statusOrder(row.status),
    diagnosis:row.diagnosis||row.description||'',
  };
}

function mapHistory(row) {
  return {
    id:String(row.id),
    date:row.date||'',
    equipment:String(row.equipment_id),
    technician:row.user?.name||row.technician?.name||'Sin asignar',
    action:row.description||row.action||'',
    parts:(row.spareParts||[]).map(part=>part.name).join(', ')||'Ninguno',
  };
}

export function useDatabase(){
  const [db,setDb]=useState(()=>{
    try {
      const saved=localStorage.getItem(KEY);
      return saved?{...seed,...JSON.parse(saved)}:seed;
    } catch {return seed;}
  });
  const [source,setSource]=useState(localStorage.getItem('medcontrol-token')?'api':'local');

  useEffect(()=>{
    localStorage.setItem(KEY,JSON.stringify(db));
  },[db]);

  useEffect(()=>{
    if(!localStorage.getItem('medcontrol-token')) return;
    let active=true;

    async function load() {
      try {
        const [equipments,orders,locations,users,history,documents]=await Promise.all([
          apiRequest('/equipment?limit=100'),
          apiRequest('/work-orders?limit=100'),
          apiRequest('/locations'),
          apiRequest('/users?limit=100'),
          apiRequest('/history?limit=100'),
          apiRequest('/documents?limit=100'),
        ]);
        if(!active)return;
        setDb({
          equipments:(equipments.data||[]).map(mapEquipment),
          orders:(orders.data||[]).map(mapOrder),
          sites:(locations.data||[]).map(row=>({
            id:String(row.id),name:row.name,city:row.address||'',type:'Hospital',
          })),
          users:(users.data||[]).map(row=>({
            id:String(row.id),name:row.name,email:row.email,
            role:roleUser(row.role),status:row.active===false?'Inactivo':'Activo',
          })),
          history:(history.data||[]).map(mapHistory),
          documents:(documents.data||[]).map(row=>({
            id:String(row.id),
            name:row.name,
            equipment:String(row.equipment_id),
            type:row.type==='MANUAL'?'Manual':row.type==='FICHA_TECNICA'?'Ficha técnica':'Otro',
            url:'',
          })),
        });
        setSource('api');
      } catch {
        setSource('local');
      }
    }
    load();
    return ()=>{active=false;};
  },[]);

  const refresh=async()=>{
    if(!localStorage.getItem('medcontrol-token'))return;
    window.location.reload();
  };

  const add=(table,item)=>{
    setDb(prev=>({...prev,[table]:[item,...(prev[table]||[])]}));
    if(!localStorage.getItem('medcontrol-token'))return;

    const operations={
      equipments:()=>apiRequest('/equipment',{
        method:'POST',
        body:JSON.stringify({
          serial_number:item.serial,
          model:item.model,
          brand:item.maker,
          type:item.category,
          location_id:Number(db.sites.find(site=>site.name===item.site)?.id),
          status:statusEquipmentApi(item.status),
          maintenance_frequency_days:90,
        }),
      }),
      orders:()=>{
        const technician=db.users.find(user=>user.name===item.technician);
        return apiRequest('/work-orders',{
          method:'POST',
          body:JSON.stringify({
            equipment_id:Number(item.equipment),
            type:item.type==='Preventivo'?'PREVENTIVO':'CORRECTIVO',
            priority:item.priority==='Crítica'?'CRITICA':item.priority?.toUpperCase()||'MEDIA',
            assigned_to:technician?Number(technician.id):undefined,
            scheduled_date:item.date,
            description:item.diagnosis,
          }),
        });
      },
      sites:()=>apiRequest('/locations',{
        method:'POST',
        body:JSON.stringify({name:item.name,address:item.city,contact:''}),
      }),
      users:()=>apiRequest('/users',{
        method:'POST',
        body:JSON.stringify({
          name:item.name,email:item.email,password:'demo123',
          role:item.role==='Administrador'?'ADMIN':item.role==='Supervisor'?'SUPERVISOR':'TECNICO',
          active:true,
        }),
      }),
      history:()=>apiRequest('/history',{
        method:'POST',
        body:JSON.stringify({
          equipment_id:Number(item.equipment),
          technician_id:Number(db.users.find(user=>user.name===item.technician)?.id),
          type:'CORRECTIVO',
          description:item.action,
          date:item.date,
        }),
      }),
    };
    operations[table]?.().catch(error=>console.error(error.message)).finally(refresh);
  };

  const update=(table,id,patch)=>{
    setDb(prev=>({...prev,[table]:prev[table].map(x=>x.id===id||x.numericId===Number(id)?{...x,...patch}:x)}));
    if(!localStorage.getItem('medcontrol-token'))return;

    if(table==='equipments'){
      apiRequest(`/equipment/${id}`,{
        method:'PUT',
        body:JSON.stringify({
          serial_number:patch.serial,
          model:patch.model,
          brand:patch.maker,
          type:patch.category,
          location_id:Number(db.sites.find(site=>site.name===patch.site)?.id),
          status:statusEquipmentApi(patch.status),
        }),
      }).catch(error=>console.error(error.message)).finally(refresh);
    }
    if(table==='orders'){
      const numericId=patch.numericId||Number(String(id).replace(/\D/g,''))||id;
      apiRequest(`/work-orders/${numericId}`,{
        method:'PUT',
        body:JSON.stringify({
          status:patch.status==='Pendiente'?'PENDIENTE':patch.status==='En proceso'?'EN_PROGRESO':patch.status==='Completada'?'COMPLETADA':'CANCELADA',
          diagnosis:patch.diagnosis,
        }),
      }).catch(error=>console.error(error.message)).finally(refresh);
    }
  };

  const remove=(table,id)=>{
    setDb(prev=>({...prev,[table]:prev[table].filter(x=>x.id!==id)}));
    if(!localStorage.getItem('medcontrol-token'))return;
    const path=table==='equipments'?'/equipment':null;
    if(path)apiRequest(`${path}/${id}`,{method:'DELETE'}).catch(error=>console.error(error.message)).finally(refresh);
  };

  const reset=()=>{
    if(localStorage.getItem('medcontrol-token')){
      setDb({...seed});
    } else setDb(seed);
  };

  return {db,add,update,remove,reset,source};
}
