import { useEffect, useRef, useState } from 'react'
import { CheckCircle2, ChevronRight, ShieldCheck } from 'lucide-react'
import { api } from './api'
import { formatCpfCnpj, formatPhone } from '../formats'
import { useBrand } from '../brand/BrandProvider'
import './google-access.css'

export type GoogleProof = { credential: string; nonce: string }
type Intent = 'login' | 'client' | 'partner' | 'representative' | 'link'
type GoogleId = {
  initialize: (config: { client_id:string; nonce:string; callback:(response:{credential:string})=>void; auto_select:boolean })=>void
  renderButton: (container:HTMLElement, options:Record<string,unknown>)=>void
}
declare global { interface Window { google?: { accounts?: { id?:GoogleId } } } }

let sdk:Promise<GoogleId>|undefined
function loadGoogle() {
  const id=window.google?.accounts?.id
  if (id) return Promise.resolve(id)
  if (!sdk) sdk=new Promise<GoogleId>((resolve,reject)=>{
    const script=document.createElement('script')
    const fail=()=>{window.clearTimeout(timer);script.remove();sdk=undefined;reject(new Error('O Google não carregou. Tente novamente ou use o acesso por e-mail.'))}
    const timer=window.setTimeout(fail,12000)
    script.src='https://accounts.google.com/gsi/client?hl=pt-BR'
    script.async=true
    script.onerror=fail
    script.onload=()=>{
      window.clearTimeout(timer)
      const service=window.google?.accounts?.id
      if(service)resolve(service)
      else fail()
    }
    document.head.appendChild(script)
  })
  return sdk
}

const failure=(error:unknown)=>error instanceof Error?error.message:'Não foi possível continuar. Tente novamente.'
export function GoogleButton({purpose,onProof}:{purpose:Intent;onProof:(proof:GoogleProof)=>Promise<void>|void}){
  const target=useRef<HTMLDivElement>(null)
  const callback=useRef(onProof)
  const [attempt,retry]=useState(0)
  const [message,notify]=useState('')
  const [waiting,setWaiting]=useState(false)
  const [busy,setBusy]=useState(false)
  const [visible,show]=useState(false)
  useEffect(()=>{callback.current=onProof},[onProof])
  useEffect(()=>{
    const el=target.current
    if(!el)return
    let active=true,submitted=false
    const controller=new AbortController()
    const init=async()=>{
      const response=await api<{configured:boolean;clientId?:string;nonce?:string}>('/api/auth/google/challenge',{
        method:'POST',body:JSON.stringify({purpose}),signal:controller.signal,
      })
      const {clientId,nonce}=response
      if (!active || !response.configured || !clientId || !nonce)return
      show(true)
      const id=await loadGoogle()
      if (!active)return
      id.initialize({client_id:clientId,nonce,auto_select:false,callback:({credential})=>{
        if(!active||submitted)return
        submitted=true
        setWaiting(false)
        setBusy(true)
        void Promise.resolve().then(()=>callback.current({credential,nonce})).catch(error=>{
          if(active) notify(failure(error))
        }).finally(()=>{if(active)setBusy(false)})
      }})
      id.renderButton(el,{type:'standard',theme:'outline',size:'large',shape:'pill',text:'continue_with',locale:'pt-BR',
        width:Math.min(360,el.clientWidth||280),click_listener:()=>{if(active)setWaiting(true)}})
    }
    void init().catch(error=>{if(active)notify(failure(error))})
    return ()=>{active=false;controller.abort();el.replaceChildren()}
  },[attempt,purpose])
  const reset=()=>{notify('');setWaiting(false);show(false);retry(n=>n+1)}
  return <div className="gis-access" hidden={!visible&&!message}>
    <div ref={target} hidden={!!message||busy} className="gis-control"/>
    {busy&&<small role="status">Validando acesso…</small>}
    {message&&<p role="alert">{message}</p>}
    {waiting&&<small role="status">Conclua na janela do Google. Se ela foi bloqueada ou fechada, permita pop-ups ou continue por e-mail.</small>}
    {(waiting||message)&&<button type="button" className="gis-retry" onClick={reset}>Tentar novamente</button>}
  </div>
}

export function useGoogleRegistration(purpose:'partner'|'representative'){
  const [google,select]=useState<GoogleProof>()
  const [ticket,setTicket]=useState<string>()
  const [emailCode,setCode]=useState('')
  const reset=()=>{select(undefined);setTicket(undefined);setCode('')}
  const needsConfirmation=(result:{status?:string;ticket?:unknown})=>{
    if(result.status!=='EMAIL_REQUIRED'||typeof result.ticket!=='string')return false
    setTicket(result.ticket)
    return true
  }
  const confirmation=ticket&&<label className="auth-field">
    Código de 8 dígitos enviado ao e-mail do Google
    <input inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{8}" maxLength={8} required
      value={emailCode} onChange={event=>setCode(event.target.value)}/>
    <small>O código vale por até 5 minutos. Informe-o e confirme o cadastro.</small>
  </label>
  const control=google?<div className="gis-selected"><CheckCircle2 size={19}/>Nome e e-mail pelo Google
    <button type="button" onClick={reset}>Trocar</button></div>:<GoogleButton purpose={purpose} onProof={select}/>
  return {google,reset,control,confirmation,needsConfirmation,proof:google?{
    google,password:undefined,passwordConfirmation:undefined,...(ticket&&{ticket,emailCode}),
  }:{}}
}

