import React,{useEffect,useState} from 'react';import{createRoot}from'react-dom/client';import{BrowserRouter,Routes,Route,Navigate}from'react-router-dom';import './index.css';import Layout from './components/Layout';import Login from './pages/Login';import Dashboard from './pages/Dashboard';import Equipments,{EquipmentDetail} from './pages/Equipments';import Orders from './pages/Orders';import Maintenance from './pages/Maintenance';import {History,Sites,Documents,Users,Settings} from './pages/Other';import {useDatabase} from './utils/store';
import {login as apiLogin,logout as apiLogout,apiRequest} from './utils/api';

function App(){
  const {db,add,update,remove,reset}=useDatabase();
  const [logged,setLogged]=useState(()=>Boolean(localStorage.getItem('medcontrol-token')));

  useEffect(()=>{
    if(!logged)return;
    apiRequest('/auth/me').catch(()=>{apiLogout();setLogged(false);});
  },[]);

  async function login(email,password){
    await apiLogin(email,password);
    setLogged(true);
  }
  function logout(){
    apiLogout();
    setLogged(false);
  }
  if(!logged)return <Login onLogin={login}/>;
  return <BrowserRouter><Routes><Route element={<Layout logout={logout}/>}><Route path="/" element={<Dashboard db={db}/>}/><Route path="/equipos" element={<Equipments db={db} add={add} update={update} remove={remove}/>}/><Route path="/equipos/:id" element={<EquipmentDetail db={db}/>}/><Route path="/mantenimientos" element={<Maintenance db={db}/>}/><Route path="/ordenes" element={<Orders db={db} add={add} update={update}/>}/><Route path="/historial" element={<History db={db} add={add}/>}/><Route path="/sedes" element={<Sites db={db} add={add}/>}/><Route path="/documentos" element={<Documents db={db} add={add}/>}/><Route path="/usuarios" element={<Users db={db} add={add}/>}/><Route path="/configuracion" element={<Settings reset={reset}/>}/></Route><Route path="*" element={<Navigate to="/" replace/>}/></Routes></BrowserRouter>
}
createRoot(document.getElementById('root')).render(<React.StrictMode><App/></React.StrictMode>);
