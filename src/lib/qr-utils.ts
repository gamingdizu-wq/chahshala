import QRCode from 'qrcode'

export interface PrintableQrCardParams {
  scanUrl: string
  code: string
  buildingName: string
  floorNumber: string
  officeNumber: string
  zoneLabel?: string
  supportEmail?: string
  supportPhone?: string
  label?: string
}

function drawLeafDoodle(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  angleRad: number,
  fill: string,
  withVein = false,
) {
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(angleRad)
  ctx.scale(scale, scale)
  ctx.fillStyle = fill
  ctx.beginPath()
  ctx.moveTo(0, -24)
  ctx.bezierCurveTo(15, -10, 15, 10, 0, 24)
  ctx.bezierCurveTo(-15, 10, -15, -10, 0, -24)
  ctx.fill()
  if (withVein) {
    ctx.strokeStyle = '#344643'
    ctx.lineWidth = 2
    ctx.stroke()
    ctx.beginPath()
    ctx.moveTo(0, -20)
    ctx.lineTo(0, 20)
    ctx.stroke()
  }
  ctx.restore()
}

function drawChaiCupDoodle(ctx: CanvasRenderingContext2D, x: number, y: number, scale: number) {
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(scale, scale)
  ctx.strokeStyle = '#344643'
  ctx.lineWidth = 2.4
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  // Steam
  ctx.beginPath()
  ctx.moveTo(-10, -20)
  ctx.quadraticCurveTo(-14, -32, -8, -40)
  ctx.moveTo(0, -22)
  ctx.quadraticCurveTo(-4, -34, 2, -42)
  ctx.moveTo(10, -20)
  ctx.quadraticCurveTo(6, -32, 12, -40)
  ctx.stroke()
  // Saucer
  ctx.fillStyle = '#FFFFFF'
  ctx.beginPath()
  ctx.ellipse(0, 24, 34, 9, 0, 0, Math.PI * 2)
  ctx.fill()
  ctx.stroke()
  // Cup body
  ctx.beginPath()
  ctx.moveTo(-26, -6)
  ctx.bezierCurveTo(-26, 22, 26, 22, 26, -6)
  ctx.closePath()
  ctx.fill()
  ctx.stroke()
  // Tea surface
  ctx.fillStyle = '#E6F4C7'
  ctx.beginPath()
  ctx.ellipse(0, -6, 26, 8, 0, 0, Math.PI * 2)
  ctx.fill()
  ctx.stroke()
  // Handle
  ctx.beginPath()
  ctx.arc(27, 4, 8, -Math.PI / 2, Math.PI / 2)
  ctx.stroke()
  ctx.restore()
}

function drawSamosaDoodle(ctx: CanvasRenderingContext2D, x: number, y: number, scale: number) {
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(scale, scale)
  ctx.strokeStyle = '#344643'
  ctx.lineWidth = 2.4
  ctx.lineJoin = 'round'
  ctx.fillStyle = '#F4F9E6'
  ctx.beginPath()
  ctx.moveTo(0, -24)
  ctx.lineTo(30, 14)
  ctx.quadraticCurveTo(0, 26, -30, 14)
  ctx.closePath()
  ctx.fill()
  ctx.stroke()
  ctx.beginPath()
  ctx.moveTo(0, -24)
  ctx.quadraticCurveTo(6, 2, -10, 20)
  ctx.stroke()
  ctx.restore()
}

function drawBuildingDoodle(ctx: CanvasRenderingContext2D, x: number, y: number, scale: number) {
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(-0.12)
  ctx.scale(scale, scale)
  ctx.strokeStyle = '#344643'
  ctx.lineWidth = 2.2
  ctx.fillStyle = '#FFFFFF'
  ctx.fillRect(-30, -8, 18, 44)
  ctx.strokeRect(-30, -8, 18, 44)
  ctx.fillStyle = '#F4F9E6'
  ctx.fillRect(-12, -24, 26, 60)
  ctx.strokeRect(-12, -24, 26, 60)
  ctx.fillStyle = '#FFFFFF'
  ctx.fillRect(14, -4, 16, 40)
  ctx.strokeRect(14, -4, 16, 40)
  // Antenna
  ctx.beginPath()
  ctx.moveTo(1, -34)
  ctx.lineTo(1, -24)
  ctx.stroke()
  // Windows
  for (let row = -16; row <= 8; row += 10) {
    ctx.strokeRect(-7, row, 6, 6)
    ctx.strokeRect(3, row, 6, 6)
  }
  ctx.strokeRect(-3, 20, 8, 16)
  ctx.restore()
}