type Person={name:string;email:string;role:string;cpf?:string|null;whatsapp?:string|null}
export function ProfileNotice({user}:{user:Person}){
  const client=user.role==='CLIENT'
  const fields=[user.name,user.email,...(client?[user.cpf]:[]),...(user.role==='ADMINISTRATOR'?[]:[user.whatsapp])]
  const percent=Math.round(100*fields.filter(Boolean).length/fields.length)
  if(percent===100)return null
  const root=client?'cliente':user.role==='PARTNER'?'parceiro':'representante'
  return <a className="gis-profile" href={'/'+root+'/minha-conta?section=overview'}>
    <span>Perfil {percent}% completo</span> Atualizar meu cadastro <ChevronRight size={16}/></a>
}

export function ContactForm({user,onSaved}:{user:Person;onSaved?:()=>void}){
  const [cpf,setCpf]=useState('')
  const [phone,setPhone]=useState(user.whatsapp||'')
  const [message,setMessage]=useState('')
  const [busy,setBusy]=useState(false)
  const needsCpf=user.role==='CLIENT'&&!user.cpf
  const save=async()=>{
    setBusy(true)
    try {
      await api('/api/auth/contact',{method:'PATCH',body:JSON.stringify({cpf:cpf||undefined,whatsapp:phone||undefined})})
      if(onSaved)onSaved()
      else window.location.reload()
    }catch(error){setMessage(failure(error))}
    finally{setBusy(false)}
  }
  return <form className="gis-settings" onSubmit={e=>{e.preventDefault();void save()}}>
    {needsCpf&&<label>CPF<input inputMode="numeric" required={!!onSaved} autoComplete="off" value={cpf} onChange={e=>setCpf(formatCpfCnpj(e.target.value.slice(0,14)))}/><small>Confira o CPF antes de salvar. Alterações posteriores exigem atendimento.</small></label>}
    <label>WhatsApp<input type="tel" required={!!onSaved} autoComplete="tel" value={phone} onChange={e=>setPhone(formatPhone(e.target.value))}/></label>
    {message&&<p role="alert">{message}</p>}
    <button className="auth-button" disabled={busy||(!cpf&&!phone)}>{busy?'Salvando…':'Atualizar meu cadastro'}</button>
  </form>
}

type Status={configured:boolean;linked:boolean;hasPassword:boolean}
export function GoogleSecurity({children}:{children:React.ReactNode}){
  const [data,setData]=useState<Status>()
  const [password,setPassword]=useState('')
  const [message,setMessage]=useState('')
  useEffect(()=>{void api<Status>('/api/auth/google/status').then(setData).catch(e=>setMessage(failure(e)))},[])
  const change=async(google?:GoogleProof)=>{
    if(!password)throw new Error('Para confirmar sua identidade, informe a senha atual.')
    await api('/api/auth/google/'+(google?'link':'unlink'),{method:'POST',body:JSON.stringify({google,currentPassword:password})})
    setData(previous=>previous&&{...previous,linked:!!google})
    setMessage(google?'Google vinculado.':'Google desvinculado.')
    setPassword('')
  }
  return <>
    {data?.hasPassword===false?<p>Seu acesso é pelo Google. Para definir uma senha, use <a href="/recuperar-senha">Recuperar senha</a> antes de desvincular.</p>:children}
    {data&&(data.configured||data.linked)&&<section className="gis-settings">
      <h3><ShieldCheck size={19}/> {data.linked?'Google vinculado':'Vincular Google'}</h3>
      {data.hasPassword&&<>
        <label>Senha atual da plataforma<input type="password" autoComplete="current-password" value={password} onChange={e=>setPassword(e.target.value)}/></label>
        {data.linked?<button className="auth-button" type="button" disabled={!password} onClick={()=>void change().catch(e=>setMessage(failure(e)))}>Desvincular Google</button>:
          <><small>Escolha a conta Google com o mesmo e-mail do cadastro.</small><GoogleButton purpose="link" onProof={change}/></>}
      </>}
    </section>}
    {message&&<p role="status">{message}</p>}
  </>
}

type Configuration={clientId:string|null;origin:string}
export function GoogleAdmin(){
  const {brand}=useBrand()
  const [data,setData]=useState<Configuration>()
  const [clientId,setId]=useState('')
  const [busy,setBusy]=useState(false)
  const [message,setMessage]=useState('')
  const path='/api/admin/integrations/google'
  useEffect(()=>{void api<Configuration>(path).then(r=>{setData(r);setId(r.clientId||'')}).catch(e=>setMessage(failure(e)))},[])
  const save=async()=>{
    setBusy(true)
    try{
      await api(path,{method:'PUT',body:JSON.stringify({clientId})})
      setData(await api<Configuration>(path))
      setMessage('Configuração salva. O acesso está disponível no próximo carregamento.')
    }catch(e){setMessage(failure(e))}
    finally{setBusy(false)}
  }
  return <form className="gis-settings" onSubmit={e=>{e.preventDefault();void save()}}>
    <h2>Google Identity Services</h2>
    {data&&<>
      <strong>{brand.siteName} · {data.clientId?'Configurado':'Não configurado'}</strong>
      <p>No <a href="https://console.cloud.google.com/auth/clients" target="_blank" rel="noreferrer">Google Cloud Console</a>, configure a tela de consentimento e crie um cliente OAuth do tipo Aplicativo da Web. Adicione esta origem JavaScript autorizada.</p>
      <code>{data.origin}</code><small>Use o cliente desta instalação. Não informe o segredo do cliente.</small>
      <label>Client ID<input type="text" required autoComplete="off" value={clientId} onChange={e=>setId(e.target.value)}/></label>
      <button className="auth-button" disabled={busy||clientId===data.clientId}>Salvar configuração</button>
    </>}
    {message&&<p role="status">{message}</p>}
  </form>
}
