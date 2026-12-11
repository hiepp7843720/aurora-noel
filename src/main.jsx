import { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { Aperture, Hand, Snowflake } from 'lucide-react'
import { dateCountdown, defaultPhotos } from './data'
import { defaultTrack, useSound } from './sound'
import { HandController } from './hand'
import { Intro } from './intro'
import { config } from './config'
import './styles.css'

// Bản chỉ xem: không có bảng tùy chỉnh, không tải ảnh/nhạc lên, không chia sẻ.
const lite=new URLSearchParams(location.search).has('lite')
const settings={
  particles:lite?1500:6000,boxes:lite?80:220,bells:lite?80:220,
  primary:'#ffd98a',accent:'#ff5964',box1:'#a02a41',box2:'#2d7561',bellColor:'#f2c14e',
}
const emptyHand={x:.5,y:.5,present:false,gesture:'idle'}
const base=import.meta.env.BASE_URL
const musicSrc=config.music?base+config.music:defaultTrack
let sceneModule
const loadScene=()=>sceneModule??=import('./scene')

function Countdown() {
  const [now,setNow]=useState(()=>new Date())
  useEffect(()=>{
    const timer=setInterval(()=>setNow(new Date()),1000)
    return ()=>clearInterval(timer)
  },[])
  const {festive,values}=dateCountdown(now)
  return <div className="countdown" aria-label="Đếm ngược đến Giáng sinh">
    <div className="countdown-label"><span/>{festive?'Hôm nay là Giáng sinh':'Còn đến Giáng sinh'}<span/></div>
    <div className="countdown-digits">
      {values.map((value,index)=><div className="countdown-unit" key={index}>
        <strong>{String(value).padStart(2,'0')}</strong><span>{['ngày','giờ','phút','giây'][index]}</span>
      </div>)}
    </div>
  </div>
}

function App() {
  const [intro,setIntro]=useState(true)
  const [revealing,setRevealing]=useState(false)
  const [tracking,setTracking]=useState(false)
  const [cameraStatus,setCameraStatus]=useState('off')
  const [error,setError]=useState(false)
  const [photos]=useState(()=>config.photos.length
    ?config.photos.map((file,index)=>({id:'photo-'+index,name:file,url:base+'photos/'+file}))
    :defaultPhotos())
  const view=useRef(null), world=useRef(null), hand=useRef(emptyHand), audio=useRef(0)
  const sound=useSound(audio)

  useEffect(()=>{loadScene().catch(()=>{})},[])
  useEffect(()=>{
    if(!revealing)return
    let cancelled=false
    loadScene().then(({createWorld})=>{
      if(cancelled)return
      world.current=createWorld(view.current,{lite,config:settings,hand,audio,onStatus:()=>{}})
      world.current.photos(photos)
      world.current.setMode('tree')
    }).catch(err=>{
      if(cancelled)return
      console.error(err)
      setError(true)
    })
    return ()=>{cancelled=true;world.current?.dispose();world.current=null}
  },[revealing])

  function toggleHand() {
    setCameraStatus(tracking?'off':'loading')
    setTracking(!tracking)
  }
  return <div className="app" data-lite={lite} onPointerDownCapture={()=>sound.unlock()}>
    <audio ref={sound.element} src={musicSrc} crossOrigin="anonymous" preload="auto" loop/>
    <div className="world" ref={view}/>
    {revealing&&<>
      <div className="scene-shade" aria-hidden="true"/>
      <header className="topbar">
        <div className="brand"><div className="brand-icon"><Snowflake size={23} strokeWidth={1.35}/></div><span>Aurora <em>Noël</em></span></div>
      </header>
      <main className="hero">
        <div className="hero-copy">
          <h1 lang="en">Merry <em>Christmas</em></h1>
          <p className={'hero-wish'+(config.name?' is-personal':'')}>
            {config.name?<><strong>{config.name}</strong>, {config.message}</>:config.message}
          </p>
          <div className="hero-actions"><Countdown/></div>
        </div>
      </main>
      <nav className="dock" aria-label="Cử chỉ tay">
        <button onClick={toggleHand} aria-pressed={tracking} data-camera={cameraStatus}>
          <Hand size={20}/><span>{tracking?'Tắt cử chỉ tay':'Bật cử chỉ tay'}</span>
        </button>
      </nav>
      {tracking&&<HandController currentHand={hand} onStatus={setCameraStatus}/>}
      {error&&<div className="world-error" role="alert"><Aperture size={21}/> Thiết bị này không mở được cảnh 3D. Hãy kiểm tra WebGL của trình duyệt. <a href="?lite">Thử chế độ nhẹ</a></div>}
    </>}
    {intro&&<Intro name={config.name} message={config.message} blocked={sound.blocked} onUnlock={sound.unlock} onReveal={()=>setRevealing(true)} onFinish={()=>setIntro(false)}/>}
  </div>
}
createRoot(document.getElementById('root')).render(<App/>)
