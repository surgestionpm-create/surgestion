// SurGestión · Descarga automática del Registro de Compras (SII) → portal "Pagos de factura"
// Variables (todas como Secrets de GitHub, nunca en el código):
//   SUPABASE_URL, SUPABASE_SERVICE_KEY, SII_CLIENTES
//   SII_CLIENTES = [{"cliente_id":"<uuid>","empresa_rut":"76680620-1","login_rut":"76680620-1","clave":"..."}]
// Opcionales: DRY_RUN=1 (solo lee y cuenta, no escribe), PERIODOS=2 (mes actual + N-1 anteriores), PERIODO=202611
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createClient } from '@supabase/supabase-js';
import { chromium } from 'playwright';

const here = path.dirname(fileURLToPath(import.meta.url));
const DRY = process.env.DRY_RUN === '1' || process.env.DRY_RUN === 'true';

/* ---- reutiliza el mismo lector del portal (cuadratura.js) ---- */
function cargarParser() {
  const code = fs.readFileSync(path.join(here, '..', 'cuadratura.js'), 'utf8');
  const win = {};
  vm.runInNewContext(code, { window: win, console, TextDecoder, Date, Math, JSON, parseInt, parseFloat, isNaN, String, Number, Array, Object, RegExp });
  if (!win.CUAD || !win.CUAD._parseRCV) throw new Error('No se pudo cargar el lector de cuadratura.js');
  return win.CUAD._parseRCV;
}

const pad = (n) => String(n).padStart(2, '0');
function addDias(iso, d) { const x = new Date(iso + 'T12:00:00'); x.setDate(x.getDate() + d); return `${x.getFullYear()}-${pad(x.getMonth() + 1)}-${pad(x.getDate())}`; }
const ckey = (d) => `${d.rut_proveedor}|${d.tipo_doc}|${d.folio}`;

function periodos() {
  if (process.env.PERIODO) return [process.env.PERIODO];
  const n = Math.max(1, parseInt(process.env.PERIODOS || '2', 10));
  const hoy = new Date(); const out = [];
  for (let i = 0; i < n; i++) { const d = new Date(hoy.getFullYear(), hoy.getMonth() - i, 1); out.push(`${d.getFullYear()}${pad(d.getMonth() + 1)}`); }
  return out;
}

function partirRut(r) {
  const s = String(r).replace(/\./g, '').trim().toUpperCase();
  const m = s.match(/^(\d{6,9})-?([\dK])$/);
  if (!m) throw new Error('RUT inválido en SII_CLIENTES');
  return { num: m[1], dv: m[2], full: `${m[1]}-${m[2]}` };
}

