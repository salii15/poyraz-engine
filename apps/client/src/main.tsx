/// <reference types="vite/client" />
import '@fontsource-variable/manrope'
import {createRoot} from 'react-dom/client'
import {Launcher} from './player'
const query=new URLSearchParams(location.search)
if(import.meta.env.MODE==='mobile'||query.has('player')){
 document.title='Poyraz Player'
 createRoot(document.getElementById('root')!).render(<Launcher/>)
}else{
 void import('./demo')
}
