import {useState} from 'react'
import {QRCodeSVG} from 'qrcode.react'

const css = `
.sg{max-width:560px;margin:0 auto;padding:16px}
.sg-ctl{display:flex;gap:8px;flex-wrap:wrap;align-items:end;margin-bottom:16px}
.sg-ctl label{flex:1;min-width:220px;margin:0}
.sg-ctl button{padding:12px 18px;border:0;border-radius:10px;background:#2a1630;color:#fff;font-weight:800;cursor:pointer}
.sg-card{background:#f4b8c4;color:#2a1630;border:4px solid #2a1630;border-radius:28px;padding:28px;text-align:center;box-shadow:0 10px 0 #2a1630}
.sg-card h1{margin:0;font-size:56px;line-height:1}
.sg-card .sg-name{font-size:22px;margin-bottom:10px}
.sg-qr{background:#fff;border:3px solid #2a1630;border-radius:18px;padding:16px;display:inline-block;margin:18px 0}
.sg-qr svg{display:block;width:min(70vw,320px);height:auto}
.sg-steps{text-align:left;max-width:380px;margin:0 auto;font-size:18px;font-weight:600;padding-left:22px}
.sg-small{margin-top:16px;font-size:14px;opacity:.85}
@media print{.sg-no-print{display:none!important}body{background:#fff!important}.sg{padding:0}.sg-card{box-shadow:none}}
`

export default function Sign() {
  const [url, setUrl] = useState(window.location.origin)
  return <div className="sg">
    <style>{css}</style>
    <div className="sg-ctl sg-no-print">
      <label>Address the QR code opens (use your live website address before printing)
        <input value={url} onChange={e => setUrl(e.target.value)}/></label>
      <button onClick={() => window.print()}>Print sign</button>
    </div>
    <div className="sg-card">
      <div className="big sg-name">Over Easy</div>
      <h1 className="big">Scan to get in line</h1>
      <div className="sg-qr"><QRCodeSVG value={url || ' '} size={320} level="M"/></div>
      <ol className="sg-steps">
        <li>Scan this code with your phone camera</li>
        <li>Enter your name and party size</li>
        <li>Wait anywhere. We'll buzz your phone when your table is ready</li>
      </ol>
      <div className="sg-small">No phone? Ask the host to add you to the line.</div>
    </div>
  </div>
}
