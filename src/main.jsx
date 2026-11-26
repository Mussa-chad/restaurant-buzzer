import React from 'react'
import {createRoot} from 'react-dom/client'
import Guest from './pages/Guest'
import Host from './pages/Host'
import Sign from './pages/Sign'
import './styles.css'
const path = window.location.pathname
const Page = path.startsWith('/host') ? Host : path.startsWith('/sign') ? Sign : Guest
createRoot(document.getElementById('root')).render(<Page/>)