function drawDeskDoodle(ctx: CanvasRenderingContext2D, x: number, y: number, scale: number) {
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(0.1)
  ctx.scale(scale, scale)
  ctx.strokeStyle = '#344643'
  ctx.lineWidth = 2.2
  ctx.lineCap = 'round'
  // Desk top
  ctx.fillStyle = '#F4F9E6'
  ctx.fillRect(-32, 0, 64, 7)
  ctx.strokeRect(-32, 0, 64, 7)
  ctx.beginPath()
  ctx.moveTo(-26, 7)
  ctx.lineTo(-26, 32)
  ctx.moveTo(26, 7)
  ctx.lineTo(26, 32)
  ctx.stroke()
  // Lamp
  ctx.beginPath()
  ctx.moveTo(-20, 0)
  ctx.lineTo(-12, -16)
  ctx.lineTo(-4, -12)
  ctx.stroke()
  // Chair
  ctx.fillStyle = '#FFFFFF'
  ctx.fillRect(0, -14, 20, 24)
  ctx.strokeRect(0, -14, 20, 24)
  ctx.beginPath()
  ctx.moveTo(10, 10)
  ctx.lineTo(10, 28)
  ctx.moveTo(0, 28)
  ctx.lineTo(20, 28)
  ctx.stroke()
  ctx.restore()
}

/**
 * Generates a high-resolution (900x1350) portrait printable QR card PNG
 * matching the custom Chahshala card: Chai Cup, Samosa, Office Building, Desk doodles,
 * centered QR code, tilted lime-green CHAHSHALA FOOD HUB band, and Building / Office No. footer.
 */
