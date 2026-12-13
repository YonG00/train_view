import React,{useLayoutEffect,useRef} from 'react'
import {createRoot} from 'react-dom/client'
import {Player} from '@remotion/player'
import {useCurrentFrame,useVideoConfig,interpolate,Easing} from 'remotion'
import {createRide} from './ride.js'

// The preview and interactive experience call the same WebGL drawing function.
const instances=new WeakMap()
function Glance(){
 const frame=useCurrentFrame()
 const {fps,width,height}=useVideoConfig()
 const canvas=useRef(null)
 useLayoutEffect(()=>{
  const node=canvas.current
  if(!instances.has(node))instances.set(node,createRide(node).then(ride=>{
   ride.resize(width,height)
   return ride
  }))
  let active=true
  const turn=interpolate(frame/fps,[0,1.6,5,10,14,18],[0,0,1,1,0,0],{
   easing:Easing.inOut(Easing.sin),extrapolateRight:'clamp'})
  instances.get(node).then(ride=>{
   if(active)ride.render(frame/fps,.77*turn,.097*turn)
  })
  return ()=>{active=false}
 },[frame,fps,width,height])
 return <canvas ref={canvas} style={{width:'100%',height:'100%'}}/>
}
createRoot(document.querySelector('#player')).render(
 <Player component={Glance} durationInFrames={540} compositionWidth={1280}
 compositionHeight={720} fps={30} controls loop style={{width:'100%'}}/>
)