/* ---- login SII y descarga del CSV de compras ---- */
async function descargarCSV(cfg, lista) {
  const login = partirRut(cfg.login_rut || cfg.empresa_rut), emp = partirRut(cfg.empresa_rut);
  const browser = await chromium.launch({ headless: true });
  const ctx = await browser.newContext({ locale: 'es-CL', userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36' });
  const page = await ctx.newPage();
  const out = {};
  try {
    await page.goto('https://zeusr.sii.cl/AUT2000/InicioAutenticacion/IngresoRutClave.html?https://misii.sii.cl/cgi_misii/siihome.cgi', { waitUntil: 'domcontentloaded', timeout: 60000 });
    await page.fill('#rutcntr', login.full);
    await page.fill('#clave', cfg.clave);
    await Promise.all([page.waitForLoadState('domcontentloaded'), page.click('#bt_ingresar')]);
    await page.waitForTimeout(3000);
    if (/IngresoRutClave|AUT2000/.test(page.url()) && (await page.locator('#clave').count())) throw new Error('El SII rechazó el ingreso (RUT o clave tributaria incorrectos, o bloqueo temporal).');
    // abre la aplicación del RCV para que el SII entregue el token de sesión
    await page.goto('https://www4.sii.cl/consdcvinternetui/', { waitUntil: 'domcontentloaded', timeout: 60000 });
    await page.waitForTimeout(2500);
    const cookies = await ctx.cookies();
    const token = (cookies.find((c) => c.name === 'TOKEN') || {}).value;
    if (!token) throw new Error('No se obtuvo el token de sesión del SII (cookie TOKEN).');
    for (const per of lista) {
      const r = await page.evaluate(async ({ token, emp, per }) => {
        const body = {
          metaData: { conversationId: token, transactionId: crypto.randomUUID(), namespace: 'cl.sii.sdi.lob.diii.consdcv.data.api.interfaces.FacadeService/getDetalleCompraExport', page: null },
          data: { rutEmisor: emp.num, dvEmisor: emp.dv, ptributario: per, estadoContab: 'REGISTRO', codTipoDoc: '0', operacion: 'COMPRA' }
        };
        const res = await fetch('https://www4.sii.cl/consdcvinternetui/services/data/facadeService/getDetalleCompraExport', { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json;charset=UTF-8', Accept: 'application/json, text/plain, */*' }, body: JSON.stringify(body) });
        return { status: res.status, text: await res.text() };
      }, { token, emp, per });
      if (r.status !== 200) throw new Error(`El SII respondió HTTP ${r.status} al pedir el período ${per}.`);
      let j; try { j = JSON.parse(r.text); } catch { throw new Error(`Respuesta inesperada del SII para ${per} (no es JSON).`); }
      const cod = j && j.respEstado && j.respEstado.codRespuesta;
      if (cod !== undefined && cod !== 0 && cod !== '0') {
        // codRespuesta 3 = período sin información
        if (String(cod) === '3') { out[per] = null; continue; }
        throw new Error(`El SII devolvió un error para ${per}: ${(j.respEstado.msgeRespuesta || '').toString().slice(0, 160)}`);
      }
      const data = j.data;
      const texto = Array.isArray(data) ? data.join('\n') : (typeof data === 'string' ? data : '');
      out[per] = texto.trim() ? texto : null;
    }
  } catch (e) {
    try { await page.screenshot({ path: path.join(here, 'error-sii.png') }); } catch {}
    throw e;
  } finally { await browser.close(); }
  return out;
}

/* ---- carga a Supabase (misma lógica que el botón "Cargar al portal") ---- */
async function pag(fn) { const all = []; for (let i = 0; ; i += 1000) { const { data, error } = await fn().range(i, i + 999); if (error) throw error; all.push(...data); if (data.length < 1000) break; } return all; }
async function lote(arr, fn) { for (let i = 0; i < arr.length; i += 100) { const { error } = await fn(arr.slice(i, i + 100)); if (error) throw error; } }

export async function cargarDocs(sb, clienteId, docs, { dry = false } = {}) {
  docs.forEach((d) => { d.cliente_id = clienteId; });
  const ex = await pag(() => sb.from('facturas_compra').select('rut_proveedor,tipo_doc,folio').eq('cliente_id', clienteId).order('id'));
  const set = new Set(ex.map((x) => `${x.rut_proveedor}|${x.tipo_doc}|${x.folio}`));
  const reglas = await pag(() => sb.from('proveedores_cuadratura').select('*').eq('cliente_id', clienteId).order('rut_proveedor'));
  const R = {}; reglas.forEach((r) => { R[r.rut_proveedor] = r; });
  const nuevos = docs.filter((d) => !set.has(ckey(d))), exist = docs.filter((d) => set.has(ckey(d)));
  const limpia = (d) => { const o = {}; Object.keys(d).forEach((k) => { if (k[0] !== '_') o[k] = d[k]; }); return o; };
  const ins = nuevos.map((d) => {
    const o = limpia(d), r = R[d.rut_proveedor];
    if (r) { o.categoria = r.categoria || null; o.familia = r.familia || null; o.condicion_dias = r.dias_vencimiento; if (r.dias_vencimiento != null && d.fecha_docto && d.tipo_doc != 61) o.vencimiento = addDias(d.fecha_docto, r.dias_vencimiento); }
    return o;
  });
  const upd = exist.map(limpia);
  const provN = {}; nuevos.forEach((d) => { if (!R[d.rut_proveedor] && !provN[d.rut_proveedor]) provN[d.rut_proveedor] = { cliente_id: clienteId, rut_proveedor: d.rut_proveedor, nombre: d.razon_social }; });
  if (!dry) {
    await lote(Object.values(provN), (ch) => sb.from('proveedores_cuadratura').insert(ch));
    await lote(ins, (ch) => sb.from('facturas_compra').insert(ch));
    await lote(upd, (ch) => sb.from('facturas_compra').upsert(ch, { onConflict: 'cliente_id,rut_proveedor,tipo_doc,folio' }));
  }
  return { leidas: docs.length, nuevas: ins.length, actualizadas: upd.length, proveedoresNuevos: Object.keys(provN).length };
}

async function main() {
  const parse = cargarParser();
  let clientes;
  try { clientes = JSON.parse(process.env.SII_CLIENTES || '[]'); } catch { throw new Error('El secreto SII_CLIENTES no es un JSON válido.'); }
  if (!clientes.length) throw new Error('Falta el secreto SII_CLIENTES.');
  clientes.forEach((c) => { if (c.clave) console.log('::add-mask::' + c.clave); });
  const sb = DRY && !process.env.SUPABASE_URL ? null : createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY, { auth: { persistSession: false } });
  const lista = periodos();
  console.log(`Modo: ${DRY ? 'PRUEBA (no escribe en la base)' : 'REAL'} · períodos: ${lista.join(', ')}`);
  let fallos = 0;
  for (const cfg of clientes) {
    const etiqueta = `cliente ${String(cfg.cliente_id).slice(0, 8)}…`;
    try {
      const csv = await descargarCSV(cfg, lista);
      for (const per of lista) {
        if (!csv[per]) { console.log(`${etiqueta} · ${per}: sin documentos en el SII.`); continue; }
        const docs = parse(csv[per]);
        const r = sb ? await cargarDocs(sb, cfg.cliente_id, docs, { dry: DRY }) : { leidas: docs.length, nuevas: '?', actualizadas: '?' };
        console.log(`${etiqueta} · ${per}: leídas ${r.leidas} · nuevas ${r.nuevas} · actualizadas ${r.actualizadas}${DRY ? ' (prueba, nada guardado)' : ''}`);
        if (!DRY && sb) await sb.from('sync_sii_log').insert({ cliente_id: cfg.cliente_id, periodo: `${per.slice(0, 4)}-${per.slice(4)}`, filas_leidas: r.leidas, nuevas: r.nuevas, actualizadas: r.actualizadas });
      }
    } catch (e) {
      fallos++;
      console.error(`${etiqueta}: ERROR · ${e.message}`);
      if (!DRY && sb) { try { await sb.from('sync_sii_log').insert({ cliente_id: cfg.cliente_id, periodo: lista[0], error: String(e.message).slice(0, 300) }); } catch {} }
    }
  }
  if (fallos) process.exit(1);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main().catch((e) => { console.error('ERROR:', e.message); process.exit(1); });