export async function renderPrintableQrCardDataUrl(
  params: PrintableQrCardParams,
): Promise<string> {
  const W = 900
  const H = 1350
  const email = params.supportEmail || 'support@chahshala.in'
  const phone = params.supportPhone || '+91 98765 43210'
  const zone = (params.zoneLabel || 'DESK').toUpperCase()

  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext('2d')
  if (!ctx) {
    return QRCode.toDataURL(params.scanUrl, {
      width: 480,
      margin: 2,
      color: { dark: '#344643', light: '#ffffff' },
    })
  }

  // 1. Crisp White Card Background
  ctx.fillStyle = '#FFFFFF'
  ctx.fillRect(0, 0, W, H)

  ctx.strokeStyle = '#E5E7EB'
  ctx.lineWidth = 3
  ctx.strokeRect(1.5, 1.5, W - 3, H - 3)

  // 2. Top Contact Header
  ctx.fillStyle = '#344643'
  ctx.fillRect(W / 2 - 28, 72, 56, 38)
  ctx.strokeStyle = '#FFFFFF'
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.moveTo(W / 2 - 26, 74)
  ctx.lineTo(W / 2, 94)
  ctx.lineTo(W / 2 + 26, 74)
  ctx.stroke()

  ctx.textAlign = 'center'
  ctx.fillStyle = '#344643'
  ctx.font = '600 28px "Segoe UI", system-ui, sans-serif'
  ctx.fillText(email, W / 2, 148)

  ctx.save()
  ctx.translate(W / 2, 194)
  ctx.strokeStyle = '#344643'
  ctx.lineWidth = 6
  ctx.lineCap = 'round'
  ctx.beginPath()
  ctx.arc(4, 2, 16, Math.PI * 0.75, Math.PI * 1.45)
  ctx.stroke()
  ctx.restore()

  ctx.fillStyle = '#344643'
  ctx.font = '600 28px "Segoe UI", system-ui, sans-serif'
  ctx.fillText(phone, W / 2, 254)

  // 3. Chahshala-Themed Doodles
  drawChaiCupDoodle(ctx, 140, 145, 1.65)
  drawSamosaDoodle(ctx, 760, 130, 1.8)
  drawLeafDoodle(ctx, 275, 76, 0.75, 0.75, '#84CC16', true)
  drawLeafDoodle(ctx, 88, 305, 0.9, 1.2, '#84CC16', true)
  drawLeafDoodle(ctx, 825, 255, 0.75, -0.9, '#B3EA1E', true)
  drawBuildingDoodle(ctx, 165, 415, 1.75)
  drawDeskDoodle(ctx, 745, 405, 1.75)

  // 4 Floating Lime Leaves flanking QR
  drawLeafDoodle(ctx, 190, 645, 1.35, 0.35, '#B3EA1E')
  drawLeafDoodle(ctx, 222, 775, 1.0, -0.35, '#B3EA1E')
  drawLeafDoodle(ctx, 705, 620, 1.15, 0.85, '#B3EA1E')
  drawLeafDoodle(ctx, 712, 735, 1.45, -0.35, '#B3EA1E')

  // 4. Centered Floating High-Contrast QR Code
  const qrDataUrl = await QRCode.toDataURL(params.scanUrl, {
    width: 460,
    margin: 1,
    color: { dark: '#344643', light: '#FFFFFF' },
  })
  const qrImg = await new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = reject
    img.src = qrDataUrl
  })

  const qrSize = 420
  ctx.drawImage(qrImg, (W - qrSize) / 2, 470, qrSize, qrSize)

  // 5. Tilted Lime-Green Banner: CHAHSHALA / FOOD HUB
  ctx.save()
  ctx.translate(W / 2, 1055)
  ctx.rotate(-0.045)
  ctx.fillStyle = '#B3EA1E'
  ctx.fillRect(-W * 0.7, -100, W * 1.4, 200)

  ctx.fillStyle = '#344643'
  ctx.textAlign = 'center'
  ctx.font = '900 72px "Segoe UI", system-ui, sans-serif'
  ctx.fillText('CHAHSHALA', 0, 8)

  ctx.font = '700 32px "Segoe UI", system-ui, sans-serif'
  ctx.fillText('FOOD HUB', 0, 56)
  ctx.restore()

  // 6. Bottom Location Footer
  ctx.fillStyle = '#344643'
  ctx.textAlign = 'center'
  ctx.font = '800 30px "Segoe UI", system-ui, sans-serif'
  ctx.fillText(params.buildingName.toUpperCase(), W / 2, 1230)

  ctx.font = '700 24px "Segoe UI", system-ui, sans-serif'
  ctx.fillText(
    `OFFICE NO. ${params.officeNumber.toUpperCase()}  |  FLOOR ${params.floorNumber}  |  ${zone}`,
    W / 2,
    1278,
  )

  return canvas.toDataURL('image/png')
}

export async function downloadPrintableQrPng(params: PrintableQrCardParams) {
  const cardDataUrl = await renderPrintableQrCardDataUrl(params)
  const link = document.createElement('a')
  link.href = cardDataUrl
  link.download = `${params.code.toLowerCase()}-print-card.png`
  link.click()
}

export async function printQrCard(params: PrintableQrCardParams) {
  const cardDataUrl = await renderPrintableQrCardDataUrl(params)
  const win = window.open('', '_blank', 'width=520,height=780')
  if (!win) {
    await downloadPrintableQrPng(params)
    return
  }
  win.document.write(`<!doctype html>
<html>
  <head>
    <title>Print QR Card — ${params.code}</title>
    <style>
      body { margin: 0; display: flex; align-items: center; justify-content: center; min-height: 100vh; background: #f8fafc; }
      img { max-width: 100%; max-height: 96vh; box-shadow: 0 14px 36px rgba(0,0,0,0.16); border-radius: 12px; }
      @media print { body { background: #fff; } img { box-shadow: none; max-height: 100vh; } }
    </style>
  </head>
  <body>
    <img src="${cardDataUrl}" alt="Printable QR Card ${params.code}" onload="setTimeout(() => window.print(), 200)" />
  </body>
</html>`)
  win.document.close()
}
