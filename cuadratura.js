/* SurGestión · Cuadratura de facturas (portal del cliente + admin) · v1 */
(function(){
'use strict';
var BANCOS=['Banco de Chile','Santander','BancoEstado','BCI','Itaú','Scotiabank','Banco Falabella','Banco Security','Otro'];
var MEDIOS=['Transferencia','Cheque','Efectivo','Débito/Crédito'];
var TIPOS={33:'Factura',34:'Factura exenta',46:'Factura de compra',56:'Nota de débito',61:'Nota de crédito'};
var MESES=['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'];

function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
function fm(n){n=Math.round(+n||0);return (n<0?'-':'')+'$'+Math.abs(n).toLocaleString('es-CL');}
function fd(s){if(!s)return '';var p=String(s).slice(0,10).split('-');return p.length==3?p[2]+'/'+p[1]+'/'+p[0]:s;}
function pad(n){return ('0'+n).slice(-2);}
function hoy(){var d=new Date();return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());}
function mesDe(s){return s?String(s).slice(0,7):'';}
function mesTxt(k){if(!k)return '';var p=k.split('-');return MESES[+p[1]-1]+' '+p[0];}
function norm(s){return String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase().replace(/\s+/g,' ').trim();}
function sumA(a,f){var t=0;for(var i=0;i<a.length;i++)t+=f(a[i])||0;return t;}
function addDias(iso,d){var x=new Date(iso+'T12:00:00');x.setDate(x.getDate()+d);return x.getFullYear()+'-'+pad(x.getMonth()+1)+'-'+pad(x.getDate());}

function pag(mk){var out=[],step=1000;function go(i){return mk().range(i,i+step-1).then(function(r){if(r.error)throw r.error;var d=r.data||[];out=out.concat(d);return d.length<step?out:go(i+step);});}return go(0);}

var CSS='.cuad{--cn:#1B3A5C;--cb:#3A8FD1;--cl:#EBF5FB;--cm:#5E7A94;--cbd:#C8DEF0;--cg:#27AE60;--cr:#E74C3C;--co:#E67E22;--cbg:#F5F9FC;color:#1E2D3D;font-size:13px;line-height:1.5}'
+'.cuad *{box-sizing:border-box}'
+'.cuad .tabs{display:flex;gap:2px;overflow-x:auto;-webkit-overflow-scrolling:touch;border-bottom:1px solid var(--cbd);margin:0 0 14px;white-space:nowrap}'
+'.cuad .tabs button{border:0;background:none;color:var(--cm);padding:10px 12px;font-size:13px;cursor:pointer;border-bottom:2px solid transparent;font-family:inherit;flex:0 0 auto}'
+'.cuad .tabs button.on{color:var(--cn);border-bottom-color:var(--cb);font-weight:600}'
+'.cuad .kpis{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin:0 0 14px}'
+'.cuad .kpi{background:#fff;border:1px solid var(--cbd);border-radius:10px;padding:11px 13px;min-width:0}'
+'.cuad .kpi small{display:block;font-size:11px;color:var(--cm);text-transform:uppercase;letter-spacing:.5px}'
+'.cuad .kpi b{font-size:18px;color:var(--cn);word-break:break-word}'
+'.cuad .pl{display:inline-block;font-size:11px;font-weight:600;padding:2px 9px;border-radius:20px;white-space:nowrap}'
+'.cuad .g{background:#E9F7EF;color:#1E8449}.cuad .rr{background:#FDEDEC;color:#C0392B}.cuad .o{background:#FEF5E7;color:#B9770E}.cuad .b{background:#EBF5FB;color:#1B3A5C}.cuad .n{background:#EEF2F6;color:#5E7A94}'
+'.cuad .row{display:flex;gap:8px;flex-wrap:wrap;align-items:center}'
+'.cuad .ch{border:1px solid var(--cbd);background:#fff;color:var(--cn);border-radius:20px;padding:6px 13px;font-size:12px;cursor:pointer;font-family:inherit}'
+'.cuad .ch.on{background:var(--cn);color:#fff;border-color:var(--cn)}'
+'.cuad .bt{background:var(--cn);color:#fff;border:0;border-radius:8px;padding:8px 14px;font-size:12.5px;cursor:pointer;font-family:inherit}'
+'.cuad .bs{background:#fff;color:var(--cn);border:1px solid var(--cbd);border-radius:8px;padding:7px 12px;font-size:12.5px;cursor:pointer;font-family:inherit}'
+'.cuad .bt:disabled,.cuad .bs:disabled{opacity:.5;cursor:default}'
+'.cuad select,.cuad input[type=number],.cuad input[type=date],.cuad input[type=text]{border:1px solid var(--cbd);border-radius:8px;padding:6px 9px;font-size:13px;color:var(--cn);background:#fff;height:36px;font-family:inherit;max-width:100%}'
+'.cuad .prov{background:#fff;border:1px solid var(--cbd);border-radius:10px;margin:0 0 8px;overflow:hidden}'
+'.cuad .ph{display:flex;align-items:center;gap:8px;padding:12px 14px;cursor:pointer;width:100%;border:0;background:#fff;text-align:left;font-size:13px;color:#1E2D3D;flex-wrap:wrap;font-family:inherit}'
+'.cuad .ph .nm{flex:1;min-width:150px;font-weight:600;color:var(--cn)}'
+'.cuad .inv{display:grid;grid-template-columns:1.1fr .8fr 1.7fr .9fr 1.6fr 1.3fr 1.1fr;gap:8px;padding:9px 12px;border-top:1px solid var(--cbd);align-items:center}'
+'.cuad .inv.h{background:var(--cbg);font-size:11px;color:var(--cm);text-transform:uppercase;letter-spacing:.4px;padding:7px 12px}'
+'.cuad .inv>div{min-width:0}'
+'.cuad .tr{text-align:right}'
+'.cuad .det{background:var(--cbg);border-top:1px solid var(--cbd);padding:10px 14px}'
+'.cuad .box{background:#fff;border:1px solid var(--cbd);border-radius:10px;padding:14px;margin:0 0 12px}'
+'.cuad .box.hl{border:2px solid var(--cb)}'
+'.cuad .pf{display:grid;grid-template-columns:54px 1fr 1.1fr 1.2fr auto;gap:8px;align-items:center;margin:0 0 8px}'
+'.cuad .pf input,.cuad .pf select{width:100%}'
+'.cuad .tbl{width:100%;border-collapse:collapse;background:#fff;font-size:12.5px}'
+'.cuad .tbl th{font-size:11px;color:var(--cm);text-transform:uppercase;letter-spacing:.4px;text-align:left;padding:8px;background:var(--cbg);border-bottom:1px solid var(--cbd)}'
+'.cuad .tbl td{padding:8px;border-bottom:1px solid var(--cbd);vertical-align:middle}'
+'.cuad .wrapx{overflow-x:auto;-webkit-overflow-scrolling:touch;border:1px solid var(--cbd);border-radius:10px;background:#fff}'
+'.cuad .note{color:var(--cm);font-size:12px}'
+'.cuad .msg{padding:9px 12px;border-radius:8px;margin:0 0 12px;font-size:12.5px}'
+'.cuad .msg.ok{background:#E9F7EF;color:#1E8449}.cuad .msg.er{background:#FDEDEC;color:#C0392B}'
+'.cuad .rgl{display:grid;grid-template-columns:2fr 1.6fr 1.6fr 1fr;gap:8px;padding:9px 12px;border-top:1px solid var(--cbd);align-items:center}'
+'.cuad .rgl.h{background:var(--cbg);font-size:11px;color:var(--cm);text-transform:uppercase;letter-spacing:.4px;border-top:0}'
+'.cuad .rgl select,.cuad .rgl input{width:100%}'
+'@media(max-width:760px){'
+'.cuad .kpis{grid-template-columns:repeat(2,1fr)}'
+'.cuad .inv.h,.cuad .rgl.h{display:none}'
+'.cuad .inv{display:block;padding:12px 14px}'
+'.cuad .inv>div{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:4px 0;text-align:right}'
+'.cuad .inv>div::before{content:attr(data-l);color:var(--cm);font-size:11px;text-transform:uppercase;letter-spacing:.4px;text-align:left;flex:0 0 auto}'
+'.cuad .inv>div.nolabel::before{content:none}.cuad .inv>div.nolabel{justify-content:flex-end}'
+'.cuad .inv select,.cuad .inv input[type=date]{max-width:60%;min-width:0}'
+'.cuad .pf{grid-template-columns:1fr 1fr}.cuad .pf .pn{grid-column:1/-1;font-weight:600}'
+'.cuad .rgl{display:block}.cuad .rgl>div{padding:4px 0}.cuad .rgl>div::before{content:attr(data-l);display:block;color:var(--cm);font-size:11px;text-transform:uppercase}'
+'.cuad .bt,.cuad .bs,.cuad .ch{min-height:38px}'
+'}';
function inyectarCss(){if(document.getElementById('cuad-css'))return;var s=document.createElement('style');s.id='cuad-css';s.textContent=CSS;document.head.appendChild(s);}

/* ===================== CLIENTE ===================== */
function mountCliente(sb,cliente,root){
  inyectarCss();root.classList.add('cuad');
  var S={sb:sb,cli:cliente,root:root,tab:'fac',fil:'Todas',open:{},det:{},sel:null,pf:null,cp:null,edV:null,F:[],C:[],R:[],G:[],SOL:[],CATP:[],RE:{},msg:null,mesAnt:null,infMes:null,infEst:'Todas',cargando:true};

  function msg(t,ok){S.msg={t:t,ok:ok!==false};render();}
  function cargar(){
    S.cargando=true;
    return Promise.all([
      pag(function(){return sb.from('facturas_compra').select('*').eq('cliente_id',cliente.id).order('fecha_docto',{ascending:false});}),
      pag(function(){return sb.from('facturas_cuotas').select('*').eq('cliente_id',cliente.id).order('numero',{ascending:true});}),
      pag(function(){return sb.from('proveedores_cuadratura').select('*').eq('cliente_id',cliente.id);}),
      pag(function(){return sb.from('guias_despacho').select('*').eq('cliente_id',cliente.id).order('fecha_docto',{ascending:false});}),
      pag(function(){return sb.from('solicitudes_pdf').select('*').eq('cliente_id',cliente.id);}),
      pag(function(){return sb.from('eerr_catalogo').select('categoria,familia,categoria_n,familia_n').or('cliente_id.is.null,cliente_id.eq.'+cliente.id);})
    ]).then(function(r){
      S.F=r[0];S.C=r[1];S.R=r[2];S.G=r[3];S.SOL=r[4];
      var seen={},pares=[];(r[5]||[]).forEach(function(c){var ca=(c.categoria||'').trim();if(!ca)return;var fa=(c.familia||'').trim();var k=norm(ca)+'|'+norm(fa);if(seen[k])return;seen[k]=1;pares.push({ca:ca,fa:fa});});
      pares.sort(function(a,b){return (a.ca+a.fa).localeCompare(b.ca+b.fa,'es');});S.CATP=pares;
      calc();S.cargando=false;
    });
  }

  /* ---- cálculos ---- */
  var porId,cuotasDe,ncDe,rutaR;
  function calc(){
    porId={};cuotasDe={};ncDe={};rutaR={};
    S.F.forEach(function(f){porId[f.id]=f;});
    S.C.forEach(function(c){(cuotasDe[c.factura_id]=cuotasDe[c.factura_id]||[]).push(c);});
    S.F.forEach(function(f){if(f.tipo_doc==61&&f.factura_ref_id){(ncDe[f.factura_ref_id]=ncDe[f.factura_ref_id]||[]).push(f);}});
    S.R.forEach(function(r){rutaR[r.rut_proveedor]=r;});
    var ms={},hm=hoy().slice(0,7);S.F.forEach(function(f){var m=mesDe(f.fecha_docto);if(m)ms[m]=1;});
    var lista=Object.keys(ms).sort();var ok=lista.filter(function(m){return m<=hm;});
    S.cur=ok.length?ok[ok.length-1]:(lista.length?lista[lista.length-1]:hm);
    S.meses=lista;
    if(!S.mesAnt||S.mesAnt>=S.cur)S.mesAnt=lista.filter(function(m){return m<S.cur;}).pop()||null;
    if(!S.infMes)S.infMes=S.cur;
  }
  function esNC(f){return f.tipo_doc==61;}
  function ef(f){var t=+f.monto_total||0;if(esNC(f))return -t;var nc=ncDe[f.id]||[];return t-sumA(nc,function(n){return +n.monto_total||0;});}
  function pagado(f){return sumA((cuotasDe[f.id]||[]).filter(function(c){return c.pagada;}),function(c){return +c.monto;});}
  function saldo(f){if(esNC(f))return 0;return Math.max(0,ef(f)-pagado(f));}
  function sinPlan(f){return Math.max(0,ef(f)-sumA(cuotasDe[f.id]||[],function(c){return +c.monto;}));}
  function venc(f){return f.vencimiento||f.vencimiento_pdf||null;}
  function vencida(f){var v=venc(f);return saldo(f)>0&&!f.en_disputa&&!!v&&v<hoy();}
  function estadoPill(f){
    if(esNC(f))return f.factura_ref_id?'<span class="pl g">NC vinculada</span>':'<span class="pl o">NC sin vincular</span>';
    var p=pagado(f),s=saldo(f),h='';
    if(f.estado_pago=='anulada')return '<span class="pl n">Anulada</span>';
    if(s<=0&&ef(f)>0)h='<span class="pl g">Pagada</span>';else if(s<=0)h='<span class="pl n">Sin saldo</span>';else if(p>0)h='<span class="pl o">Parcial</span>';else h='<span class="pl b">Pendiente</span>';
    if(vencida(f))h+=' <span class="pl rr">Vencida</span>';if(f.en_disputa)h+=' <span class="pl rr">En disputa</span>';
    return h;
  }
  function visibles(){return S.F.filter(function(f){var m=mesDe(f.fecha_docto);if(m==S.cur)return true;if(esNC(f))return !f.factura_ref_id;return saldo(f)>0&&f.estado_pago!='anulada';});}
  function catTxt(f){return f.categoria?(f.categoria+(f.familia?' · '+f.familia:'')):'';}
  function medios(f){var s={};(cuotasDe[f.id]||[]).forEach(function(c){if(c.pagada&&c.metodo_pago)s[c.metodo_pago]=1;});return Object.keys(s);}

  /* ---- render ---- */
  function render(){
    if(S.cargando){root.innerHTML='<div class="note" style="padding:14px">Cargando cuadratura…</div>';return;}
    var tabs=[['fac','Facturas'],['reg','Reglas por proveedor'],['gui','Guías de despacho'],['ant','Meses anteriores'],['inf','Informe']];
    var h='<div class="tabs" role="tablist">'+tabs.map(function(t){return '<button role="tab" class="'+(S.tab==t[0]?'on':'')+'" data-a="tab" data-k="'+t[0]+'">'+t[1]+'</button>';}).join('')+'</div>';
    if(S.msg)h+='<div class="msg '+(S.msg.ok?'ok':'er')+'" role="status">'+esc(S.msg.t)+'</div>';
    h+={fac:vFac,reg:vReg,gui:vGui,ant:vAnt,inf:vInf}[S.tab]();
    var y=window.scrollY;root.innerHTML=h;
    if(S.pf)chk();
  }

  function kpis(vis){
    var por=0,venS=0,venN=0,sc=0;
    vis.forEach(function(f){if(esNC(f))return;var s=saldo(f);if(s>0){por+=s;if(vencida(f)){venS+=s;venN++;}}if(!f.categoria)sc++;});
    var mes=sumA(S.C.filter(function(c){return c.pagada&&mesDe(c.fecha_pago)==S.cur;}),function(c){return +c.monto;});
    return '<div class="kpis"><div class="kpi"><small>Por pagar</small><b>'+fm(por)+'</b></div><div class="kpi"><small>Vencidas</small><b style="color:#E74C3C">'+fm(venS)+'</b><small style="text-transform:none">'+venN+' factura'+(venN==1?'':'s')+'</small></div><div class="kpi"><small>Pagado en el mes</small><b style="color:#27AE60">'+fm(mes)+'</b></div><div class="kpi"><small>Sin categoría</small><b style="color:#E67E22">'+sc+'</b><small style="text-transform:none">factura'+(sc==1?'':'s')+'</small></div></div>';
  }
  function opcionesCat(sel){
    var h='<option value="">'+(sel?'Quitar categoría':'Elegir…')+'</option>',ok=false;
    S.CATP.forEach(function(p){var v=p.ca+'||'+p.fa;var s=v==sel;if(s)ok=true;h+='<option value="'+esc(v)+'"'+(s?' selected':'')+'>'+esc(p.ca+(p.fa?' · '+p.fa:''))+'</option>';});
    if(sel&&!ok){var q=sel.split('||');h+='<option value="'+esc(sel)+'" selected>'+esc(q[0]+(q[1]?' · '+q[1]:''))+'</option>';}
    return h;
  }
  function vFac(){
    var vis=visibles(),h='<div class="row" style="justify-content:space-between;margin:0 0 10px"><span class="pl b">'+esc(mesTxt(S.cur))+'</span><span class="note">Banco de pago: <b style="color:#1B3A5C">'+esc(S.cli.banco_pago||'sin definir')+'</b></span></div>'+kpis(vis);
    h+='<div class="row" style="margin:0 0 12px">'+['Todas','Pendientes','Vencidas','Pagadas'].map(function(c){return '<button class="ch'+(S.fil==c?' on':'')+'" data-a="fil" data-k="'+c+'">'+c+'</button>';}).join('')+'</div>';
    var grupos={};vis.filter(function(f){
      if(S.fil=='Pendientes')return !esNC(f)&&saldo(f)>0;if(S.fil=='Vencidas')return vencida(f);if(S.fil=='Pagadas')return !esNC(f)&&saldo(f)<=0&&ef(f)>0;return true;
    }).forEach(function(f){(grupos[f.rut_proveedor]=grupos[f.rut_proveedor]||[]).push(f);});
    var ruts=Object.keys(grupos).sort(function(a,b){return norm(grupos[a][0].razon_social).localeCompare(norm(grupos[b][0].razon_social));});
    if(!ruts.length)h+='<div class="box note">No hay facturas para mostrar con este filtro.</div>';
    ruts.forEach(function(rut){
      var fs=grupos[rut],r=rutaR[rut]||{},abierto=!!S.open[rut],sd=sumA(fs,saldo);
      h+='<div class="prov"><button class="ph" data-a="prov" data-k="'+esc(rut)+'" aria-expanded="'+abierto+'"><span style="color:#5E7A94">'+(abierto?'▾':'▸')+'</span><span class="nm">'+esc(fs[0].razon_social)+'</span>'
        +(r.categoria?'<span class="pl b">'+esc(r.categoria+(r.familia?' · '+r.familia:''))+'</span>':'<span class="pl o">Sin categoría</span>')
        +'<span class="pl n">'+(r.dias_vencimiento==null?'Sin plazo':r.dias_vencimiento==0?'Contado':'Vence a '+r.dias_vencimiento+' días')+'</span><b style="min-width:90px;text-align:right">'+fm(sd)+'</b></button>';
      if(abierto){
        h+='<div class="inv h"><div>Documento</div><div>Emisión</div><div>Vencimiento</div><div class="tr">Total</div><div>Categoría</div><div>Estado</div><div></div></div>';
        fs.forEach(function(f){h+=filaFac(f);if(S.det[f.id])h+=detalle(f);if(S.sel==f.id&&S.pf)h+=formPago(f);});
      }
      h+='</div>';
    });
    return h;
  }
  function filaFac(f){
    var id=esc(f.id),nc=esc(f.id),t=esc(TIPOS[f.tipo_doc]||('Tipo '+f.tipo_doc)),pdfBtn='';
    if(f.pdf_path)pdfBtn=' <button class="bs" style="padding:2px 8px;min-height:0" data-a="verpdf" data-id="'+id+'" aria-label="Ver PDF">PDF</button>';
    else if(mesDe(f.fecha_docto)<S.cur)pdfBtn=pidioPdf(f)?' <span class="pl o">PDF solicitado</span>':' <button class="bs" style="padding:2px 8px;min-height:0" data-a="solpdf" data-id="'+id+'">Solicitar PDF</button>';
    var doc='<b>'+esc(f.folio)+'</b>'+(f.tipo_doc!=33?' <span class="pl n">'+t+'</span>':'')+pdfBtn;
    var vv='';
    if(esNC(f))vv='<span class="note">—</span>';
    else if(saldo(f)<=0)vv=venc(f)?fd(venc(f)):'<span class="note">—</span>';
    else if(S.edV==f.id||!venc(f))vv='<input type="date" data-c="vencset" data-id="'+id+'" aria-label="Vencimiento de la factura '+esc(f.folio)+'" value="'+esc(venc(f)||'')+'">'+(venc(f)?' <button class="bs" data-a="vencx">Cancelar</button>':' <span class="note">Falta definir</span>');
    else if(!f.vencimiento_confirmado)vv='<b>'+fd(venc(f))+'</b> <button class="bt" style="padding:5px 9px" data-a="vencok" data-id="'+id+'">Es correcto</button> <button class="bs" style="padding:5px 9px" data-a="vened" data-id="'+id+'">Cambiar</button>';
    else vv='<b>'+fd(venc(f))+'</b>'+(f.vencimiento_modificado?' <span class="pl o">modificado</span>':' <span class="pl g">confirmado</span>')+' <button class="bs" style="padding:3px 8px;min-height:0" data-a="vened" data-id="'+id+'">Cambiar</button>';
    var cat=esc(f.categoria?f.categoria+'||'+(f.familia||''):'');
    var cc=esc(esNC(f)?'':'<select data-c="catset" data-id="'+id+'" aria-label="Categoría de la factura '+esc(f.folio)+'" style="'+(f.categoria?'':'border-color:#E67E22;background:#FEF5E7')+'">'+opcionesCat(f.categoria?f.categoria+'||'+(f.familia||''):'')+'</select>'+(f.categoria_personalizada?' <span class="pl o">distinta</span>':''));
    cc=esNC(f)?'<span class="note">—</span>':('<select data-c="catset" data-id="'+id+'" aria-label="Categoría de la factura '+esc(f.folio)+'" style="'+(f.categoria?'':'border-color:#E67E22;background:#FEF5E7')+'">'+opcionesCat(f.categoria?f.categoria+'||'+(f.familia||''):'')+'</select>'+(f.categoria_personalizada?' <span class="pl o">distinta</span>':''));
    var acc='';
    if(esNC(f)){
      if(!f.factura_ref_id){var cand=S.F.filter(function(x){return !esNC(x)&&x.rut_proveedor==f.rut_proveedor;});acc='<select data-c="nclink" data-id="'+id+'" aria-label="Vincular nota de crédito"><option value="">Vincular a factura…</option>'+cand.map(function(x){return '<option value="'+esc(x.id)+'">'+esc(x.folio+' · '+fm(x.monto_total))+'</option>';}).join('')+'</select>';}
      else{var o=porId[f.factura_ref_id];acc='<span class="note">Aplica a '+esc(o?o.folio:'—')+'</span>';}
    }else{
      var cs=cuotasDe[f.id]||[];
      if(cs.length)acc+='<button class="bs" data-a="det" data-id="'+id+'">'+cs.filter(function(c){return c.pagada;}).length+'/'+cs.length+' pagos</button> ';
      if(saldo(f)>0&&sinPlan(f)>0)acc+='<button class="bt" data-a="pagar" data-id="'+id+'">Registrar pago</button>';
      if(saldo(f)>0)acc+=' <button class="bs" style="padding:5px 9px" data-a="disp" data-id="'+id+'" title="Marcar o desmarcar en disputa">'+(f.en_disputa?'Quitar disputa':'Disputa')+'</button>';
      var md=medios(f);if(md.length&&saldo(f)<=0)acc+=' <span class="pl n">'+esc(md.join(', '))+'</span>';
    }
    var tot=(esNC(f)?'-':'')+fm(f.monto_total);
    return '<div class="inv"><div data-l="Documento">'+doc+'</div><div data-l="Emisión">'+fd(f.fecha_docto)+'</div><div data-l="Vencimiento">'+vv+'</div><div class="tr" data-l="Total"><b>'+tot+'</b>'+(ncDe[f.id]?' <span class="note">(NC '+fm(sumA(ncDe[f.id],function(n){return +n.monto_total;}))+')</span>':'')+'</div><div data-l="Categoría">'+cc+'</div><div data-l="Estado">'+estadoPill(f)+'</div><div class="nolabel">'+acc+'</div></div>';
  }
  function pidioPdf(f){return S.SOL.some(function(s){return s.factura_id==f.id&&s.estado=='pendiente';});}
  function detalle(f){
    var cs=cuotasDe[f.id]||[];
    var h='<div class="det"><b style="color:#1B3A5C">Pagos de la factura '+esc(f.folio)+'</b><div class="note" style="margin:2px 0 8px">Total a pagar '+fm(ef(f))+' · pagado '+fm(pagado(f))+' · saldo '+fm(saldo(f))+'</div>';
    cs.forEach(function(c){
      h+='<div class="row" style="padding:6px 0;border-top:1px solid #C8DEF0"><b>Pago '+c.numero+'</b><span>'+fm(c.monto)+'</span><span class="note">'+(c.pagada?fd(c.fecha_pago):'programado '+(c.fecha_programada?fd(c.fecha_programada):'sin fecha'))+'</span>'+(c.metodo_pago?'<span class="pl n">'+esc(c.metodo_pago)+'</span>':'')+(c.pagada?'<span class="pl g">Pagado</span>':'<span class="pl b">Pendiente</span>')
        +(c.comprobante_path?' <button class="bs" style="padding:3px 9px;min-height:0" data-a="vercomp" data-id="'+esc(c.id)+'">Ver comprobante</button>':'')
        +(c.pagada?'':' <button class="bt" style="padding:5px 10px" data-a="cpago" data-id="'+esc(c.id)+'">Marcar pagada</button>')+'</div>';
      if(S.cp&&S.cp.id==c.id)h+='<div class="box hl" style="margin:8px 0"><div class="row"><div><div class="note">Fecha de pago</div><input type="date" data-c="cp_fecha" value="'+esc(S.cp.fecha)+'" aria-label="Fecha de pago"></div><div><div class="note">Medio de pago</div><select data-c="cp_medio" aria-label="Medio de pago">'+medOpt(S.cp.medio)+'</select></div><div><div class="note">Comprobante (opcional)</div><input type="file" data-c="cp_file" accept="application/pdf,image/*" aria-label="Comprobante"></div></div><div class="row" style="margin-top:10px"><button class="bt" data-a="cpsave">Guardar pago</button><button class="bs" data-a="cpx">Cancelar</button></div></div>';
    });
    return h+'</div>';
  }
  function medOpt(sel){return '<option value="">Elegir…</option>'+MEDIOS.map(function(m){return '<option'+(m==sel?' selected':'')+'>'+m+'</option>';}).join('');}

  function formPago(f){
    var p=S.pf,h='<div class="det"><div class="box hl" style="margin:0"><b style="color:#1B3A5C;font-size:14px">Registrar pago · factura '+esc(f.folio)+' · '+fm(p.total)+' por asignar</b><div class="note" style="margin:3px 0 10px">Esta factura puede pagarse completa o en partes, sin importar cómo se paguen las demás del proveedor.</div>'
      +'<div class="row" style="margin:0 0 10px"><div><div class="note">Cantidad de pagos</div><input type="number" min="1" max="12" step="1" value="'+p.n+'" data-c="pf_n" style="width:90px" aria-label="Cantidad de pagos"></div><div><div class="note">Reparto</div><select data-c="pf_modo" aria-label="Reparto"><option value="i"'+(p.modo=='i'?' selected':'')+'>Partes iguales</option><option value="p"'+(p.modo=='p'?' selected':'')+'>Personalizado</option></select></div></div>';
    p.rows.forEach(function(r,i){
      h+='<div class="pf"><span class="pn">Pago '+(i+1)+'</span><input type="number" step="1" min="0" value="'+r.monto+'" '+(p.modo=='i'?'disabled':'')+' data-c="pf_monto" data-i="'+i+'" aria-label="Monto del pago '+(i+1)+'"><input type="date" value="'+esc(r.fecha)+'" data-c="pf_fecha" data-i="'+i+'" aria-label="Fecha del pago '+(i+1)+'"><select data-c="pf_medio" data-i="'+i+'" aria-label="Medio de pago '+(i+1)+'">'+medOpt(r.medio)+'</select><label class="row" style="gap:5px;white-space:nowrap"><input type="checkbox" data-c="pf_pag" data-i="'+i+'"'+(r.pag?' checked':'')+'> Ya pagado</label></div>'
      +(r.pag?'<div class="note" style="margin:-4px 0 8px 0">Comprobante pago '+(i+1)+': <input type="file" data-c="pf_file" data-i="'+i+'" accept="application/pdf,image/*" aria-label="Comprobante del pago '+(i+1)+'"></div>':'');
    });
    h+='<div id="cuad-chk" class="note" aria-live="polite" style="margin:6px 0 10px"></div><div class="row"><button class="bt" id="cuad-pfsave" data-a="pfsave">Guardar</button><button class="bs" data-a="pfx">Cancelar</button></div></div></div>';
    return h;
  }
  function pfRows(){var p=S.pf,n=p.n,t=p.total,b=Math.floor(t/n),prev=p.rows||[];p.rows=[];for(var i=0;i<n;i++){var old=prev[i]||{};p.rows.push({monto:p.modo=='i'?(i==n-1?t-b*(n-1):b):(old.monto!=null?old.monto:(i==n-1?t-b*(n-1):b)),fecha:old.fecha||'',medio:old.medio||'',pag:!!old.pag,file:old.file||null});}}
  function chk(){var e=document.getElementById('cuad-chk');if(!e||!S.pf)return;var s=sumA(S.pf.rows,function(r){return +r.monto;}),d=S.pf.total-s;
    e.innerHTML=d==0?'<span style="color:#27AE60">La suma cuadra con el total de la factura.</span>':'<span style="color:#E74C3C">'+(d>0?'Faltan ':'Sobran ')+fm(Math.abs(d))+' para cuadrar con el total.</span>';}

  /* reglas */
  function provList(){var m={};S.F.forEach(function(f){if(!m[f.rut_proveedor])m[f.rut_proveedor]=f.razon_social;});S.R.forEach(function(r){if(!m[r.rut_proveedor])m[r.rut_proveedor]=r.nombre;});return Object.keys(m).map(function(k){return {rut:k,nombre:m[k]};}).sort(function(a,b){return norm(a.nombre).localeCompare(norm(b.nombre));});}
  function valReg(rut,k){var e=S.RE[rut];if(e&&e[k]!==undefined)return e[k];var r=rutaR[rut]||{};return k=='dias'?r.dias_vencimiento:r[k];}
  function vReg(){
    var cats=[],fams={};S.CATP.forEach(function(p){if(cats.indexOf(p.ca)<0)cats.push(p.ca);if(p.fa){(fams[p.ca]=fams[p.ca]||[]).push(p.fa);}});
    var h='<div class="box" style="border-left:4px solid #3A8FD1"><b style="color:#1B3A5C">Aplican solo a las facturas nuevas de ese proveedor</b><div class="note">Las facturas ya cargadas no cambian. Cada factura se puede ajustar sola, y si se paga en partes se decide en la factura, no aquí.</div></div>';
    h+='<div class="wrapx"><div class="rgl h"><div>Proveedor</div><div>Categoría</div><div>Familia</div><div>Vence a (días)</div></div>';
    provList().forEach(function(p){var ca=valReg(p.rut,'categoria')||'',fa=valReg(p.rut,'familia')||'',di=valReg(p.rut,'dias');var w=ca?'':'border-color:#E67E22;background:#FEF5E7';
      h+='<div class="rgl"><div data-l="Proveedor"><b>'+esc(p.nombre)+'</b></div><div data-l="Categoría"><select data-c="reg" data-k="categoria" data-rut="'+esc(p.rut)+'" style="'+w+'" aria-label="Categoría de '+esc(p.nombre)+'"><option value="">Elegir…</option>'+cats.map(function(c){return '<option'+(c==ca?' selected':'')+'>'+esc(c)+'</option>';}).join('')+'</select></div><div data-l="Familia"><select data-c="reg" data-k="familia" data-rut="'+esc(p.rut)+'" style="'+(fa||!(fams[ca]||[]).length?'':'border-color:#E67E22;background:#FEF5E7')+'" aria-label="Familia de '+esc(p.nombre)+'"><option value="">'+((fams[ca]||[]).length?'Elegir…':'—')+'</option>'+(fams[ca]||[]).map(function(x){return '<option'+(x==fa?' selected':'')+'>'+esc(x)+'</option>';}).join('')+'</select></div><div data-l="Vence a (días)"><input type="number" min="0" step="1" value="'+(di==null?'':di)+'" placeholder="—" data-c="reg" data-k="dias" data-rut="'+esc(p.rut)+'" aria-label="Días de vencimiento de '+esc(p.nombre)+'"></div></div>';});
    h+='</div><div class="row" style="margin-top:12px"><button class="bt" data-a="regsave"'+(Object.keys(S.RE).length?'':' disabled')+'>Guardar reglas'+(Object.keys(S.RE).length?' ('+Object.keys(S.RE).length+')':'')+'</button><span class="note">El plazo se usa solo si la factura no trae fecha de vencimiento.</span></div>';
    return h;
  }
  function vGui(){
    var h='<div class="row" style="justify-content:space-between;margin:0 0 10px"><b style="color:#1B3A5C;font-size:15px">Guías de despacho</b><span class="pl n">No suman a lo que se debe</span></div>';
    if(!S.G.length)return h+'<div class="box note">Aún no hay guías de despacho cargadas.</div>';
    h+='<div class="wrapx"><table class="tbl"><tr><th>Proveedor</th><th>Folio</th><th>Fecha</th><th>Factura asociada</th></tr>';
    S.G.forEach(function(g){var np=norm(g.proveedor).slice(0,10);var cand=S.F.filter(function(f){return !esNC(f)&&norm(f.razon_social).indexOf(np)===0;});if(!cand.length)cand=S.F.filter(function(f){return !esNC(f)&&mesDe(f.fecha_docto)==S.cur;});
      h+='<tr><td>'+esc(g.proveedor)+'</td><td><b>'+esc(g.folio)+'</b>'+(g.pdf_path?' <button class="bs" style="padding:2px 8px;min-height:0" data-a="verguia" data-id="'+esc(g.id)+'">PDF</button>':'')+'</td><td>'+fd(g.fecha_docto)+'</td><td><select data-c="guialink" data-id="'+esc(g.id)+'" aria-label="Factura asociada a la guía '+esc(g.folio)+'"><option value="">Sin asociar</option>'+cand.map(function(f){return '<option value="'+esc(f.id)+'"'+(g.factura_id==f.id?' selected':'')+'>'+esc(f.folio+' · '+fm(f.monto_total))+'</option>';}).join('')+'</select></td></tr>';});
    return h+'</table></div>';
  }
  function vAnt(){
    var ms=S.meses.filter(function(m){return m<S.cur;}).reverse();
    if(!ms.length)return '<div class="box note">Aún no hay meses anteriores.</div>';
    var fs=S.F.filter(function(f){return mesDe(f.fecha_docto)==S.mesAnt;}).sort(function(a,b){return norm(a.razon_social).localeCompare(norm(b.razon_social))||String(a.folio).localeCompare(String(b.folio));});
    var h='<div class="row" style="justify-content:space-between;margin:0 0 6px"><b style="color:#1B3A5C;font-size:15px">Meses anteriores</b><select data-c="mesant" aria-label="Mes">'+ms.map(function(m){return '<option value="'+m+'"'+(m==S.mesAnt?' selected':'')+'>'+mesTxt(m)+'</option>';}).join('')+'</select></div><div class="note" style="margin:0 0 12px">Los datos y los pagos se mantienen. El PDF de meses cerrados se solicita cuando lo necesites.</div><div class="wrapx"><table class="tbl"><tr><th>Proveedor</th><th>Documento</th><th style="text-align:right">Total</th><th>Estado</th><th></th></tr>';
    fs.forEach(function(f){h+='<tr><td>'+esc(f.razon_social)+'</td><td><b>'+esc(f.folio)+'</b>'+(f.tipo_doc!=33?' <span class="pl n">'+esc(TIPOS[f.tipo_doc]||f.tipo_doc)+'</span>':'')+'</td><td style="text-align:right">'+(esNC(f)?'-':'')+fm(f.monto_total)+'</td><td>'+estadoPill(f)+(medios(f).length?' <span class="pl n">'+esc(medios(f).join(', '))+'</span>':'')+'</td><td style="text-align:right">'+(f.pdf_path?'<button class="bs" data-a="verpdf" data-id="'+esc(f.id)+'">Ver PDF</button>':(pidioPdf(f)?'<span class="pl o">Solicitado · te lo enviaremos por correo</span>':'<button class="bs" data-a="solpdf" data-id="'+esc(f.id)+'">Solicitar PDF</button>'))+'</td></tr>';});
    return h+'</table></div>';
  }
  function vInf(){
    var ms=S.meses.slice().reverse();
    return '<div class="box"><b style="color:#1B3A5C;font-size:15px">Informe de cuadratura</b><div class="note" style="margin:3px 0 12px">Incluye lo pendiente y lo pagado del mes, agrupado por proveedor, con el banco de pago y el detalle de cada pago.</div><div class="row"><div><div class="note">Mes</div><select data-c="infmes" aria-label="Mes del informe">'+ms.map(function(m){return '<option value="'+m+'"'+(m==S.infMes?' selected':'')+'>'+mesTxt(m)+'</option>';}).join('')+'</select></div><div><div class="note">Mostrar</div><select data-c="infest" aria-label="Estado"><option'+(S.infEst=='Todas'?' selected':'')+'>Todas</option><option'+(S.infEst=='Pendientes'?' selected':'')+'>Pendientes</option><option'+(S.infEst=='Pagadas'?' selected':'')+'>Pagadas</option></select></div></div><div class="row" style="margin-top:14px"><button class="bt" data-a="infpdf">Descargar PDF</button><button class="bs" data-a="infxls">Descargar Excel (base de datos)</button></div></div>';
  }

  /* ---- informe ---- */
  function datosInforme(){
    var fs=S.F.filter(function(f){return mesDe(f.fecha_docto)==S.infMes;}).filter(function(f){if(S.infEst=='Pendientes')return !esNC(f)&&saldo(f)>0;if(S.infEst=='Pagadas')return !esNC(f)&&saldo(f)<=0&&ef(f)>0;return true;});
    fs.sort(function(a,b){return norm(a.razon_social).localeCompare(norm(b.razon_social))||String(a.fecha_docto).localeCompare(String(b.fecha_docto));});return fs;
  }
  function estTxt(f){if(esNC(f))return f.factura_ref_id?'NC vinculada':'NC sin vincular';if(f.estado_pago=='anulada')return 'Anulada';var s=saldo(f),p=pagado(f),t=s<=0&&ef(f)>0?'Pagada':(p>0?'Parcial':'Pendiente');if(vencida(f))t+=' (vencida)';return t;}
  function infPdf(){
    if(!(window.jspdf&&window.jspdf.jsPDF)){msg('No se pudo cargar el generador de PDF. Recarga la página.',false);return;}
    var fs=datosInforme(),doc=new window.jspdf.jsPDF({orientation:'landscape',unit:'pt',format:'a4'}),W=doc.internal.pageSize.getWidth();
    doc.setFillColor(27,58,92);doc.rect(0,0,W,58,'F');doc.setTextColor(255,255,255);doc.setFontSize(16);doc.text('Cuadratura de facturas',30,28);doc.setFontSize(10);doc.text((S.cli.nombre_empresa||'')+' · '+mesTxt(S.infMes)+' · '+S.infEst,30,46);
    doc.setTextColor(30,45,61);doc.setFontSize(10);doc.text('Banco de pago: '+(S.cli.banco_pago||'sin definir')+'   ·   Emitido el '+fd(hoy()),30,78);
    var fact=fs.filter(function(f){return !esNC(f);}),tot=sumA(fact,ef),pg=sumA(fact,pagado),sd=sumA(fact,saldo),ven=sumA(fact.filter(vencida),saldo);
    doc.text('Total facturado: '+fm(tot)+'    Pagado: '+fm(pg)+'    Por pagar: '+fm(sd)+'    Vencido: '+fm(ven),30,96);
    var body=[],prov=null,acc=null;
    function cierra(){if(acc)body.push([{content:'Subtotal '+acc.n,colSpan:5,styles:{fontStyle:'bold',fillColor:[235,245,251]}},{content:fm(acc.t),styles:{fontStyle:'bold',halign:'right',fillColor:[235,245,251]}},{content:fm(acc.p),styles:{fontStyle:'bold',halign:'right',fillColor:[235,245,251]}},{content:fm(acc.s),styles:{fontStyle:'bold',halign:'right',fillColor:[235,245,251]}},{content:'',colSpan:2,styles:{fillColor:[235,245,251]}}]);}
    fs.forEach(function(f){if(prov!==f.rut_proveedor){cierra();prov=f.rut_proveedor;acc={n:f.razon_social,t:0,p:0,s:0};}
      var t=esNC(f)?-(+f.monto_total):ef(f);acc.t+=t;if(!esNC(f)){acc.p+=pagado(f);acc.s+=saldo(f);}
      body.push([f.razon_social,(TIPOS[f.tipo_doc]||f.tipo_doc)+' '+f.folio,fd(f.fecha_docto),fd(venc(f)),catTxt(f),{content:fm(esNC(f)?t:+f.monto_total),styles:{halign:'right'}},{content:fm(esNC(f)?0:pagado(f)),styles:{halign:'right'}},{content:fm(saldo(f)),styles:{halign:'right'}},estTxt(f),medios(f).join(', ')]);});
    cierra();
    doc.autoTable({startY:108,head:[['Proveedor','Documento','Emisión','Vence','Categoría','Total','Pagado','Saldo','Estado','Medio de pago']],body:body,styles:{fontSize:8,cellPadding:3},headStyles:{fillColor:[27,58,92]},margin:{left:30,right:30}});
    var pagos=[];fs.forEach(function(f){(cuotasDe[f.id]||[]).filter(function(c){return c.pagada;}).forEach(function(c){pagos.push([fd(c.fecha_pago),f.razon_social,f.folio,fm(c.monto),c.metodo_pago||'',c.banco||'',c.comprobante_path?'Sí':'No']);});});
    if(pagos.length){doc.addPage();doc.setFontSize(13);doc.setTextColor(27,58,92);doc.text('Detalle de pagos',30,40);doc.autoTable({startY:52,head:[['Fecha','Proveedor','Folio','Monto','Medio','Banco','Comprobante']],body:pagos,styles:{fontSize:8,cellPadding:3},headStyles:{fillColor:[27,58,92]},margin:{left:30,right:30}});}
    doc.save('Cuadratura '+(S.cli.nombre_empresa||'')+' '+S.infMes+'.pdf');
  }
  function infXls(){
    if(!window.XLSX){msg('No se pudo cargar el generador de Excel. Recarga la página.',false);return;}
    var fs=datosInforme(),A=[['Proveedor','RUT','Tipo documento','Folio','Fecha emisión','Fecha recepción','Vencimiento','Exento','Neto','IVA recuperable','IVA no recuperable','Impuestos adicionales','Total','Categoría','Familia','Estado','N° pagos','Monto pagado','Saldo','Medio de pago','Banco','En disputa','Notas']];
    fs.forEach(function(f){A.push([f.razon_social,f.rut_proveedor,TIPOS[f.tipo_doc]||f.tipo_doc,f.folio,f.fecha_docto||'',String(f.fecha_recepcion||'').slice(0,10),venc(f)||'',+f.monto_exento||0,+f.monto_neto||0,+f.iva_recuperable||0,+f.iva_no_recuperable||0,sumA(f.otros_impuestos||[],function(o){return +o.valor;}),esNC(f)?-(+f.monto_total):+f.monto_total,f.categoria||'',f.familia||'',estTxt(f),(cuotasDe[f.id]||[]).length,pagado(f),saldo(f),medios(f).join(', '),S.cli.banco_pago||'',f.en_disputa?'Sí':'No',f.notas||'']);});
    var B=[['Fecha de pago','Proveedor','Folio','N° pago','Monto','Medio de pago','Banco','Referencia','Comprobante']];
    fs.forEach(function(f){(cuotasDe[f.id]||[]).forEach(function(c){B.push([c.pagada?c.fecha_pago:'(programado) '+(c.fecha_programada||''),f.razon_social,f.folio,c.numero,+c.monto,c.metodo_pago||'',c.banco||'',c.referencia||'',c.comprobante_path?'Sí':'No']);});});
    var wb=window.XLSX.utils.book_new();window.XLSX.utils.book_append_sheet(wb,window.XLSX.utils.aoa_to_sheet(A),'Facturas');window.XLSX.utils.book_append_sheet(wb,window.XLSX.utils.aoa_to_sheet(B),'Pagos');
    window.XLSX.writeFile(wb,'Cuadratura '+(S.cli.nombre_empresa||'')+' '+S.infMes+'.xlsx');
  }

  /* ---- persistencia ---- */
  function qErr(r){if(r&&r.error)throw r.error;return r;}
  function recalcular(f){
    var cs=(cuotasDe[f.id]||[]),pg=sumA(cs.filter(function(c){return c.pagada;}),function(c){return +c.monto;}),e=ef(f);
    var est=pg<=0?'pendiente':(pg>=e?'pagada':'parcial'),ult=null;cs.forEach(function(c){if(c.pagada&&c.fecha_pago&&(!ult||c.fecha_pago>ult))ult=c.fecha_pago;});
    return sb.from('facturas_compra').update({monto_pagado:pg,estado_pago:est,fecha_ultimo_pago:ult,num_cuotas:Math.max(1,cs.length)}).eq('id',f.id).then(qErr);
  }
  function subir(bucket,file,fid){
    if(!file)return Promise.resolve(null);
    if(file.size>3*1024*1024)return Promise.reject(new Error('El comprobante pesa más de 3 MB. Usa un archivo más liviano.'));
    var path=cliente.id+'/'+fid+'/'+Date.now()+'_'+String(file.name||'archivo').replace(/[^A-Za-z0-9._-]/g,'_');
    return sb.storage.from(bucket).upload(path,file,{upsert:false}).then(function(r){if(r.error)throw r.error;return path;});
  }
  function guardarPagos(f){
    var p=S.pf,s=sumA(p.rows,function(r){return +r.monto;});
    if(s!=p.total){msg('La suma de los pagos no cuadra con el total de la factura.',false);return Promise.resolve();}
    for(var i=0;i<p.rows.length;i++){var r=p.rows[i];if(!(+r.monto>0)){msg('El pago '+(i+1)+' debe tener un monto mayor a cero.',false);return Promise.resolve();}if(r.pag&&!r.fecha){msg('Indica la fecha del pago '+(i+1)+'.',false);return Promise.resolve();}if(r.pag&&!r.medio){msg('Elige el medio de pago del pago '+(i+1)+'.',false);return Promise.resolve();}}
    var base=(cuotasDe[f.id]||[]).length,btn=document.getElementById('cuad-pfsave');if(btn)btn.disabled=true;
    var rows=[];
    return p.rows.reduce(function(pr,r,i){return pr.then(function(){return r.pag?subir('comprobantes',r.file,f.id):null;}).then(function(path){rows.push({factura_id:f.id,cliente_id:cliente.id,numero:base+i+1,monto:Math.round(+r.monto),fecha_programada:r.pag?null:(r.fecha||null),pagada:!!r.pag,fecha_pago:r.pag?r.fecha:null,metodo_pago:r.medio||null,banco:r.pag?(cliente.banco_pago||null):null,comprobante_path:path,registrado_por:'cliente'});});},Promise.resolve())
    .then(function(){return sb.from('facturas_compra').update({num_cuotas:base+rows.length}).eq('id',f.id).then(qErr);})
    .then(function(){return sb.from('facturas_cuotas').insert(rows).then(qErr);})
    .then(function(){S.sel=null;S.pf=null;return cargar();}).then(function(){var g=porId[f.id];return recalcular(g);}).then(function(){return cargar();}).then(function(){S.det[f.id]=true;msg('Pagos guardados.');})
    .catch(function(e){msg('No se pudo guardar: '+(e.message||e),false);});
  }

  /* ---- eventos ---- */
  function urlFirmada(bucket,path){var w=window.open('','_blank');return sb.storage.from(bucket).createSignedUrl(path,300).then(function(r){if(r.error||!r.data){if(w)w.close();msg('No se pudo abrir el archivo.',false);return;}if(w)w.location=r.data.signedUrl||r.data.signedURL;else window.location=r.data.signedUrl||r.data.signedURL;});}
  function upd(tabla,id,obj,ok){return sb.from(tabla).update(obj).eq('id',id).then(qErr).then(function(){return cargar();}).then(function(){if(ok)S.msg={t:ok,ok:true};else S.msg=null;render();}).catch(function(e){msg('No se pudo guardar: '+(e.message||e),false);});}
  root.addEventListener('click',function(e){
    var t=e.target.closest('[data-a]');if(!t||!root.contains(t))return;var a=t.dataset.a,id=t.dataset.id,k=t.dataset.k;
    if(a=='tab'){S.tab=k;S.msg=null;render();}
    else if(a=='fil'){S.fil=k;render();}
    else if(a=='prov'){S.open[k]=!S.open[k];render();}
    else if(a=='det'){S.det[id]=!S.det[id];render();}
    else if(a=='vened'){S.edV=id;render();}
    else if(a=='vencx'){S.edV=null;render();}
    else if(a=='vencok'){var f=porId[id];upd('facturas_compra',id,{vencimiento:venc(f),vencimiento_confirmado:true},'Vencimiento confirmado.');}
    else if(a=='disp'){var g=porId[id];upd('facturas_compra',id,{en_disputa:!g.en_disputa});}
    else if(a=='pagar'){var h=porId[id];S.sel=id;S.det[id]=false;S.pf={total:sinPlan(h),n:1,modo:'i',rows:[]};pfRows();render();var el=root.querySelector('.hl');if(el&&el.scrollIntoView)el.scrollIntoView({block:'center',behavior:'smooth'});}
    else if(a=='pfx'){S.sel=null;S.pf=null;render();}
    else if(a=='pfsave'){guardarPagos(porId[S.sel]);}
    else if(a=='cpago'){S.cp={id:id,fecha:hoy(),medio:'',file:null};S.det[S.C.filter(function(c){return c.id==id;})[0].factura_id]=true;render();}
    else if(a=='cpx'){S.cp=null;render();}
    else if(a=='cpsave'){
      var c=S.C.filter(function(x){return x.id==S.cp.id;})[0];if(!S.cp.fecha||!S.cp.medio){msg('Indica la fecha y el medio de pago.',false);return;}
      subir('comprobantes',S.cp.file,c.factura_id).then(function(path){var o={pagada:true,fecha_pago:S.cp.fecha,metodo_pago:S.cp.medio,banco:cliente.banco_pago||null,registrado_por:'cliente'};if(path)o.comprobante_path=path;return sb.from('facturas_cuotas').update(o).eq('id',c.id).then(qErr);})
      .then(function(){S.cp=null;return cargar();}).then(function(){return recalcular(porId[c.factura_id]);}).then(function(){return cargar();}).then(function(){msg('Pago registrado.');}).catch(function(er){msg('No se pudo guardar: '+(er.message||er),false);});}
    else if(a=='verpdf'){urlFirmada('facturas-pdf',porId[id].pdf_path);}
    else if(a=='vercomp'){urlFirmada('comprobantes',S.C.filter(function(c){return c.id==id;})[0].comprobante_path);}
    else if(a=='verguia'){urlFirmada('facturas-pdf',S.G.filter(function(g){return g.id==id;})[0].pdf_path);}
    else if(a=='solpdf'){var f2=porId[id];sb.auth.getSession().then(function(s){var em=(s&&s.data&&s.data.session&&s.data.session.user&&s.data.session.user.email)||'';return sb.from('solicitudes_pdf').insert({cliente_id:cliente.id,factura_id:f2.id,tipo_doc:f2.tipo_doc,folio:String(f2.folio),proveedor:f2.razon_social,fecha_docto:f2.fecha_docto,solicitado_por:em}).then(qErr);}).then(function(){return cargar();}).then(function(){msg('Solicitud enviada. Te enviaremos el PDF por correo.');}).catch(function(er){msg('No se pudo solicitar: '+(er.message||er),false);});}
    else if(a=='regsave'){guardarReglas();}
    else if(a=='infpdf'){infPdf();}
    else if(a=='infxls'){infXls();}
  });
  function onCh(e){
    var t=e.target,c=t.dataset&&t.dataset.c;if(!c||!root.contains(t))return;var id=t.dataset.id,i=+t.dataset.i;
    if(e.type=='input'&&['pf_monto','reg'].indexOf(c)<0)return;
    if(e.type=='change'&&c=='pf_monto')return;
    if(c=='vencset'){if(!t.value)return;upd('facturas_compra',id,{vencimiento:t.value,vencimiento_modificado:t.value!==porId[id].vencimiento_pdf,vencimiento_confirmado:true},'Vencimiento guardado.');S.edV=null;}
    else if(c=='catset'){var q=t.value.split('||'),f=porId[id],r=rutaR[f.rut_proveedor]||{};var pers=!!q[0]&&((r.categoria||'')!=q[0]||(r.familia||'')!=(q[1]||''));upd('facturas_compra',id,{categoria:q[0]||null,familia:q[1]||null,categoria_personalizada:pers},'Categoría guardada.');}
    else if(c=='nclink'){if(t.value)upd('facturas_compra',id,{factura_ref_id:t.value},'Nota de crédito vinculada.');}
    else if(c=='guialink'){upd('guias_despacho',id,{factura_id:t.value||null},'Guía asociada.');}
    else if(c=='mesant'){S.mesAnt=t.value;render();}
    else if(c=='infmes'){S.infMes=t.value;}
    else if(c=='infest'){S.infEst=t.value;}
    else if(c=='pf_n'){S.pf.n=Math.max(1,Math.min(12,parseInt(t.value)||1));pfRows();render();}
    else if(c=='pf_modo'){S.pf.modo=t.value;pfRows();render();}
    else if(c=='pf_monto'){S.pf.rows[i].monto=+t.value||0;chk();}
    else if(c=='pf_fecha'){S.pf.rows[i].fecha=t.value;}
    else if(c=='pf_medio'){S.pf.rows[i].medio=t.value;}
    else if(c=='pf_pag'){S.pf.rows[i].pag=t.checked;render();}
    else if(c=='pf_file'){S.pf.rows[i].file=t.files&&t.files[0]||null;}
    else if(c=='cp_fecha'){S.cp.fecha=t.value;}else if(c=='cp_medio'){S.cp.medio=t.value;}else if(c=='cp_file'){S.cp.file=t.files&&t.files[0]||null;}
    else if(c=='reg'){var rut=t.dataset.rut,k=t.dataset.k;S.RE[rut]=S.RE[rut]||{};if(k=='dias')S.RE[rut].dias=t.value===''?null:Math.max(0,parseInt(t.value)||0);else{S.RE[rut][k]=t.value;if(k=='categoria')S.RE[rut].familia='';}
      if(e.type=='change'){var y=window.scrollY;render();window.scrollTo(0,y);}}
  }
  root.addEventListener('change',onCh);root.addEventListener('input',onCh);

  function guardarReglas(){
    var nombres={};provList().forEach(function(p){nombres[p.rut]=p.nombre;});var ruts=Object.keys(S.RE);
    Promise.all(ruts.map(function(rut){var e=S.RE[rut],ex=rutaR[rut];
      var o={categoria:(e.categoria!==undefined?e.categoria:(ex&&ex.categoria))||null,familia:(e.familia!==undefined?e.familia:(ex&&ex.familia))||null,dias_vencimiento:e.dias!==undefined?e.dias:(ex?ex.dias_vencimiento:null)};
      if(ex)return sb.from('proveedores_cuadratura').update(o).eq('id',ex.id).then(qErr);
      o.cliente_id=cliente.id;o.rut_proveedor=rut;o.nombre=nombres[rut]||rut;return sb.from('proveedores_cuadratura').insert(o).then(qErr);
    })).then(function(){S.RE={};return cargar();}).then(function(){msg('Reglas guardadas. Se aplican a las facturas nuevas de cada proveedor.');}).catch(function(er){msg('No se pudo guardar: '+(er.message||er),false);});
  }

  render();
  cargar().then(render).catch(function(e){root.innerHTML='<div class="msg er">No se pudo cargar la cuadratura: '+esc(e.message||e)+'</div>';});
  return {recargar:function(){return cargar().then(render);}};
}

/* ===================== ADMIN ===================== */
function parseLine(l){if(l.indexOf('"')<0)return l.split(';');var out=[],cur='',q=false;for(var i=0;i<l.length;i++){var ch=l[i];if(ch=='"'){q=!q;}else if(ch==';'&&!q){out.push(cur);cur='';}else cur+=ch;}out.push(cur);return out;}
function isoDate(s){var m=String(s||'').trim().match(/^(\d{2})\/(\d{2})\/(\d{4})(?:\s+(\d{2}:\d{2}:\d{2}))?/);if(!m)return null;return m[3]+'-'+m[2]+'-'+m[1]+(m[4]?'T'+m[4]:'');}
function num(s){var v=parseFloat(String(s==null?'':s).replace(',','.'));return isNaN(v)?0:v;}
function parseRCV(text){
  var lines=text.split(/\r?\n/).filter(function(l){return l.trim().length;});if(lines.length<2)throw new Error('El archivo está vacío.');
  var H=parseLine(lines[0]).map(function(h){return norm(h).replace(/[^A-Z0-9 ]/g,'').trim();});
  function ix(n){return H.indexOf(n);}
  var I={nro:ix('NRO'),tipo:ix('TIPO DOC'),tc:ix('TIPO COMPRA'),rut:ix('RUT PROVEEDOR'),rs:ix('RAZON SOCIAL'),fol:ix('FOLIO'),fd:ix('FECHA DOCTO'),fr:ix('FECHA RECEPCION'),fa:ix('FECHA ACUSE'),ex:ix('MONTO EXENTO'),ne:ix('MONTO NETO'),iv:ix('MONTO IVA RECUPERABLE'),inr:ix('MONTO IVA NO RECUPERABLE'),cinr:ix('CODIGO IVA NO REC'),to:ix('MONTO TOTAL'),naf:ix('MONTO NETO ACTIVO FIJO'),iaf:ix('IVA ACTIVO FIJO'),iuc:ix('IVA USO COMUN'),isd:ix('IMPTO SIN DERECHO A CREDITO'),inret:ix('IVA NO RETENIDO'),nce:ix('NCE O NDE SOBRE FACT DE COMPRA'),co:ix('CODIGO OTRO IMPUESTO'),vo:ix('VALOR OTRO IMPUESTO'),tasa:ix('TASA OTRO IMPUESTO')};
  ['tipo','rut','fol','fd','to'].forEach(function(k){if(I[k]<0)throw new Error('No reconozco el archivo: falta la columna "'+k+'". Descarga el Registro de Compras del SII en CSV.');});
  var docs={},orden=[];
  for(var i=1;i<lines.length;i++){
    var p=parseLine(lines[i]);if(p.length<10)continue;var rut=(p[I.rut]||'').trim(),tipo=parseInt(p[I.tipo]),fol=(p[I.fol]||'').trim();if(!rut||!tipo||!fol)continue;
    var k=rut+'|'+tipo+'|'+fol,d=docs[k];
    var imp=(I.co>=0&&(p[I.co]||'').trim())?{codigo:(p[I.co]||'').trim(),valor:Math.round(num(p[I.vo])),tasa:num(p[I.tasa])}:null;
    if(!d){d=docs[k]={cliente_id:null,tipo_doc:tipo,folio:fol,rut_proveedor:rut,razon_social:(p[I.rs]||'').trim(),tipo_compra:(p[I.tc]||'').trim(),fecha_docto:(isoDate(p[I.fd])||'').slice(0,10)||null,fecha_recepcion:isoDate(p[I.fr]),fecha_acuse:isoDate(p[I.fa]),monto_exento:Math.round(num(p[I.ex])),monto_neto:Math.round(num(p[I.ne])),iva_recuperable:Math.round(num(p[I.iv])),iva_no_recuperable:Math.round(num(p[I.inr])),cod_iva_no_recuperable:(p[I.cinr]||'').trim()||null,monto_total:Math.round(num(p[I.to])),neto_activo_fijo:Math.round(num(p[I.naf])),iva_activo_fijo:Math.round(num(p[I.iaf])),iva_uso_comun:Math.round(num(p[I.iuc])),impto_sin_derecho_credito:Math.round(num(p[I.isd])),iva_no_retenido:Math.round(num(p[I.inret])),nce_nde_sobre_factura_compra:I.nce>=0&&(p[I.nce]||'').trim()!==''?parseInt(p[I.nce]):null,otros_impuestos:[]};orden.push(k);}
    if(imp)d.otros_impuestos.push(imp);
  }
  return orden.map(function(k){return docs[k];});
}

function mountAdmin(sb,root){
  inyectarCss();root.classList.add('cuad');
  var S={clientes:[],id:null,cli:null,docs:null,nombre:'',msg:null,sol:[],busy:false};
  function msg(t,ok){S.msg={t:t,ok:ok!==false};render();}
  function ckey(d){return d.rut_proveedor+'|'+d.tipo_doc+'|'+d.folio;}
  function cargarClientes(){return sb.from('clientes').select('id,nombre_empresa,cuadratura_activa,banco_pago').order('nombre_empresa').then(function(r){if(r.error)throw r.error;S.clientes=r.data||[];});}
  function cargarSol(){return sb.from('solicitudes_pdf').select('*').order('creado',{ascending:false}).limit(50).then(function(r){S.sol=r.data||[];});}
  function render(){
    var h='<div class="box"><b style="color:#1B3A5C;font-size:15px">Cuadratura de facturas</b><div class="note" style="margin:3px 0 10px">Activa el módulo por cliente, define su banco y carga el libro de compras del SII.</div><div class="row"><div><div class="note">Cliente</div><select data-c="cli" aria-label="Cliente"><option value="">Elegir cliente…</option>'+S.clientes.map(function(c){return '<option value="'+esc(c.id)+'"'+(c.id==S.id?' selected':'')+'>'+esc(c.nombre_empresa)+(c.cuadratura_activa?' ✓':'')+'</option>';}).join('')+'</select></div></div></div>';
    if(S.msg)h+='<div class="msg '+(S.msg.ok?'ok':'er')+'" role="status">'+esc(S.msg.t)+'</div>';
    if(S.cli){var c=S.cli;
      h+='<div class="box"><div class="row" style="gap:18px"><label class="row" style="gap:8px;font-weight:600;color:#1B3A5C"><input type="checkbox" id="cu-act" '+(c.cuadratura_activa?'checked':'')+' style="width:20px;height:20px"> Módulo activo para este cliente</label><div><div class="note">Banco con que paga</div><select id="cu-banco" aria-label="Banco con que paga"><option value="">Sin definir</option>'+BANCOS.map(function(b){return '<option'+(b==c.banco_pago?' selected':'')+'>'+b+'</option>';}).join('')+'</select></div><button class="bt" data-a="cfg">Guardar</button></div></div>';
      h+='<div class="box"><b style="color:#1B3A5C">Cargar libro de compras (RCV)</b><div class="note" style="margin:3px 0 10px">Archivo CSV del SII (Registro de Compras). Las facturas nuevas se agregan; las que ya existen solo actualizan sus datos del SII, sin tocar categoría, vencimiento ni pagos.</div><input type="file" id="cu-file" accept=".csv,text/csv" aria-label="Archivo del libro de compras">';
      if(S.docs){var d=S.docs,nuevas=d.filter(function(x){return !x._ex;}).length;
        h+='<div style="margin-top:12px"><div class="row"><span class="pl b">'+d.length+' documentos</span><span class="pl g">'+nuevas+' nuevos</span><span class="pl n">'+(d.length-nuevas)+' ya existen</span><span class="pl n">Total '+fm(sumA(d,function(x){return x.tipo_doc==61?-x.monto_total:x.monto_total;}))+'</span></div><div class="note" style="margin:8px 0">'+esc(S.nombre)+'</div><div class="row"><button class="bt" data-a="cargar"'+(S.busy?' disabled':'')+'>'+(S.busy?'Cargando…':'Cargar al portal')+'</button><button class="bs" data-a="descartar">Descartar</button></div></div>';}
      h+='</div>';}
    h+='<div class="box"><div class="row" style="justify-content:space-between"><b style="color:#1B3A5C">Solicitudes de PDF</b><span class="pl '+(S.sol.filter(function(s){return s.estado=='pendiente';}).length?'o':'n')+'">'+S.sol.filter(function(s){return s.estado=='pendiente';}).length+' pendientes</span></div>';
    if(!S.sol.length)h+='<div class="note" style="margin-top:8px">No hay solicitudes.</div>';else{
      var nom={};S.clientes.forEach(function(c){nom[c.id]=c.nombre_empresa;});
      h+='<div class="wrapx" style="margin-top:10px"><table class="tbl"><tr><th>Cliente</th><th>Proveedor</th><th>Folio</th><th>Pedido</th><th>Estado</th></tr>'+S.sol.map(function(s){return '<tr><td>'+esc(nom[s.cliente_id]||'')+'</td><td>'+esc(s.proveedor)+'</td><td>'+esc(s.folio)+'<div class="note">'+fd(s.fecha_docto)+'</div></td><td>'+fd(String(s.creado).slice(0,10))+'</td><td>'+(s.estado=='pendiente'?'<span class="pl o">Pendiente</span> <button class="bs" style="padding:3px 9px;min-height:0" data-a="enviada" data-id="'+esc(s.id)+'">Marcar enviada</button> <button class="bs" style="padding:3px 9px;min-height:0" data-a="noenc" data-id="'+esc(s.id)+'">No encontrada</button>':(s.estado=='enviada'?'<span class="pl g">Enviada</span>':'<span class="pl rr">No encontrada</span>'))+'</td></tr>';}).join('')+'</table></div>';}
    h+='</div>';root.innerHTML=h;
  }
  function cargarDocs(file){
    return file.arrayBuffer().then(function(b){var txt;try{txt=new TextDecoder('windows-1252').decode(b);}catch(e){txt=new TextDecoder().decode(b);}
      var docs=parseRCV(txt);docs.forEach(function(d){d.cliente_id=S.id;});
      return pag(function(){return sb.from('facturas_compra').select('rut_proveedor,tipo_doc,folio').eq('cliente_id',S.id);}).then(function(ex){var set={};ex.forEach(function(x){set[x.rut_proveedor+'|'+x.tipo_doc+'|'+x.folio]=1;});docs.forEach(function(d){d._ex=!!set[ckey(d)];});S.docs=docs;S.nombre=file.name;render();});
    }).catch(function(e){S.docs=null;msg(e.message||String(e),false);});
  }
  function cargarAlPortal(){
    S.busy=true;render();var docs=S.docs,idc=S.id;
    pag(function(){return sb.from('proveedores_cuadratura').select('*').eq('cliente_id',idc);}).then(function(reglas){
      var R={};reglas.forEach(function(r){R[r.rut_proveedor]=r;});
      var nuevos=docs.filter(function(d){return !d._ex;}),exist=docs.filter(function(d){return d._ex;});
      function limpia(d){var o={};Object.keys(d).forEach(function(k){if(k.charAt(0)!='_')o[k]=d[k];});return o;}
      var ins=nuevos.map(function(d){var o=limpia(d),r=R[d.rut_proveedor];if(r){o.categoria=r.categoria||null;o.familia=r.familia||null;o.condicion_dias=r.dias_vencimiento;if(r.dias_vencimiento!=null&&d.fecha_docto&&d.tipo_doc!=61)o.vencimiento=addDias(d.fecha_docto,r.dias_vencimiento);}return o;});
      var upd=exist.map(limpia);
      var provN={};nuevos.forEach(function(d){if(!R[d.rut_proveedor]&&!provN[d.rut_proveedor])provN[d.rut_proveedor]={cliente_id:idc,rut_proveedor:d.rut_proveedor,nombre:d.razon_social};});
      function lote(tabla,arr,fn){var ps=Promise.resolve();for(var i=0;i<arr.length;i+=100)(function(ch){ps=ps.then(function(){return fn(ch);}).then(function(r){if(r&&r.error)throw r.error;});})(arr.slice(i,i+100));return ps;}
      return lote('p',Object.keys(provN).map(function(k){return provN[k];}),function(ch){return sb.from('proveedores_cuadratura').insert(ch);})
        .then(function(){return lote('f',ins,function(ch){return sb.from('facturas_compra').insert(ch);});})
        .then(function(){return lote('u',upd,function(ch){return sb.from('facturas_compra').upsert(ch,{onConflict:'cliente_id,rut_proveedor,tipo_doc,folio'});});})
        .then(function(){return sb.from('sync_sii_log').insert({cliente_id:idc,periodo:(docs[0]&&docs[0].fecha_docto||'').slice(0,7),filas_leidas:docs.length,nuevas:ins.length,actualizadas:upd.length});})
        .then(function(){S.busy=false;S.docs=null;msg('Listo: '+ins.length+' facturas nuevas agregadas y '+upd.length+' actualizadas.');});
    }).catch(function(e){S.busy=false;msg('No se pudo cargar: '+(e.message||e),false);});
  }
  root.addEventListener('change',function(e){var t=e.target;
    if(t.dataset.c=='cli'){S.id=t.value||null;S.cli=S.clientes.filter(function(c){return c.id==S.id;})[0]||null;S.docs=null;S.msg=null;render();}
    else if(t.id=='cu-file'&&t.files[0])cargarDocs(t.files[0]);});
  root.addEventListener('click',function(e){var t=e.target.closest('[data-a]');if(!t)return;var a=t.dataset.a;
    if(a=='cfg'){var act=document.getElementById('cu-act').checked,bk=document.getElementById('cu-banco').value||null;sb.from('clientes').update({cuadratura_activa:act,banco_pago:bk}).eq('id',S.id).then(function(r){if(r.error)throw r.error;S.cli.cuadratura_activa=act;S.cli.banco_pago=bk;msg('Configuración guardada.');}).catch(function(er){msg('No se pudo guardar: '+(er.message||er)+' ¿Ejecutaste el SQL de cuadratura?',false);});}
    else if(a=='cargar')cargarAlPortal();else if(a=='descartar'){S.docs=null;render();}
    else if(a=='enviada'||a=='noenc'){sb.from('solicitudes_pdf').update({estado:a=='enviada'?'enviada':'no_encontrada',atendido:new Date().toISOString()}).eq('id',t.dataset.id).then(function(){return cargarSol();}).then(render);}});
  render();
  cargarClientes().then(cargarSol).then(render).catch(function(e){msg('No se pudo cargar: '+(e.message||e)+' ¿Ejecutaste el SQL de cuadratura?',false);});
  return {};
}

window.CUAD={mountCliente:mountCliente,mountAdmin:mountAdmin,_parseRCV:parseRCV};
})();
