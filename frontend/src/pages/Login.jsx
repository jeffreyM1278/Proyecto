import React,{useState} from 'react';
import {Activity,Eye,EyeOff,ShieldCheck} from 'lucide-react';

export default function Login({onLogin,loading:initialLoading=false,error:initialError=''}) {
  const [email,setEmail]=useState('admin@medcontrol.demo');
  const [password,setPassword]=useState('demo123');
  const [show,setShow]=useState(false);
  const [loading,setLoading]=useState(initialLoading);
  const [error,setError]=useState(initialError);

  async function submit(event) {
    event.preventDefault();
    setLoading(true);
    setError('');
    try {
      await onLogin(email,password);
    } catch (loginError) {
      setError(loginError.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-brand-50 p-5">
      <div className="grid w-full max-w-4xl overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-xl md:grid-cols-2">
        <div className="hidden flex-col justify-between bg-brand-900 p-12 text-white md:flex">
          <div className="flex items-center gap-3 text-2xl font-extrabold"><Activity/>MedControl</div>
          <div><h1 className="text-4xl font-extrabold leading-tight">Mantenimiento inteligente, equipos confiables.</h1><p className="mt-5 text-brand-100">Centraliza equipos, órdenes y cronogramas en una sola plataforma.</p></div>
          <div className="flex items-center gap-2 text-sm text-brand-100"><ShieldCheck size={18}/> Acceso seguro mediante JWT</div>
        </div>
        <form onSubmit={submit} className="space-y-6 p-8 md:p-12">
          <div><div className="mb-5 flex items-center gap-2 text-xl font-bold text-brand-900 md:hidden"><Activity/>MedControl</div><h2 className="text-2xl font-extrabold text-brand-900">Bienvenido de nuevo</h2><p className="mt-2 text-sm text-slate-500">Inicia sesión para continuar.</p></div>
          {error&&<p className="rounded-xl bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-700" role="alert">{error}</p>}
          <label className="block"><span className="label">Correo electrónico</span><input className="field" type="email" required value={email} onChange={e=>setEmail(e.target.value)}/></label>
          <label className="block"><span className="label">Contraseña</span><span className="relative block"><input className="field pr-11" type={show?'text':'password'} required value={password} onChange={e=>setPassword(e.target.value)}/><button type="button" onClick={()=>setShow(!show)} aria-label={show?'Ocultar contraseña':'Mostrar contraseña'} className="absolute right-3 top-3 text-slate-500">{show?<EyeOff size={18}/>:<Eye size={18}/>}</button></span></label>
          <button className="btn-primary w-full" type="submit" disabled={loading}>{loading?'Iniciando sesión...':'Iniciar sesión'}</button>
        </form>
      </div>
    </div>
  );
}
