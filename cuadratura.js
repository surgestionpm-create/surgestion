/* SurGestión · Pagos de factura (portal del cliente + admin) · v2 */
(function(){
'use strict';
var BANCOS=['Banco de Chile','Santander','BancoEstado','BCI','Itaú','Scotiabank','Banco Falabella','Banco Security','Otro'];
var MEDIOS=['Transferencia','Cheque','Efectivo','Débito/Crédito'];
var TIPOS={0:'Comprobante de pago',33:'Factura',34:'Factura exenta',46:'Factura de compra',56:'Nota de débito',61:'Nota de crédito'};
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


/* Asigna cada nota de credito sin aplicar a una factura del mismo proveedor:
   1) la que tenga la misma fecha de emision; 2) si no hay, la factura con la fecha mas cercana. */
function diasEntre(a,b){return Math.abs(Math.round((new Date(a+'T12:00:00')-new Date(b+'T12:00:00'))/86400000));}
function matchNC(F){
  var res=[],porRut={};
  F.forEach(function(f){if(f.tipo_doc!=61&&f.tipo_doc!=0&&f.estado_pago!='anulada'&&f.fecha_docto){(porRut[f.rut_proveedor]=porRut[f.rut_proveedor]||[]).push(f);}});
  F.forEach(function(n){
    if(n.tipo_doc!=61||n.factura_ref_id||!n.fecha_docto)return;
    var c=porRut[n.rut_proveedor];if(!c||!c.length)return;
    var m=+n.monto_total||0,best=null,bd=1e9,tipo='cercana';
    c.forEach(function(f){var d=diasEntre(f.fecha_docto,n.fecha_docto),ok=(+f.monto_total||0)>=m;
      var mejor=d<bd||(d==bd&&ok&&!(best&&(+best.monto_total||0)>=m))||(d==bd&&best&&((+best.monto_total||0)>=m)==ok&&String(f.fecha_docto)<String(best.fecha_docto));
      if(mejor){best=f;bd=d;}});
    if(best)res.push({nc:n.id,fac:best.id,tipo:bd==0?'exacta':'cercana',dias:bd});
  });
  return res;
}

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
  var S={sb:sb,cli:cliente,root:root,tab:'fac',fil:'Todas',open:{},det:{},sel:null,pf:null,cp:null,edV:null,F:[],C:[],R:[],G:[],SOL:[],CATP:[],RE:{},msg:null,mesAnt:null,box:null,ncsel:{},sfaj:{},sf:{},sft:{},mn:{fecha:hoy(),prov:'',monto:'',cat:'',medio:'',chq:'',file:null,nota:'',sf:false},infMes:null,infEst:'Todas',cargando:true};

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
  var porId,cuotasDe,ncDe,rutaR,derivR={};
  function reglaDe(rut){var r=rutaR[rut]||{};if(r.categoria)return r;var d=derivR[rut];return d?Object.assign({},r,{categoria:d.categoria,familia:d.familia}):r;}
  function calc(){
    porId={};cuotasDe={};ncDe={};rutaR={};
    S.F.forEach(function(f){porId[f.id]=f;});
    S.C.forEach(function(c){(cuotasDe[c.factura_id]=cuotasDe[c.factura_id]||[]).push(c);});
    S.F.forEach(function(f){if(f.tipo_doc==61&&f.factura_ref_id){(ncDe[f.factura_ref_id]=ncDe[f.factura_ref_id]||[]).push(f);}});
    S.R.forEach(function(r){rutaR[r.rut_proveedor]=r;});
    derivR={};var cc={};S.F.forEach(function(f){if(f.categoria&&f.tipo_doc!=61){var k=f.rut_proveedor,q=f.categoria+'||'+(f.familia||'');(cc[k]=cc[k]||{})[q]=(cc[k][q]||0)+1;}});
    Object.keys(cc).forEach(function(k){var b=Object.keys(cc[k]).sort(function(a,b){return cc[k][b]-cc[k][a];})[0].split('||');derivR[k]={categoria:b[0],familia:b[1]};});
    var ms={},hm=hoy().slice(0,7);S.F.forEach(function(f){var m=mesDe(f.fecha_docto);if(m)ms[m]=1;});
    var lista=Object.keys(ms).sort();var ok=lista.filter(function(m){return m<=hm;});
    S.cur=ok.length?ok[ok.length-1]:(lista.length?lista[lista.length-1]:hm);
    S.meses=lista;
    if(!S.mesAnt||S.mesAnt>=S.cur)S.mesAnt=lista.filter(function(m){return m<S.cur;}).pop()||null;
    if(!S.per)S.per={modo:'mes',mes:S.cur,desde:'',hasta:''};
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
  function sinFac(f){return f.origen=='sin_factura';}
  function ultDia(k){var p=k.split('-'),d=new Date(+p[0],+p[1],0);return k+'-'+pad(d.getDate());}
  function perRange(){var p=S.per;if(p.modo=='mes')return {d:p.mes+'-01',h:ultDia(p.mes)};return {d:p.desde||'0000-01-01',h:p.hasta||'9999-12-31'};}
  function perTxt(){var p=S.per;return p.modo=='mes'?mesTxt(p.mes):((p.desde?fd(p.desde):'inicio')+' al '+(p.hasta?fd(p.hasta):'hoy'));}
  function perFile(){var p=S.per;return p.modo=='mes'?p.mes:((p.desde||'inicio')+'_a_'+(p.hasta||'hoy'));}
  function enPer(d){if(!d)return false;var r=perRange(),x=String(d).slice(0,10);return x>=r.d&&x<=r.h;}
  function perCtl(){
    var p=S.per,ms=S.meses.slice();if(ms.indexOf(S.cur)<0)ms.push(S.cur);ms.sort().reverse();
    return '<div class="row" style="margin:0 0 12px;align-items:flex-end"><div><div class="note">Período</div><select data-c="per_modo" aria-label="Tipo de período"><option value="mes"'+(p.modo=='mes'?' selected':'')+'>Mensual</option><option value="rango"'+(p.modo=='rango'?' selected':'')+'>Rango personalizado</option></select></div>'
      +(p.modo=='mes'?'<div><div class="note">Mes</div><select data-c="per_mes" aria-label="Mes">'+ms.map(function(m){return '<option value="'+m+'"'+(m==p.mes?' selected':'')+'>'+mesTxt(m)+'</option>';}).join('')+'</select></div>'
        :'<div><div class="note">Desde</div><input type="date" data-c="per_d" value="'+esc(p.desde)+'" aria-label="Desde"></div><div><div class="note">Hasta</div><input type="date" data-c="per_h" value="'+esc(p.hasta)+'" aria-label="Hasta"></div>')+'</div>';
  }
  function visibles(){var r=perRange(),actual=S.per.modo=='mes'&&S.per.mes==S.cur;return S.F.filter(function(f){if(sinFac(f))return false;var d=String(f.fecha_docto||'').slice(0,10),en=d>=r.d&&d<=r.h;if(esNC(f))return !!f.factura_ref_id&&en;if(en)return true;return actual&&d<r.d&&saldo(f)>0&&f.estado_pago!='anulada';});}
  function catTxt(f){return f.categoria?(f.categoria+(f.familia?' · '+f.familia:'')):'';}
  function medios(f){var s={};(cuotasDe[f.id]||[]).forEach(function(c){if(c.pagada&&c.metodo_pago)s[c.metodo_pago]=1;});return Object.keys(s);}

  /* ---- render ---- */
  function render(){
    if(S.cargando){root.innerHTML='<div class="note" style="padding:14px">Cargando pagos de factura…</div>';return;}
    var nSF=S.F.filter(sinFac).length,tabs=[['fac','Facturas'],['sf','Pagos sin factura'+(nSF?' ('+nSF+')':'')],['reg','Reglas por proveedor'],['gui','Guías de despacho'],['ant','Meses anteriores'],['man','Gastos manuales'],['inf','Informe']];
    var h='<div class="tabs" role="tablist">'+tabs.map(function(t){return '<button role="tab" class="'+(S.tab==t[0]?'on':'')+'" data-a="tab" data-k="'+t[0]+'">'+t[1]+'</button>';}).join('')+'</div>';
    if(S.msg)h+='<div class="msg '+(S.msg.ok?'ok':'er')+'" role="status">'+esc(S.msg.t)+'</div>';
    h+={fac:vFac,sf:function(){return boxSF(true);},reg:vReg,gui:vGui,ant:vAnt,man:vMan,inf:vInf}[S.tab]();
    var y=window.scrollY;root.innerHTML=h;
    if(S.pf)chk();
  }

  function kpis(vis){
    var por=0,venS=0,venN=0,sc=0;
    vis.forEach(function(f){if(esNC(f))return;var s=saldo(f);if(s>0){por+=s;if(vencida(f)){venS+=s;venN++;}}if(!f.categoria)sc++;});
    var mes=sumA(S.C.filter(function(c){return c.pagada&&c.registrado_por!='ajuste'&&enPer(c.fecha_pago);}),function(c){return +c.monto;});
    return '<div class="kpis"><div class="kpi"><small>Por pagar</small><b>'+fm(por)+'</b></div><div class="kpi"><small>Vencidas</small><b style="color:#E74C3C">'+fm(venS)+'</b><small style="text-transform:none">'+venN+' factura'+(venN==1?'':'s')+'</small></div><div class="kpi"><small>Pagado en el período</small><b style="color:#27AE60">'+fm(mes)+'</b></div><div class="kpi"><small>Sin categoría</small><b style="color:#E67E22">'+sc+'</b><small style="text-transform:none">factura'+(sc==1?'':'s')+'</small></div></div>';
  }
  function opcionesCat(sel){
    var h='<option value="">'+(sel?'Quitar categoría':'Elegir…')+'</option>',ok=false;
    S.CATP.forEach(function(p){var v=p.ca+'||'+p.fa;var s=v==sel;if(s)ok=true;h+='<option value="'+esc(v)+'"'+(s?' selected':'')+'>'+esc(p.ca+(p.fa?' · '+p.fa:''))+'</option>';});
    if(sel&&!ok){var q=sel.split('||');h+='<option value="'+esc(sel)+'" selected>'+esc(q[0]+(q[1]?' · '+q[1]:''))+'</option>';}
    return h;
  }
  function vFac(){
    var vis=visibles(),h=perCtl()+'<div class="row" style="justify-content:space-between;margin:0 0 10px"><span class="pl b">'+esc(perTxt())+'</span><span class="note">Banco de pago: <b style="color:#1B3A5C">'+esc(S.cli.banco_pago||'sin definir')+'</b></span></div>'+kpis(vis);
    h+='<div class="row" style="margin:0 0 12px">'+['Todas','Pendientes','Vencidas','Pagadas'].map(function(c){return '<button class="ch'+(S.fil==c?' on':'')+'" data-a="fil" data-k="'+c+'">'+c+'</button>';}).join('')+'</div>';
    h+=boxNC();
    var grupos={};vis.filter(function(f){
      if(S.fil=='Pendientes')return !esNC(f)&&saldo(f)>0;if(S.fil=='Vencidas')return vencida(f);if(S.fil=='Pagadas')return !esNC(f)&&saldo(f)<=0&&ef(f)>0;return true;
    }).forEach(function(f){(grupos[f.rut_proveedor]=grupos[f.rut_proveedor]||[]).push(f);});
    var ruts=Object.keys(grupos).sort(function(a,b){return norm(grupos[a][0].razon_social).localeCompare(norm(grupos[b][0].razon_social));});
    if(!ruts.length)h+='<div class="box note">No hay facturas para mostrar con este filtro.</div>';
    ruts.forEach(function(rut){
      var fs=grupos[rut],r=reglaDe(rut),abierto=!!S.open[rut],sd=sumA(fs,saldo);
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
  function ajusteSF(rut,f,dif){if(S.sfaj[rut]!==undefined)return S.sfaj[rut];var e=ef(f)||1;return Math.abs(dif)/e<=0.02;}
  function boxSF(forced){
    var l=S.F.filter(sinFac);if(!l.length)return forced?'<div class="box note">No hay pagos sin factura asignada. Cuando pagues algo antes de que llegue la factura, regístralo en Gastos manuales marcando "Es el pago de una factura que aún no llega".</div>':'';
    var g={};l.forEach(function(f){(g[f.rut_proveedor]=g[f.rut_proveedor]||[]).push(f);});
    var ab=forced||S.box=='sf',pill='<span class="pl o">'+l.length+' pagos · '+fm(sumA(l,function(f){return +f.monto_total;}))+'</span>',h='<div class="box" style="border-left:4px solid #E67E22">'+(forced?'<div class="row" style="justify-content:space-between"><b style="color:#1B3A5C;font-size:15px">Pagos sin factura asignada</b>'+pill+'</div>':'<button class="ph" style="padding:0" data-a="box" data-k="sf" aria-expanded="'+ab+'"><span style="color:#5E7A94">'+(ab?'▾':'▸')+'</span><span class="nm">Pagos sin factura asignada</span>'+pill+'</button>');
    if(ab){h+='<div class="note" style="margin:8px 0">Pagos hechos antes de que llegara la factura. Marca los que corresponden a una misma factura, mira la suma y asígnalos.</div>';
      Object.keys(g).forEach(function(rut){var fs=g[rut].sort(function(a,b){return String(a.fecha_docto).localeCompare(String(b.fecha_docto));});
        var sel=fs.filter(function(f){return S.sf[f.id];}),suma=sumA(sel,function(f){return +f.monto_total;});
        var cand=S.F.filter(function(x){return x.rut_proveedor==rut&&!esNC(x)&&x.tipo_doc!=0&&saldo(x)>0&&x.estado_pago!='anulada';}).sort(function(a,b){return String(b.fecha_docto).localeCompare(String(a.fecha_docto));});
        h+='<div style="border-top:1px solid #C8DEF0;padding:8px 0"><b style="color:#1B3A5C">'+esc(fs[0].razon_social)+'</b>';
        fs.forEach(function(f){h+='<label class="row" style="gap:8px;padding:5px 0"><input type="checkbox" data-c="sfchk" data-id="'+esc(f.id)+'"'+(S.sf[f.id]?' checked':'')+' style="width:18px;height:18px"><span>'+fd(f.fecha_docto)+'</span><b>'+fm(f.monto_total)+'</b><span class="pl n">'+esc(medios(f).join(', ')||'—')+'</span></label>';});
        var tf=porId[S.sft[rut]],dif=tf?saldo(tf)-suma:0,aj=tf&&sel.length?ajusteSF(rut,tf,dif):false;
        h+='<div class="row" style="margin-top:6px"><span class="pl '+(sel.length?'b':'n')+'">Seleccionado: '+fm(suma)+'</span>'
          +(cand.length?'<select data-c="sftarget" data-k="'+esc(rut)+'" aria-label="Factura a la que se asignan"><option value="">Elegir factura…</option>'+cand.map(function(x){return '<option value="'+esc(x.id)+'"'+(S.sft[rut]==x.id?' selected':'')+'>'+esc(x.folio+' · '+fd(x.fecha_docto)+' · total '+fm(ef(x))+' · saldo '+fm(saldo(x)))+'</option>';}).join('')+'</select><button class="bt" data-a="sfasig" data-k="'+esc(rut)+'"'+(sel.length&&S.sft[rut]?'':' disabled')+'>Asignar a factura</button>':'<span class="note">Aún no hay una factura de este proveedor pendiente.</span>')+'</div>'
          +(tf&&sel.length?'<div style="margin-top:8px;padding:8px 10px;border-radius:8px;background:'+(dif==0?'#E9F7EF':'#FEF5E7')+'" class="note">Factura '+esc(tf.folio)+': saldo '+fm(saldo(tf))+' · pagos seleccionados '+fm(suma)+' · <b style="color:'+(dif==0?'#1E8449':'#B9770E')+'">'+(dif==0?'cuadra exacto':(dif>0?'faltan '+fm(dif)+' por pagar':'pagado de más '+fm(-dif)))+'</b>'
            +(dif!=0?'<label class="row" style="gap:8px;margin-top:6px"><input type="checkbox" data-c="sfaj" data-k="'+esc(rut)+'"'+(aj?' checked':'')+' style="width:18px;height:18px"> Dar la factura por pagada y guardar la diferencia de '+fm(Math.abs(dif))+' como ajuste</label>':'')+'</div>':'')+'</div>';});}
    return h+'</div>';
  }
  function boxNC(){
    var l=S.F.filter(function(f){return esNC(f)&&!f.factura_ref_id;});if(!l.length)return '';
    var sug={};matchNC(S.F).forEach(function(x){sug[x.nc]=x;});
    var ab=S.box=='nc',nS=Object.keys(sug).length,h='<div class="box" style="border-left:4px solid #3A8FD1"><button class="ph" style="padding:0" data-a="box" data-k="nc" aria-expanded="'+ab+'"><span style="color:#5E7A94">'+(ab?'▾':'▸')+'</span><span class="nm">Notas de crédito sin aplicar</span><span class="pl b">'+l.length+' · -'+fm(sumA(l,function(f){return +f.monto_total;}))+'</span></button>';
    if(ab){h+='<div class="note" style="margin:8px 0">Cada nota trae una factura sugerida (la de la misma fecha o, si no hay, la de fecha más cercana). Puedes aceptarla o elegir otra. Al aplicarla, el monto a pagar de esa factura será el total menos la nota.</div>'+(nS?'<div class="row" style="margin:0 0 10px"><button class="bt" data-a="ncauto">Aceptar las '+nS+' sugerencias</button></div>':'')+'<div class="wrapx"><table class="tbl"><tr><th>Proveedor</th><th>Nota</th><th>Fecha</th><th style="text-align:right">Monto</th><th>Factura a la que se aplica</th><th></th></tr>';
      l.sort(function(a,b){return norm(a.razon_social).localeCompare(norm(b.razon_social))||String(b.fecha_docto).localeCompare(String(a.fecha_docto));}).forEach(function(n){
        var cand=S.F.filter(function(x){return x.rut_proveedor==n.rut_proveedor&&!esNC(x)&&x.tipo_doc!=0&&x.estado_pago!='anulada';}).sort(function(a,b){return String(b.fecha_docto).localeCompare(String(a.fecha_docto));});
        var sg=sug[n.id],cur=S.ncsel[n.id]||(sg&&sg.fac)||'';
        h+='<tr><td>'+esc(n.razon_social)+'</td><td><b>'+esc(n.folio)+'</b></td><td>'+fd(n.fecha_docto)+'</td><td style="text-align:right">-'+fm(n.monto_total)+'</td><td>'+(cand.length?'<select data-c="nclink" data-id="'+esc(n.id)+'" aria-label="Factura para la nota de crédito '+esc(n.folio)+'"><option value="">Elegir factura…</option>'+cand.map(function(x){return '<option value="'+esc(x.id)+'"'+(x.id==cur?' selected':'')+'>'+esc(x.folio+' · '+fm(x.monto_total)+' · '+fd(x.fecha_docto)+(sg&&sg.fac==x.id?' · sugerida':''))+'</option>';}).join('')+'</select>'+(sg?'<div class="note">'+(sg.tipo=='exacta'?'Sugerida: misma fecha':'Sugerida: fecha más cercana ('+sg.dias+' días)')+'</div>':''):'<span class="note">Sin facturas de este proveedor</span>')+'</td><td>'+(cand.length?'<button class="bt" data-a="ncapply" data-id="'+esc(n.id)+'"'+(cur?'':' disabled')+'>Aplicar</button>':'')+'</td></tr>';});
      h+='</table></div>';}
    return h+'</div>';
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
      else{var o=porId[f.factura_ref_id];acc='<span class="note">Aplica a '+esc(o?o.folio:'—')+'</span> <button class="bs" style="padding:3px 8px;min-height:0" data-a="ncun" data-id="'+id+'">Quitar</button>';}
    }else{
      var cs=cuotasDe[f.id]||[];
      if(cs.length)acc+='<button class="bs" data-a="det" data-id="'+id+'">'+cs.filter(function(c){return c.pagada;}).length+'/'+cs.length+' pagos</button> ';
      if(saldo(f)>0&&sinPlan(f)>0)acc+='<button class="bt" data-a="pagar" data-id="'+id+'">Registrar pago</button> ';
      else if(saldo(f)>0)acc+='<button class="bt" data-a="replan" data-id="'+id+'">Cambiar pagos</button> ';
      if(saldo(f)>0)acc+=' <button class="bs" style="padding:5px 9px" data-a="disp" data-id="'+id+'" title="Marcar o desmarcar en disputa">'+(f.en_disputa?'Quitar disputa':'Disputa')+'</button>';
      var md=medios(f);if(md.length&&saldo(f)<=0)acc+=' <span class="pl n">'+esc(md.join(', '))+'</span>';
    }
    var tot=(esNC(f)?'-':'')+fm(f.monto_total);
    return '<div class="inv"><div data-l="Documento">'+doc+'</div><div data-l="Emisión">'+fd(f.fecha_docto)+'</div><div data-l="Vencimiento">'+vv+'</div><div class="tr" data-l="Total"><b>'+tot+'</b>'+(ncDe[f.id]?'<div class="note">NC -'+fm(sumA(ncDe[f.id],function(n){return +n.monto_total;}))+' · a pagar <b>'+fm(ef(f))+'</b></div>':'')+'</div><div data-l="Categoría">'+cc+'</div><div data-l="Estado">'+estadoPill(f)+'</div><div class="nolabel">'+acc+'</div></div>';
  }
  function pidioPdf(f){return S.SOL.some(function(s){return s.factura_id==f.id&&s.estado=='pendiente';});}
  function detalle(f){
    var cs=cuotasDe[f.id]||[];
    var h='<div class="det"><b style="color:#1B3A5C">Pagos de la factura '+esc(f.folio)+'</b><div class="note" style="margin:2px 0 8px">Total a pagar '+fm(ef(f))+' · pagado '+fm(pagado(f))+' · saldo '+fm(saldo(f))+'</div>';
    cs.forEach(function(c){
      h+='<div class="row" style="padding:6px 0;border-top:1px solid #C8DEF0"><b>Pago '+c.numero+'</b><span>'+fm(c.monto)+'</span><span class="note">'+(c.pagada?fd(c.fecha_pago):'programado '+(c.fecha_programada?fd(c.fecha_programada):'sin fecha'))+'</span>'+(c.registrado_por=='ajuste'?'<span class="pl n">Ajuste por diferencia</span>':(c.metodo_pago?'<span class="pl n">'+esc(c.metodo_pago)+'</span>':''))+(c.pagada?'<span class="pl g">Pagado</span>':'<span class="pl b">Pendiente</span>')
        +(c.comprobante_path?' <button class="bs" style="padding:3px 9px;min-height:0" data-a="vercomp" data-id="'+esc(c.id)+'">Ver comprobante</button>':'')
        +(c.pagada?'':' <button class="bt" style="padding:5px 10px" data-a="cpago" data-id="'+esc(c.id)+'">Marcar pagada</button>')+'</div>';
      if(S.cp&&S.cp.id==c.id)h+='<div class="box hl" style="margin:8px 0"><div class="row"><div><div class="note">Fecha de pago</div><input type="date" data-c="cp_fecha" value="'+esc(S.cp.fecha)+'" aria-label="Fecha de pago"></div><div><div class="note">Medio de pago</div><select data-c="cp_medio" aria-label="Medio de pago">'+medOpt(S.cp.medio)+'</select></div>'+chqBox('cp',S.cp.chq,S.cp.medio,'cp_chq')+'<div><div class="note">Comprobante (opcional)</div><input type="file" data-c="cp_file" accept="application/pdf,image/*" aria-label="Comprobante"></div></div><div class="row" style="margin-top:10px"><button class="bt" data-a="cpsave">Guardar pago</button><button class="bs" data-a="cpx">Cancelar</button></div></div>';
    });
    return h+'</div>';
  }
  function chqBox(key,val,medio,cn,i){return '<div data-chq="'+key+'" style="'+(medio=='Cheque'?'':'display:none')+'"><div class="note">N° de cheque</div><input type="text" inputmode="numeric" maxlength="20" data-c="'+cn+'"'+(i!=null?' data-i="'+i+'"':'')+' value="'+esc(val||'')+'" placeholder="Ej: 1234567" style="width:140px" aria-label="Número de cheque"></div>';}
  function chqShow(key,medio){var e=root.querySelector('[data-chq="'+key+'"]');if(e)e.style.display=medio=='Cheque'?'':'none';}
  function medOpt(sel){return '<option value="">Elegir…</option>'+MEDIOS.map(function(m){return '<option'+(m==sel?' selected':'')+'>'+m+'</option>';}).join('');}

  function formPago(f){
    var p=S.pf,h='<div class="det"><div class="box hl" style="margin:0"><b style="color:#1B3A5C;font-size:14px">'+(p.replan?'Cambiar los pagos pendientes':'Registrar pago')+' · factura '+esc(f.folio)+' · '+fm(p.total)+' por asignar</b><div class="note" style="margin:3px 0 10px">Esta factura puede pagarse completa o en partes, sin importar cómo se paguen las demás del proveedor.</div>'
      +'<div class="row" style="margin:0 0 10px"><div><div class="note">Cantidad de pagos</div><input type="number" min="1" max="12" step="1" value="'+p.n+'" data-c="pf_n" style="width:90px" aria-label="Cantidad de pagos"></div><div><div class="note">Reparto</div><select data-c="pf_modo" aria-label="Reparto"><option value="i"'+(p.modo=='i'?' selected':'')+'>Partes iguales</option><option value="p"'+(p.modo=='p'?' selected':'')+'>Personalizado</option></select></div></div>';
    p.rows.forEach(function(r,i){
      h+='<div class="pf"><span class="pn">Pago '+(i+1)+'</span><input type="number" step="1" min="0" value="'+r.monto+'" '+(p.modo=='i'?'disabled':'')+' data-c="pf_monto" data-i="'+i+'" aria-label="Monto del pago '+(i+1)+'"><input type="date" value="'+esc(r.fecha)+'" data-c="pf_fecha" data-i="'+i+'" aria-label="Fecha del pago '+(i+1)+'"><select data-c="pf_medio" data-i="'+i+'" aria-label="Medio de pago '+(i+1)+'">'+medOpt(r.medio)+'</select><label class="row" style="gap:5px;white-space:nowrap"><input type="checkbox" data-c="pf_pag" data-i="'+i+'"'+(r.pag?' checked':'')+'> Ya pagado</label></div>'+chqBox('pf'+i,r.chq,r.medio,'pf_chq',i)
      +(r.pag?'<div class="note" style="margin:-4px 0 8px 0">Comprobante pago '+(i+1)+': <input type="file" data-c="pf_file" data-i="'+i+'" accept="application/pdf,image/*" aria-label="Comprobante del pago '+(i+1)+'"></div>':'');
    });
    h+='<div id="cuad-chk" class="note" aria-live="polite" style="margin:6px 0 10px"></div><div class="row"><button class="bt" id="cuad-pfsave" data-a="pfsave">Guardar</button><button class="bs" data-a="pfx">Cancelar</button></div></div></div>';
    return h;
  }
  function pfRows(){var p=S.pf,n=p.n,t=p.total,b=Math.floor(t/n),prev=p.rows||[];p.rows=[];for(var i=0;i<n;i++){var old=prev[i]||{};p.rows.push({monto:p.modo=='i'?(i==n-1?t-b*(n-1):b):(old.monto!=null?old.monto:(i==n-1?t-b*(n-1):b)),fecha:old.fecha||'',medio:old.medio||'',chq:old.chq||'',pag:!!old.pag,file:old.file||null});}}
  function chk(){var e=document.getElementById('cuad-chk');if(!e||!S.pf)return;var s=sumA(S.pf.rows,function(r){return +r.monto;}),d=S.pf.total-s;
    e.innerHTML=d==0?'<span style="color:#27AE60">La suma cuadra con el total de la factura.</span>':'<span style="color:#E74C3C">'+(d>0?'Faltan ':'Sobran ')+fm(Math.abs(d))+' para cuadrar con el total.</span>';}

  /* reglas */
  function provList(){var m={};S.F.forEach(function(f){if(!m[f.rut_proveedor])m[f.rut_proveedor]=f.razon_social;});S.R.forEach(function(r){if(!m[r.rut_proveedor])m[r.rut_proveedor]=r.nombre;});return Object.keys(m).map(function(k){return {rut:k,nombre:m[k]};}).sort(function(a,b){return norm(a.nombre).localeCompare(norm(b.nombre));});}
  function valReg(rut,k){var e=S.RE[rut];if(e&&e[k]!==undefined)return e[k];var r=reglaDe(rut);return k=='dias'?r.dias_vencimiento:r[k];}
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
    var fs=S.F.filter(function(f){return !sinFac(f)&&mesDe(f.fecha_docto)==S.mesAnt;}).sort(function(a,b){return norm(a.razon_social).localeCompare(norm(b.razon_social))||String(a.folio).localeCompare(String(b.folio));});
    var h='<div class="row" style="justify-content:space-between;margin:0 0 6px"><b style="color:#1B3A5C;font-size:15px">Meses anteriores</b><select data-c="mesant" aria-label="Mes">'+ms.map(function(m){return '<option value="'+m+'"'+(m==S.mesAnt?' selected':'')+'>'+mesTxt(m)+'</option>';}).join('')+'</select></div><div class="note" style="margin:0 0 12px">Los datos y los pagos se mantienen. El PDF de meses cerrados se solicita cuando lo necesites.</div><div class="wrapx"><table class="tbl"><tr><th>Proveedor</th><th>Documento</th><th style="text-align:right">Total</th><th>Estado</th><th></th></tr>';
    fs.forEach(function(f){h+='<tr><td>'+esc(f.razon_social)+'</td><td><b>'+esc(f.folio)+'</b>'+(f.tipo_doc!=33?' <span class="pl n">'+esc(TIPOS[f.tipo_doc]||f.tipo_doc)+'</span>':'')+'</td><td style="text-align:right">'+(esNC(f)?'-':'')+fm(f.monto_total)+'</td><td>'+estadoPill(f)+(medios(f).length?' <span class="pl n">'+esc(medios(f).join(', '))+'</span>':'')+'</td><td style="text-align:right">'+(f.pdf_path?'<button class="bs" data-a="verpdf" data-id="'+esc(f.id)+'">Ver PDF</button>':(pidioPdf(f)?'<span class="pl o">Solicitado · te lo enviaremos por correo</span>':'<button class="bs" data-a="solpdf" data-id="'+esc(f.id)+'">Solicitar PDF</button>'))+'</td></tr>';});
    return h+'</table></div>';
  }
  function vMan(){
    var m=S.mn,h='<div class="box"><b style="color:#1B3A5C;font-size:15px">Agregar gasto manual</b><div class="note" style="margin:3px 0 12px">Para pagos que no tienen factura en el SII: caja chica, sueldos, adelantos, intereses, estacionamiento, etc. Quedan registrados como "Comprobante de pago". Si pagaste antes de que llegara la factura, marca la casilla de abajo y luego la asignas.</div>'
      +'<div class="row" style="align-items:flex-end"><div><div class="note">Fecha</div><input type="date" data-c="m_fecha" value="'+esc(m.fecha)+'" aria-label="Fecha del gasto"></div>'
      +'<div style="flex:1;min-width:200px"><div class="note">Proveedor o descripción</div><input type="text" list="cuad-provs" data-c="m_prov" value="'+esc(m.prov)+'" placeholder="Ej: Caja chica" style="width:100%" aria-label="Proveedor o descripción"><datalist id="cuad-provs">'+provList().map(function(p){return '<option value="'+esc(p.nombre)+'">';}).join('')+'</datalist></div>'
      +'<div><div class="note">Monto total</div><input type="number" min="1" step="1" data-c="m_monto" value="'+esc(m.monto)+'" style="width:140px" aria-label="Monto"></div></div>'
      +'<div class="row" style="margin-top:10px;align-items:flex-end"><div><div class="note">Categoría</div><select data-c="m_cat" aria-label="Categoría">'+opcionesCat(m.cat)+'</select></div>'
      +'<div><div class="note">Medio de pago</div><select data-c="m_medio" aria-label="Medio de pago">'+medOpt(m.medio)+'</select></div>'+chqBox('m',m.chq,m.medio,'m_chq')
      +'<div><div class="note">Comprobante (opcional)</div><input type="file" data-c="m_file" accept="application/pdf,image/*" aria-label="Comprobante"></div></div>'
      +'<label class="row" style="gap:8px;margin-top:10px"><input type="checkbox" data-c="m_sf"'+(m.sf?' checked':'')+' style="width:18px;height:18px"> Es el pago de una factura que aún no llega (después la asigno a su factura)</label><div style="margin-top:10px"><div class="note">Nota (opcional)</div><input type="text" data-c="m_nota" value="'+esc(m.nota)+'" style="width:100%" aria-label="Nota"></div>'
      +'<div class="row" style="margin-top:12px"><button class="bt" data-a="mansave">Guardar gasto</button></div></div>';
    var ult=S.F.filter(function(f){return f.origen=='manual'||f.origen=='sin_factura';}).sort(function(a,b){return String(b.creado).localeCompare(String(a.creado));}).slice(0,15);
    if(ult.length){h+='<div class="wrapx"><table class="tbl"><tr><th>Fecha</th><th>Descripción</th><th>Categoría</th><th style="text-align:right">Monto</th><th>Medio</th></tr>'+ult.map(function(f){return '<tr><td>'+fd(f.fecha_docto)+'</td><td>'+esc(f.razon_social)+'</td><td>'+esc(catTxt(f))+'</td><td style="text-align:right">'+fm(f.monto_total)+'</td><td>'+esc(medios(f).join(', '))+'</td></tr>';}).join('')+'</table></div>';}
    return h;
  }
  function aplicarNC(pares,texto){
    var tg={};
    pares.reduce(function(pr,x){return pr.then(function(){tg[x.fac]=1;return sb.from('facturas_compra').update({factura_ref_id:x.fac}).eq('id',x.nc).then(qErr);});},Promise.resolve())
    .then(function(){pares.forEach(function(x){delete S.ncsel[x.nc];});return cargar();})
    .then(function(){return Object.keys(tg).reduce(function(pr,id){return pr.then(function(){return porId[id]?recalcular(porId[id]):null;});},Promise.resolve());})
    .then(function(){return cargar();})
    .then(function(){msg(texto);})
    .catch(function(er){msg('No se pudo guardar: '+(er.message||er),false);});
  }
  function autoNCcliente(){
    var m=matchNC(S.F).map(function(x){return {nc:x.nc,fac:S.ncsel[x.nc]||x.fac};});
    if(!m.length){msg('No hay notas de crédito con una factura sugerida.',false);return;}
    aplicarNC(m,m.length+' notas de crédito aplicadas a su factura.');
  }
  function asignarSF(rut){
    var sel=S.F.filter(function(f){return sinFac(f)&&f.rut_proveedor==rut&&S.sf[f.id];}),tid=S.sft[rut],f=porId[tid];
    if(!sel.length||!f){msg('Selecciona los pagos y la factura.',false);return;}
    var cs=[];sel.forEach(function(d){(cuotasDe[d.id]||[]).forEach(function(c){cs.push(c);});});
    var P=sumA(cs,function(c){return +c.monto;}),sd=saldo(f),dif=sd-P,acepta=ajusteSF(rut,f,dif);
    if(dif!=0&&!acepta){msg('Los pagos seleccionados ('+fm(P)+') no cuadran con el saldo de la factura ('+fm(sd)+'). Marca la casilla para dar la factura por pagada con la diferencia como ajuste, o cambia la selección.',false);return;}
    var base=Math.max(0,Math.max.apply(null,[0].concat((cuotasDe[f.id]||[]).map(function(c){return c.numero;}))));
    cs.reduce(function(pr,c,i){return pr.then(function(){return sb.from('facturas_cuotas').update({factura_id:f.id,numero:base+i+1}).eq('id',c.id).then(qErr);});},Promise.resolve())
    .then(function(){
      if(dif>0)return sb.from('facturas_cuotas').insert({factura_id:f.id,cliente_id:cliente.id,numero:base+cs.length+1,monto:dif,pagada:true,fecha_pago:hoy(),metodo_pago:null,referencia:'Ajuste por diferencia',registrado_por:'ajuste'}).then(qErr);
      if(dif<0)return sb.from('facturas_compra').update({notas:((f.notas?f.notas+' | ':'')+'Pagado de más '+fm(-dif)+' (ajuste al asignar pagos sin factura)')}).eq('id',f.id).then(qErr);
      return null;})
    .then(function(){return sb.from('facturas_compra').delete().in('id',sel.map(function(d){return d.id;})).then(qErr);})
    .then(function(){sel.forEach(function(d){delete S.sf[d.id];});S.sft[rut]=null;delete S.sfaj[rut];return cargar();})
    .then(function(){return recalcular(porId[f.id]);}).then(function(){return cargar();})
    .then(function(){S.det[f.id]=true;S.open[f.rut_proveedor]=true;msg('Pagos asignados a la factura '+f.folio+(dif!=0?' (diferencia de '+fm(Math.abs(dif))+' registrada como ajuste).':'.'));})
    .catch(function(er){msg('No se pudo asignar: '+(er.message||er)+' ¿Ejecutaste el SQL de historial?',false);});
  }
  function guardarManual(){
    var m=S.mn,monto=Math.round(+m.monto||0),nombre=(m.prov||'').trim();
    if(!m.fecha||!nombre||monto<=0||!m.medio){msg('Completa fecha, proveedor, monto y medio de pago.',false);return;}
    if(m.medio=='Cheque'&&!(m.chq||'').trim()){msg('Indica el número de cheque.',false);return;}
    var rut=null;provList().forEach(function(p){if(norm(p.nombre)==norm(nombre))rut=p.rut;});if(!rut)rut='SR-'+norm(nombre).slice(0,40);
    var q=(m.cat||'').split('||'),id=(window.crypto&&crypto.randomUUID)?crypto.randomUUID():('m'+Date.now()),folio='M-'+Date.now();
    subir('comprobantes',m.file,id).then(function(path){
      var fac={id:id,cliente_id:cliente.id,tipo_doc:0,folio:folio,rut_proveedor:rut,razon_social:nombre,fecha_docto:m.fecha,monto_exento:0,monto_neto:monto,iva_recuperable:0,monto_total:monto,categoria:q[0]||null,familia:q[1]||null,estado_pago:'pagada',monto_pagado:monto,fecha_ultimo_pago:m.fecha,num_cuotas:1,origen:m.sf?'sin_factura':'manual',notas:m.nota||null,categoria_personalizada:false};
      return sb.from('facturas_compra').insert(fac).then(qErr).then(function(){return sb.from('facturas_cuotas').insert({factura_id:id,cliente_id:cliente.id,numero:1,monto:monto,pagada:true,fecha_pago:m.fecha,metodo_pago:m.medio,referencia:m.medio=='Cheque'?m.chq.trim():null,banco:cliente.banco_pago||null,comprobante_path:path,registrado_por:'cliente'}).then(qErr);});
    }).then(function(){S.mn={fecha:hoy(),prov:'',monto:'',cat:'',medio:'',chq:'',file:null,nota:'',sf:false};return cargar();}).then(function(){msg('Gasto guardado.');}).catch(function(e){msg('No se pudo guardar: '+(e.message||e),false);});
  }
  function vInf(){
    var ms=S.meses.slice().reverse();
    return '<div class="box"><b style="color:#1B3A5C;font-size:15px">Informe de pagos de factura</b><div class="note" style="margin:3px 0 12px">Incluye lo pendiente y lo pagado del período elegido, agrupado por proveedor, con el banco de pago y el detalle de cada pago.</div>'+perCtl()+'<div class="row"><div><div class="note">Mostrar</div><select data-c="infest" aria-label="Estado"><option'+(S.infEst=='Todas'?' selected':'')+'>Todas</option><option'+(S.infEst=='Pendientes'?' selected':'')+'>Pendientes</option><option'+(S.infEst=='Pagadas'?' selected':'')+'>Pagadas</option></select></div></div><div class="row" style="margin-top:14px"><button class="bt" data-a="infpdf">Descargar PDF</button><button class="bs" data-a="infxls">Descargar Excel (base de datos)</button></div></div>';
  }

  /* ---- informe ---- */
  function datosInforme(){
    var fs=S.F.filter(function(f){return enPer(f.fecha_docto);}).filter(function(f){if(S.infEst=='Pendientes')return !esNC(f)&&saldo(f)>0;if(S.infEst=='Pagadas')return !esNC(f)&&saldo(f)<=0&&ef(f)>0;return true;});
    fs.sort(function(a,b){return norm(a.razon_social).localeCompare(norm(b.razon_social))||String(a.fecha_docto).localeCompare(String(b.fecha_docto));});return fs;
  }
  function estTxt(f){if(esNC(f))return f.factura_ref_id?'NC vinculada':'NC sin vincular';if(f.estado_pago=='anulada')return 'Anulada';var s=saldo(f),p=pagado(f),t=s<=0&&ef(f)>0?'Pagada':(p>0?'Parcial':'Pendiente');if(vencida(f))t+=' (vencida)';return t;}
  function infPdf(){
    if(!(window.jspdf&&window.jspdf.jsPDF)){msg('No se pudo cargar el generador de PDF. Recarga la página.',false);return;}
    var fs=datosInforme(),doc=new window.jspdf.jsPDF({orientation:'landscape',unit:'pt',format:'a4'}),W=doc.internal.pageSize.getWidth();
    doc.setFillColor(27,58,92);doc.rect(0,0,W,58,'F');doc.setTextColor(255,255,255);doc.setFontSize(16);doc.text('Pagos de factura',30,28);doc.setFontSize(10);doc.text((S.cli.nombre_empresa||'')+' · '+perTxt()+' · '+S.infEst,30,46);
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
    var pagos=[];fs.forEach(function(f){(cuotasDe[f.id]||[]).filter(function(c){return c.pagada;}).forEach(function(c){pagos.push([fd(c.fecha_pago),f.razon_social,f.folio,fm(c.monto),c.metodo_pago||'',c.metodo_pago=='Cheque'?(c.referencia||''):'',c.banco||'',c.comprobante_path?'Sí':'No']);});});
    if(pagos.length){doc.addPage();doc.setFontSize(13);doc.setTextColor(27,58,92);doc.text('Detalle de pagos',30,40);doc.autoTable({startY:52,head:[['Fecha','Proveedor','Folio','Monto','Medio','N° cheque','Banco','Comprobante']],body:pagos,styles:{fontSize:8,cellPadding:3},headStyles:{fillColor:[27,58,92]},margin:{left:30,right:30}});}
    doc.save('Pagos de factura '+(S.cli.nombre_empresa||'')+' '+perFile()+'.pdf');
  }
  function infXls(){
    if(!window.XLSX){msg('No se pudo cargar el generador de Excel. Recarga la página.',false);return;}
    var fs=datosInforme(),A=[['Proveedor','RUT','Tipo documento','Folio','Fecha emisión','Fecha recepción','Vencimiento','Exento','Neto','IVA recuperable','IVA no recuperable','Impuestos adicionales','Total','Categoría','Familia','Estado','N° pagos','Monto pagado','Saldo','Medio de pago','N° de cheque','Banco','En disputa','Notas']];
    fs.forEach(function(f){A.push([f.razon_social,f.rut_proveedor,TIPOS[f.tipo_doc]||f.tipo_doc,f.folio,f.fecha_docto||'',String(f.fecha_recepcion||'').slice(0,10),venc(f)||'',+f.monto_exento||0,+f.monto_neto||0,+f.iva_recuperable||0,+f.iva_no_recuperable||0,sumA(f.otros_impuestos||[],function(o){return +o.valor;}),esNC(f)?-(+f.monto_total):+f.monto_total,f.categoria||'',f.familia||'',estTxt(f),(cuotasDe[f.id]||[]).length,pagado(f),saldo(f),medios(f).join(', '),(cuotasDe[f.id]||[]).filter(function(c){return c.pagada&&c.metodo_pago=='Cheque'&&c.referencia;}).map(function(c){return c.referencia;}).join(', '),S.cli.banco_pago||'',f.en_disputa?'Sí':'No',f.notas||'']);});
    var B=[['Fecha de pago','Proveedor','Folio','N° pago','Monto','Medio de pago','N° de cheque','Banco','Comprobante']];
    fs.forEach(function(f){(cuotasDe[f.id]||[]).forEach(function(c){B.push([c.pagada?c.fecha_pago:'(programado) '+(c.fecha_programada||''),f.razon_social,f.folio,c.numero,+c.monto,c.metodo_pago||'',c.metodo_pago=='Cheque'?(c.referencia||''):'',c.banco||'',c.comprobante_path?'Sí':'No']);});});
    var wb=window.XLSX.utils.book_new();window.XLSX.utils.book_append_sheet(wb,window.XLSX.utils.aoa_to_sheet(A),'Facturas');window.XLSX.utils.book_append_sheet(wb,window.XLSX.utils.aoa_to_sheet(B),'Pagos');
    window.XLSX.writeFile(wb,'Pagos de factura '+(S.cli.nombre_empresa||'')+' '+perFile()+'.xlsx');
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
    for(var i=0;i<p.rows.length;i++){var r=p.rows[i];if(!(+r.monto>0)){msg('El pago '+(i+1)+' debe tener un monto mayor a cero.',false);return Promise.resolve();}if(r.pag&&!r.fecha){msg('Indica la fecha del pago '+(i+1)+'.',false);return Promise.resolve();}if(r.pag&&!r.medio){msg('Elige el medio de pago del pago '+(i+1)+'.',false);return Promise.resolve();}if(r.pag&&r.medio=='Cheque'&&!(r.chq||'').trim()){msg('Indica el número de cheque del pago '+(i+1)+'.',false);return Promise.resolve();}}
    var base=Math.max.apply(null,[0].concat((p.replan?(cuotasDe[f.id]||[]).filter(function(c){return c.pagada;}):(cuotasDe[f.id]||[])).map(function(c){return c.numero;}))),btn=document.getElementById('cuad-pfsave');if(btn)btn.disabled=true;
    var rows=[];
    return p.rows.reduce(function(pr,r,i){return pr.then(function(){return r.pag?subir('comprobantes',r.file,f.id):null;}).then(function(path){rows.push({factura_id:f.id,cliente_id:cliente.id,numero:base+i+1,monto:Math.round(+r.monto),fecha_programada:r.pag?null:(r.fecha||null),pagada:!!r.pag,fecha_pago:r.pag?r.fecha:null,metodo_pago:r.medio||null,referencia:r.medio=='Cheque'&&r.chq?r.chq.trim():null,banco:r.pag?(cliente.banco_pago||null):null,comprobante_path:path,registrado_por:'cliente'});});},Promise.resolve())
    .then(function(){return p.replan?sb.from('facturas_cuotas').delete().eq('factura_id',f.id).eq('pagada',false).then(qErr):null;})
    .then(function(){return sb.from('facturas_compra').update({num_cuotas:base+rows.length}).eq('id',f.id).then(qErr);})
    .then(function(){return sb.from('facturas_cuotas').insert(rows).then(qErr);})
    .then(function(){S.sel=null;S.pf=null;return cargar();}).then(function(){var g=porId[f.id];return recalcular(g);}).then(function(){return cargar();}).then(function(){S.det[f.id]=true;msg('Pagos guardados.');})
    .catch(function(e){msg('No se pudo guardar: '+(e.message||e),false);});
  }

  /* ---- eventos ---- */
  function urlFirmada(bucket,path){var w=window.open('','_blank');return sb.storage.from(bucket).createSignedUrl(path,300).then(function(r){if(r.error||!r.data){if(w)w.close();msg('No se pudo abrir el archivo.',false);return;}if(w)w.location=r.data.signedUrl||r.data.signedURL;else window.location=r.data.signedUrl||r.data.signedURL;});}
  function upd(tabla,id,obj,ok){return sb.from(tabla).update(obj).eq('id',id).then(qErr).then(function(){return cargar();}).then(function(){if(ok)S.msg={t:ok,ok:true};else S.msg=null;render();}).catch(function(e){msg('No se pudo guardar: '+(e.message||e),false);});}
  if(root._cuadOff)root._cuadOff();
  function onClick(e){
    var t=e.target.closest('[data-a]');if(!t||!root.contains(t))return;var a=t.dataset.a,id=t.dataset.id,k=t.dataset.k;
    if(a=='tab'){S.tab=k;S.msg=null;render();}
    else if(a=='fil'){S.fil=k;render();}
    else if(a=='box'){S.box=S.box==k?null:k;render();}
    else if(a=='sfasig'){asignarSF(k);}
    else if(a=='ncauto'){autoNCcliente();}
    else if(a=='ncapply'){var tg2=S.ncsel[id]||((matchNC(S.F).filter(function(x){return x.nc==id;})[0]||{}).fac);if(!tg2){msg('Elige una factura.',false);return;}aplicarNC([{nc:id,fac:tg2}],'Nota de crédito aplicada: el monto a pagar de la factura ya la descuenta.');}
    else if(a=='ncun'){var nn=porId[id],tgt=nn&&nn.factura_ref_id;sb.from('facturas_compra').update({factura_ref_id:null}).eq('id',id).then(qErr).then(function(){return cargar();}).then(function(){return tgt&&porId[tgt]?recalcular(porId[tgt]):null;}).then(function(){return cargar();}).then(function(){msg('Nota de crédito desvinculada.');}).catch(function(er){msg('No se pudo guardar: '+(er.message||er),false);});}
    else if(a=='prov'){S.open[k]=!S.open[k];render();}
    else if(a=='det'){S.det[id]=!S.det[id];render();}
    else if(a=='vened'){S.edV=id;render();}
    else if(a=='vencx'){S.edV=null;render();}
    else if(a=='vencok'){var f=porId[id];upd('facturas_compra',id,{vencimiento:venc(f),vencimiento_confirmado:true},'Vencimiento confirmado.');}
    else if(a=='disp'){var g=porId[id];upd('facturas_compra',id,{en_disputa:!g.en_disputa});}
    else if(a=='pagar'){var h=porId[id];S.sel=id;S.det[id]=false;S.pf={total:sinPlan(h),n:1,modo:'i',rows:[]};pfRows();render();var el=root.querySelector('.hl');if(el&&el.scrollIntoView)el.scrollIntoView({block:'center',behavior:'smooth'});}
    else if(a=='replan'){var h3=porId[id];S.sel=id;S.det[id]=false;S.pf={total:saldo(h3),n:Math.max(1,(cuotasDe[id]||[]).filter(function(c){return !c.pagada;}).length),modo:'i',rows:[],replan:true};pfRows();S.open[h3.rut_proveedor]=true;render();var el3=root.querySelector('.hl');if(el3&&el3.scrollIntoView)el3.scrollIntoView({block:'center',behavior:'smooth'});}
    else if(a=='pfx'){S.sel=null;S.pf=null;render();}
    else if(a=='pfsave'){guardarPagos(porId[S.sel]);}
    else if(a=='cpago'){S.cp={id:id,fecha:hoy(),medio:'',chq:'',file:null};S.det[S.C.filter(function(c){return c.id==id;})[0].factura_id]=true;render();}
    else if(a=='cpx'){S.cp=null;render();}
    else if(a=='cpsave'){
      var c=S.C.filter(function(x){return x.id==S.cp.id;})[0];if(!S.cp.fecha||!S.cp.medio){msg('Indica la fecha y el medio de pago.',false);return;}if(S.cp.medio=='Cheque'&&!(S.cp.chq||'').trim()){msg('Indica el número de cheque.',false);return;}
      subir('comprobantes',S.cp.file,c.factura_id).then(function(path){var o={pagada:true,fecha_pago:S.cp.fecha,metodo_pago:S.cp.medio,referencia:S.cp.medio=='Cheque'?S.cp.chq.trim():null,banco:cliente.banco_pago||null,registrado_por:'cliente'};if(path)o.comprobante_path=path;return sb.from('facturas_cuotas').update(o).eq('id',c.id).then(qErr);})
      .then(function(){S.cp=null;return cargar();}).then(function(){return recalcular(porId[c.factura_id]);}).then(function(){return cargar();}).then(function(){msg('Pago registrado.');}).catch(function(er){msg('No se pudo guardar: '+(er.message||er),false);});}
    else if(a=='verpdf'){urlFirmada('facturas-pdf',porId[id].pdf_path);}
    else if(a=='vercomp'){urlFirmada('comprobantes',S.C.filter(function(c){return c.id==id;})[0].comprobante_path);}
    else if(a=='verguia'){urlFirmada('facturas-pdf',S.G.filter(function(g){return g.id==id;})[0].pdf_path);}
    else if(a=='solpdf'){var f2=porId[id];sb.auth.getSession().then(function(s){var em=(s&&s.data&&s.data.session&&s.data.session.user&&s.data.session.user.email)||'';return sb.from('solicitudes_pdf').insert({cliente_id:cliente.id,factura_id:f2.id,tipo_doc:f2.tipo_doc,folio:String(f2.folio),proveedor:f2.razon_social,fecha_docto:f2.fecha_docto,solicitado_por:em}).then(qErr);}).then(function(){return cargar();}).then(function(){msg('Solicitud enviada. Te enviaremos el PDF por correo.');}).catch(function(er){msg('No se pudo solicitar: '+(er.message||er),false);});}
    else if(a=='regsave'){guardarReglas();}
    else if(a=='mansave'){guardarManual();}
    else if(a=='infpdf'){infPdf();}
    else if(a=='infxls'){infXls();}
  }
  root.addEventListener('click',onClick);
  function onCh(e){
    var t=e.target,c=t.dataset&&t.dataset.c;if(!c||!root.contains(t))return;var id=t.dataset.id,i=+t.dataset.i;
    if(e.type=='input'&&['pf_monto','reg','m_prov','m_monto','m_nota'].indexOf(c)<0)return;
    if(e.type=='change'&&c=='pf_monto')return;
    if(c=='vencset'){if(!t.value)return;upd('facturas_compra',id,{vencimiento:t.value,vencimiento_modificado:t.value!==porId[id].vencimiento_pdf,vencimiento_confirmado:true},'Vencimiento guardado.');S.edV=null;}
    else if(c=='catset'){var q=t.value.split('||'),f=porId[id],r=rutaR[f.rut_proveedor]||{};var pers=!!q[0]&&((r.categoria||'')!=q[0]||(r.familia||'')!=(q[1]||''));upd('facturas_compra',id,{categoria:q[0]||null,familia:q[1]||null,categoria_personalizada:pers},'Categoría guardada.');}
    else if(c=='nclink'){S.ncsel[id]=t.value||null;var y4=window.scrollY;render();window.scrollTo(0,y4);}
    else if(c=='sfaj'){S.sfaj[t.dataset.k]=t.checked;var y5=window.scrollY;render();window.scrollTo(0,y5);}
    else if(c=='sfchk'){if(t.checked)S.sf[id]=true;else delete S.sf[id];var y2=window.scrollY;render();window.scrollTo(0,y2);}
    else if(c=='sftarget'){S.sft[t.dataset.k]=t.value||null;var y3=window.scrollY;render();window.scrollTo(0,y3);}
    else if(c=='guialink'){upd('guias_despacho',id,{factura_id:t.value||null},'Guía asociada.');}
    else if(c=='mesant'){S.mesAnt=t.value;render();}
    else if(c=='per_modo'){var p0=S.per;if(t.value=='rango'){p0.modo='rango';p0.desde=p0.mes+'-01';p0.hasta=ultDia(p0.mes);}else{p0.modo='mes';}render();}
    else if(c=='per_mes'){S.per.mes=t.value;render();}
    else if(c=='per_d'){S.per.desde=t.value;render();}
    else if(c=='per_h'){S.per.hasta=t.value;render();}
    else if(c=='infest'){S.infEst=t.value;}
    else if(c=='pf_n'){S.pf.n=Math.max(1,Math.min(12,parseInt(t.value)||1));pfRows();render();}
    else if(c=='pf_modo'){S.pf.modo=t.value;pfRows();render();}
    else if(c=='pf_monto'){S.pf.rows[i].monto=+t.value||0;chk();}
    else if(c=='pf_fecha'){S.pf.rows[i].fecha=t.value;}
    else if(c=='pf_medio'){S.pf.rows[i].medio=t.value;chqShow('pf'+i,t.value);}else if(c=='pf_chq'){S.pf.rows[i].chq=t.value;}
    else if(c=='pf_pag'){S.pf.rows[i].pag=t.checked;render();}
    else if(c=='pf_file'){S.pf.rows[i].file=t.files&&t.files[0]||null;}
    else if(c=='m_fecha'){S.mn.fecha=t.value;}else if(c=='m_prov'){S.mn.prov=t.value;}else if(c=='m_monto'){S.mn.monto=t.value;}else if(c=='m_nota'){S.mn.nota=t.value;}else if(c=='m_cat'){S.mn.cat=t.value;}else if(c=='m_medio'){S.mn.medio=t.value;chqShow('m',t.value);}else if(c=='m_chq'){S.mn.chq=t.value;}else if(c=='m_sf'){S.mn.sf=t.checked;}else if(c=='m_file'){S.mn.file=t.files&&t.files[0]||null;}
    else if(c=='cp_fecha'){S.cp.fecha=t.value;}else if(c=='cp_medio'){S.cp.medio=t.value;chqShow('cp',t.value);}else if(c=='cp_chq'){S.cp.chq=t.value;}else if(c=='cp_file'){S.cp.file=t.files&&t.files[0]||null;}
    else if(c=='reg'){var rut=t.dataset.rut,k=t.dataset.k;S.RE[rut]=S.RE[rut]||{};if(k=='dias')S.RE[rut].dias=t.value===''?null:Math.max(0,parseInt(t.value)||0);else{S.RE[rut][k]=t.value;if(k=='categoria')S.RE[rut].familia='';}
      if(e.type=='change'){var y=window.scrollY;render();window.scrollTo(0,y);}}
  }
  root.addEventListener('change',onCh);root.addEventListener('input',onCh);
  root._cuadOff=function(){root.removeEventListener('click',onClick);root.removeEventListener('change',onCh);root.removeEventListener('input',onCh);};

  function guardarReglas(){
    var nombres={};provList().forEach(function(p){nombres[p.rut]=p.nombre;});var ruts=Object.keys(S.RE);
    Promise.all(ruts.map(function(rut){var e=S.RE[rut],ex=rutaR[rut];
      var o={categoria:(e.categoria!==undefined?e.categoria:(ex&&ex.categoria))||null,familia:(e.familia!==undefined?e.familia:(ex&&ex.familia))||null,dias_vencimiento:e.dias!==undefined?e.dias:(ex?ex.dias_vencimiento:null)};
      if(ex)return sb.from('proveedores_cuadratura').update(o).eq('id',ex.id).then(qErr);
      o.cliente_id=cliente.id;o.rut_proveedor=rut;o.nombre=nombres[rut]||rut;return sb.from('proveedores_cuadratura').insert(o).then(qErr);
    })).then(function(){S.RE={};return cargar();}).then(function(){msg('Reglas guardadas. Se aplican a las facturas nuevas de cada proveedor.');}).catch(function(er){msg('No se pudo guardar: '+(er.message||er),false);});
  }

  render();
  cargar().then(render).catch(function(e){root.innerHTML='<div class="msg er">No se pudo cargar Pagos de factura: '+esc(e.message||e)+'</div>';});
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


/* ---- Historial desde la planilla Excel del usuario ---- */
function serialISO(v){
  if(v==null||v==='')return null;
  if(v instanceof Date){return v.getUTCFullYear()+'-'+pad(v.getUTCMonth()+1)+'-'+pad(v.getUTCDate());}
  if(typeof v==='number'){var d=new Date(Math.round(Date.UTC(1899,11,30)+v*86400000));return d.getUTCFullYear()+'-'+pad(d.getUTCMonth()+1)+'-'+pad(d.getUTCDate());}
  var m=String(v).match(/^(\d{4})-(\d{2})-(\d{2})/);if(m)return m[0];m=String(v).match(/^(\d{2})\/(\d{2})\/(\d{4})/);return m?m[3]+'-'+m[2]+'-'+m[1]:null;
}
function nrut(v){var r=String(v==null?'':v).replace(/\./g,'').trim().toUpperCase();return /^\d{6,9}-[\dK]$/.test(r)?r:null;}
function uid(){return (window.crypto&&crypto.randomUUID)?crypto.randomUUID():('h'+Date.now()+Math.random().toString(16).slice(2));}
function parseHist(rows,opt){
  opt=opt||{};var year=opt.year||2026,cli=opt.cliente_id||null;
  var H=rows[0].map(function(h){return norm(h);});
  function ix(n){var i=H.indexOf(norm(n));if(i<0)throw new Error('No reconozco la planilla: falta la columna "'+n+'".');return i;}
  var I={fol:ix('N Factura / Boleta'),tipo:ix('Tipo Documento'),fe:ix('Fecha Emision'),rut:ix('Rut'),prov:ix('Proveedor'),mon:ix('Monto'),net:ix('Monto Neto'),tp:ix('Tipo Pago'),fp:ix('Fecha de Pago'),chq:ix('Cheque'),pag:ix('Monto Pagado'),cat:ix('Categoria'),tg:ix('Tipo de Gasto'),fam:ix('Familia')};
  var st={filas:0,omitidas:0,facturas:0,nc:0,comprobantes:0,guias:0,sinFolio:0,combinadas:0,folioRepetido:0,pagadas:0,pendientes:0,totalPagado:0,totalPendiente:0};
  var porClave={},orden=[],guias={},occ={},mapRut={},mapNom={};
  for(var i=1;i<rows.length;i++){
    var r=rows[i];if(!r)continue;var fecha=serialISO(r[I.fe]);
    if(fecha){var ca0=String(r[I.cat]||'').trim();if(ca0){var rr0=nrut(r[I.rut]),nn0=norm(r[I.prov]),fa0=String(r[I.fam]||'').trim();
      if(rr0&&(!mapRut[rr0]||fecha>=mapRut[rr0].f))mapRut[rr0]={f:fecha,categoria:ca0,familia:fa0};
      if(nn0&&(!mapNom[nn0]||fecha>=mapNom[nn0].f))mapNom[nn0]={f:fecha,categoria:ca0,familia:fa0};}}
    if(!fecha||fecha.slice(0,4)!=String(year))continue;
    var tt=norm(r[I.tipo]),tipo=tt.indexOf('COMPROBANTE')>=0?0:tt.indexOf('NOTA DE CREDITO')>=0?61:tt.indexOf('GUIA')>=0?52:tt.indexOf('FACTURA')>=0?33:null;
    st.filas++;if(tipo===null){st.omitidas++;continue;}
    var nombre=String(r[I.prov]==null?'':r[I.prov]).replace(/\s+/g,' ').trim();if(!nombre){st.omitidas++;continue;}
    var montoRaw=Math.abs(num(r[I.mon])),netoRaw=Math.abs(num(r[I.net])),pagRaw=Math.max(0,num(r[I.pag])),monto=Math.round(montoRaw),neto=Math.round(netoRaw),pagado=Math.round(pagRaw),rut=nrut(r[I.rut]);
    if(monto===0&&pagado===0){st.omitidas++;continue;}
    var f=String(r[I.fol]==null?'':r[I.fol]).trim();if(f==='-'||f==='0')f='';
    var o={tipo:tipo,fecha:fecha,nombre:nombre,rut:rut,folio:f,monto:monto,montoRaw:montoRaw,netoRaw:netoRaw,pagRaw:pagRaw,neto:neto,pagado:pagado>0?pagado:0,tp:String(r[I.tp]==null?'':r[I.tp]).trim(),fp:serialISO(r[I.fp]),chq:r[I.chq]?String(r[I.chq]):'',cat:String(r[I.cat]||'').trim(),fam:String(r[I.fam]||'').trim(),tg:String(r[I.tg]||'').trim()};
    if(tipo==52){var gk=nombre+'|'+f;if(f&&!guias[gk])guias[gk]={cliente_id:cli,proveedor:nombre,rut_proveedor:rut,folio:f,fecha_docto:fecha,monto_total:monto};continue;}
    var rutK=rut||('SR-'+norm(nombre).slice(0,40));o.rutK=rutK;
    if(tipo===33&&!f){o.tipo=0;o.sinFactura=true;st.sinFactura=(st.sinFactura||0)+1;}
    if(!f||tipo===0){var ok=fecha.replace(/-/g,'')+'|'+rutK+'|'+monto;occ[ok]=(occ[ok]||0)+1;o.folio=(tipo===0?'CP-':'SF-')+fecha.replace(/-/g,'')+'-'+monto+'-'+occ[ok]+'-'+(norm(nombre).replace(/[^A-Z0-9]/g,'').slice(0,6));o.sint=true;}
    var k=rutK+'|'+o.tipo+'|'+o.folio;if(!porClave[k]){porClave[k]=[];orden.push(k);}porClave[k].push(o);
  }
  var docs=[],prov={};
  orden.forEach(function(k){
    var lst=porClave[k],subs={},ord=[];lst.forEach(function(o){var m=o.monto;if(!subs[m]){subs[m]=[];ord.push(m);}subs[m].push(o);});
    var n=0;
    ord.forEach(function(m){var g=subs[m],grupos;
      if(g.length>1&&g[0].tipo==33&&/RICH PRODUCTS/.test(norm(g[0].nombre))){var gg=[g.slice().sort(function(a,b){return String(a.fp).localeCompare(String(b.fp));})];gg[0].partes=true;grupos=gg;st.partes=(st.partes||0)+1;}
      else if(g.length>1&&g.every(function(o){return o.pagado==0;})){st.combinadas+=g.length-1;grupos=[[g[g.length-1]]];grupos[0].lastFp=g.map(function(o){return o.fp;}).sort().pop();}
      else grupos=g.map(function(o){return [o];});
      grupos.forEach(function(gr){n++;var o=gr[0],folio=o.folio;if(n>1){folio=o.folio+'-'+n;st.folioRepetido++;}docs.push(gr.partes?mkParts(gr,folio):mkDoc(o,folio,gr.lastFp));});
    });
  });
  function mkParts(rowsP,folio){
    var o=rowsP[0],n=rowsP.length,totRaw=sumA(rowsP,function(x){return x.montoRaw;}),tot=Math.round(totRaw),netoT=Math.round(sumA(rowsP,function(x){return x.netoRaw;})),cuotas=[],acc=0,pagadoT=0,ult=null;
    var metodo=function(x){return {'TRANSFERENCIA':'Transferencia','CHEQUE':'Cheque','EFECTIVO':'Efectivo','DEBITO':'Débito/Crédito','CREDITO':'Débito/Crédito','TARJETA':'Débito/Crédito'}[norm(x.tp)]||null;};
    rowsP.forEach(function(x,i){var m=i==n-1?tot-acc:Math.round(x.montoRaw);acc+=m;var pg=x.pagado>0;
      if(pg){pagadoT+=m;if(!ult||(x.fp||x.fecha)>ult)ult=x.fp||x.fecha;}
      cuotas.push({numero:i+1,monto:m,pagada:pg,fecha_pago:pg?(x.fp||x.fecha):null,fecha_programada:pg?null:(x.fp||null),metodo_pago:metodo(x),referencia:pg&&x.chq&&x.chq!='0'?x.chq:null});});
    var est=pagadoT>=tot-1?'pagada':(pagadoT>0?'parcial':'pendiente'),pend=cuotas.filter(function(c){return !c.pagada;}).pop();
    st.facturas++;if(est=='pagada')st.pagadas++;else st.pendientes++;st.totalPagado+=pagadoT;st.totalPendiente+=Math.max(0,tot-pagadoT);
    if(o.cat&&o.rut){var p=prov[o.rut]=prov[o.rut]||{nombre:o.nombre,c:{}};var ck=o.cat+'||'+o.fam;p.c[ck]=(p.c[ck]||0)+1;}
    return {key:o.rutK+'|33|'+folio,fac:{id:uid(),cliente_id:cli,tipo_doc:33,folio:folio,rut_proveedor:o.rutK,razon_social:o.nombre,fecha_docto:o.fecha,monto_exento:0,monto_neto:Math.min(netoT||tot,tot),iva_recuperable:Math.max(0,tot-Math.min(netoT||tot,tot)),monto_total:tot,categoria:o.cat||null,familia:o.fam||null,tipo_gasto:o.tg||null,vencimiento:pend&&pend.fecha_programada?pend.fecha_programada:null,vencimiento_confirmado:!!(pend&&pend.fecha_programada),estado_pago:est,monto_pagado:pagadoT,fecha_ultimo_pago:ult,num_cuotas:n,origen:'historial'},cuotas:cuotas};
  }
  function mkDoc(o,folio,lastFp){
    var tot=o.monto,esNCx=o.tipo==61,cuotas=[],pagadoT=0,fp=lastFp||o.fp;
    var metodo={'TRANSFERENCIA':'Transferencia','CHEQUE':'Cheque','EFECTIVO':'Efectivo','DEBITO':'Débito/Crédito','CREDITO':'Débito/Crédito','TARJETA':'Débito/Crédito'}[norm(o.tp)]||null;
    if(!esNCx){
      if(o.pagado>0){var pm=Math.min(o.pagado,tot);cuotas.push({numero:1,monto:pm,pagada:true,fecha_pago:fp||o.fecha,metodo_pago:metodo,referencia:o.chq&&o.chq!='0'?o.chq:null});pagadoT=pm;}
      var rest=tot-pagadoT;if(rest>1)cuotas.push({numero:cuotas.length+1,monto:rest,pagada:false,fecha_programada:fp||null,metodo_pago:metodo});
    }
    var est=esNCx?'pendiente':(pagadoT>=tot-1&&tot>0?'pagada':(pagadoT>0?'parcial':'pendiente')),ult=null;cuotas.forEach(function(c){if(c.pagada&&(!ult||c.fecha_pago>ult))ult=c.fecha_pago;});
    var pend=cuotas.filter(function(c){return !c.pagada;})[0];
    if(o.sinFactura)st.sinFactura2=(st.sinFactura2||0)+1;else if(o.tipo===0)st.comprobantes++;else if(esNCx)st.nc++;else st.facturas++;
    if(!esNCx){if(est=='pagada')st.pagadas++;else st.pendientes++;st.totalPagado+=pagadoT;st.totalPendiente+=Math.max(0,tot-pagadoT);}
    if(o.cat&&o.tipo==33&&o.rut){var p=prov[o.rut]=prov[o.rut]||{nombre:o.nombre,c:{}};var ck=o.cat+'||'+o.fam;p.c[ck]=(p.c[ck]||0)+1;}
    return {key:o.rutK+'|'+o.tipo+'|'+folio,fac:{id:uid(),cliente_id:cli,tipo_doc:o.tipo,folio:folio,rut_proveedor:o.rutK,razon_social:o.nombre,fecha_docto:o.fecha,monto_exento:0,monto_neto:Math.min(o.neto||tot,tot),iva_recuperable:o.tipo===0?0:Math.max(0,tot-Math.min(o.neto||tot,tot)),monto_total:tot,categoria:o.cat||null,familia:o.fam||null,tipo_gasto:o.tg||null,vencimiento:pend&&pend.fecha_programada?pend.fecha_programada:null,vencimiento_confirmado:!!(pend&&pend.fecha_programada),estado_pago:est,monto_pagado:pagadoT,fecha_ultimo_pago:ult,num_cuotas:Math.max(1,cuotas.length),origen:o.sinFactura?'sin_factura':(o.tipo===0?'comprobante':'historial')},cuotas:cuotas};
  }
  var reglas=Object.keys(prov).map(function(rut){var p=prov[rut],best=Object.keys(p.c).sort(function(a,b){return p.c[b]-p.c[a];})[0].split('||');return {rut_proveedor:rut,nombre:p.nombre,categoria:best[0]||null,familia:best[1]||null};});
  st.guias=Object.keys(guias).length;
  if(opt.datos&&opt.datos.length){var Hd=opt.datos[0].map(function(h){return norm(h);}),ip=Hd.indexOf('PROVEEDOR'),ic=Hd.indexOf('CATEGORIA'),ifa=Hd.indexOf('FAMILIA');
    if(ip>=0&&ic>=0)opt.datos.slice(1).forEach(function(d){var n=norm(d[ip]),c=String(d[ic]||'').trim();if(n&&c&&!mapNom[n])mapNom[n]={f:'0',categoria:c,familia:ifa>=0?String(d[ifa]||'').trim():''};});}
  return {mapRut:mapRut,mapNom:mapNom,docs:docs,guias:Object.keys(guias).map(function(k){return guias[k];}),reglas:reglas,stats:st};
}

function mountAdmin(sb,root){
  inyectarCss();root.classList.add('cuad');
  var S={clientes:[],id:null,cli:null,docs:null,nombre:'',msg:null,sol:[],busy:false,hist:null,histNombre:'',prog:'',man:{fecha:hoy(),prov:'',monto:'',cat:'',medio:'',chq:'',file:null,nota:'',sf:false},catP:[],provs:{},ult:[]};
  function msg(t,ok){S.msg={t:t,ok:ok!==false};render();}
  function ckey(d){return d.rut_proveedor+'|'+d.tipo_doc+'|'+d.folio;}
  function cargarClientes(){return sb.from('clientes').select('id,nombre_empresa,cuadratura_activa,banco_pago').order('nombre_empresa').then(function(r){if(r.error)throw r.error;S.clientes=r.data||[];});}
  function cargarSol(){return sb.from('solicitudes_pdf').select('*').order('creado',{ascending:false}).limit(50).then(function(r){S.sol=r.data||[];});}
  function render(){
    var h='<div class="box"><b style="color:#1B3A5C;font-size:15px">Pagos de factura</b><div class="note" style="margin:3px 0 10px">Activa el módulo por cliente, define su banco y carga el libro de compras del SII.</div><div class="row"><div><div class="note">Cliente</div><select data-c="cli" aria-label="Cliente"><option value="">Elegir cliente…</option>'+S.clientes.map(function(c){return '<option value="'+esc(c.id)+'"'+(c.id==S.id?' selected':'')+'>'+esc(c.nombre_empresa)+(c.cuadratura_activa?' ✓':'')+'</option>';}).join('')+'</select></div></div></div>';
    if(S.msg)h+='<div class="msg '+(S.msg.ok?'ok':'er')+'" role="status">'+esc(S.msg.t)+'</div>';
    if(S.cli){var c=S.cli;
      h+='<div class="box"><div class="row" style="gap:18px"><label class="row" style="gap:8px;font-weight:600;color:#1B3A5C"><input type="checkbox" id="cu-act" '+(c.cuadratura_activa?'checked':'')+' style="width:20px;height:20px"> Módulo activo para este cliente</label><div><div class="note">Banco con que paga</div><select id="cu-banco" aria-label="Banco con que paga"><option value="">Sin definir</option>'+BANCOS.map(function(b){return '<option'+(b==c.banco_pago?' selected':'')+'>'+b+'</option>';}).join('')+'</select></div><button class="bt" data-a="cfg">Guardar</button></div></div>';
      h+='<div class="box"><b style="color:#1B3A5C">Cargar libro de compras (RCV)</b><div class="note" style="margin:3px 0 10px">Archivo CSV del SII (Registro de Compras). Las facturas nuevas se agregan; las que ya existen solo actualizan sus datos del SII, sin tocar categoría, vencimiento ni pagos.</div><input type="file" id="cu-file" accept=".csv,text/csv" aria-label="Archivo del libro de compras">';
      if(S.docs){var d=S.docs,nuevas=d.filter(function(x){return !x._ex;}).length;
        h+='<div style="margin-top:12px"><div class="row"><span class="pl b">'+d.length+' documentos</span><span class="pl g">'+nuevas+' nuevos</span><span class="pl n">'+(d.length-nuevas)+' ya existen</span><span class="pl n">Total '+fm(sumA(d,function(x){return x.tipo_doc==61?-x.monto_total:x.monto_total;}))+'</span></div><div class="note" style="margin:8px 0">'+esc(S.nombre)+'</div><div class="row"><button class="bt" data-a="cargar"'+(S.busy?' disabled':'')+'>'+(S.busy?'Cargando…':'Cargar al portal')+'</button><button class="bs" data-a="descartar">Descartar</button></div></div>';}
      h+='</div>';
      h+='<div class="box"><b style="color:#1B3A5C">Gastos manuales</b><div class="note" style="margin:3px 0 10px">Para pagos sin factura del SII (caja chica, sueldos, adelantos, intereses…) o pagos hechos antes de que llegue la factura. Quedan como "Comprobante de pago".</div>'
        +'<div class="row" style="align-items:flex-end"><div><div class="note">Fecha</div><input type="date" data-c="man_fecha" value="'+esc(S.man.fecha)+'" aria-label="Fecha"></div>'
        +'<div style="flex:1;min-width:200px"><div class="note">Proveedor o descripción</div><input type="text" list="cu-provs" data-c="man_prov" value="'+esc(S.man.prov)+'" style="width:100%" aria-label="Proveedor o descripción"><datalist id="cu-provs">'+Object.keys(S.provs).map(function(n){return '<option value="'+esc(n)+'">';}).join('')+'</datalist></div>'
        +'<div><div class="note">Monto total</div><input type="number" min="1" step="1" data-c="man_monto" value="'+esc(S.man.monto)+'" style="width:140px" aria-label="Monto"></div></div>'
        +'<div class="row" style="margin-top:10px;align-items:flex-end"><div><div class="note">Categoría</div><select data-c="man_cat" aria-label="Categoría"><option value="">Elegir…</option>'+S.catP.map(function(p){var v=p.ca+'||'+p.fa;return '<option value="'+esc(v)+'"'+(v==S.man.cat?' selected':'')+'>'+esc(p.ca+(p.fa?' · '+p.fa:''))+'</option>';}).join('')+'</select></div>'
        +'<div><div class="note">Medio de pago</div><select data-c="man_medio" aria-label="Medio de pago"><option value="">Elegir…</option>'+MEDIOS.map(function(m){return '<option'+(m==S.man.medio?' selected':'')+'>'+m+'</option>';}).join('')+'</select></div>'
        +'<div data-chq="man" style="'+(S.man.medio=='Cheque'?'':'display:none')+'"><div class="note">N° de cheque</div><input type="text" inputmode="numeric" maxlength="20" data-c="man_chq" value="'+esc(S.man.chq||'')+'" placeholder="Ej: 1234567" style="width:140px" aria-label="Número de cheque"></div>'
        +'<div><div class="note">Comprobante (opcional)</div><input type="file" data-c="man_file" accept="application/pdf,image/*" aria-label="Comprobante"></div></div>'
        +'<label class="row" style="gap:8px;margin-top:10px"><input type="checkbox" data-c="man_sf"'+(S.man.sf?' checked':'')+' style="width:18px;height:18px"> Es el pago de una factura que aún no llega</label>'
        +'<div style="margin-top:10px"><div class="note">Nota (opcional)</div><input type="text" data-c="man_nota" value="'+esc(S.man.nota)+'" style="width:100%" aria-label="Nota"></div>'
        +'<div class="row" style="margin-top:12px"><button class="bt" data-a="mansave"'+(S.busy?' disabled':'')+'>Guardar gasto</button></div>';
      if(S.ult.length)h+='<div class="wrapx" style="margin-top:12px"><table class="tbl"><tr><th>Fecha</th><th>Descripción</th><th>Categoría</th><th style="text-align:right">Monto</th><th>Tipo</th></tr>'+S.ult.map(function(f){return '<tr><td>'+fd(f.fecha_docto)+'</td><td>'+esc(f.razon_social)+'</td><td>'+esc((f.categoria||'')+(f.familia?' · '+f.familia:''))+'</td><td style="text-align:right">'+fm(f.monto_total)+'</td><td>'+(f.origen=='sin_factura'?'<span class="pl o">Sin factura</span>':'<span class="pl n">Manual</span>')+'</td></tr>';}).join('')+'</table></div>';
      h+='</div>';
      h+='<div class="box"><b style="color:#1B3A5C">Importar historial desde Excel (solo 2026)</b><div class="note" style="margin:3px 0 10px">Planilla con la hoja "Base Datos". Trae facturas, notas de crédito, guías de despacho y comprobantes de pago, con sus pagos. Lo que ya está cargado desde el SII no se duplica ni se modifica.</div><input type="file" id="cu-hist" accept=".xlsx,.xlsm" aria-label="Planilla Excel de historial">';
      if(S.hist){var t=S.hist.stats;h+='<div style="margin-top:12px"><div class="row"><span class="pl b">'+t.facturas+' facturas</span><span class="pl b">'+t.nc+' notas de crédito</span><span class="pl b">'+t.comprobantes+' comprobantes</span><span class="pl b">'+t.guias+' guías</span><span class="pl o">'+(t.sinFactura||0)+' pagos sin factura</span></div><div class="row" style="margin-top:6px"><span class="pl g">'+t.pagadas+' pagadas · '+fm(t.totalPagado)+'</span><span class="pl o">'+t.pendientes+' con saldo · '+fm(t.totalPendiente)+'</span></div><div class="note" style="margin:8px 0">'+esc(S.histNombre)+' · '+(t.partes||0)+' facturas de Rich Products divididas en partes · '+t.folioRepetido+' folios repetidos (se les agrega -2, -3) · '+t.omitidas+' omitidas</div><div class="row"><button class="bt" data-a="imphist"'+(S.busy?' disabled':'')+'>'+(S.busy?'Importando…':'Importar al portal')+'</button><button class="bs" data-a="compreg"'+(S.busy?' disabled':'')+'>Solo completar categorías de proveedores</button><button class="bs" data-a="deshist">Descartar</button></div>'+(S.prog?'<div class="note" style="margin-top:8px">'+esc(S.prog)+'</div>':'')+'</div>';}
      h+='</div>';
    }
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
  function cargarAux(){
    if(!S.id){S.catP=[];S.provs={};S.ult=[];return Promise.resolve();}
    return Promise.all([
      pag(function(){return sb.from('eerr_catalogo').select('categoria,familia').or('cliente_id.is.null,cliente_id.eq.'+S.id);}),
      pag(function(){return sb.from('facturas_compra').select('rut_proveedor,razon_social').eq('cliente_id',S.id);}),
      sb.from('facturas_compra').select('id,fecha_docto,razon_social,categoria,familia,monto_total,origen,creado').eq('cliente_id',S.id).in('origen',['manual','sin_factura']).order('creado',{ascending:false}).limit(15)
    ]).then(function(r){
      var seen={},pares=[];(r[0]||[]).forEach(function(c){var ca=(c.categoria||'').trim();if(!ca)return;var fa=(c.familia||'').trim(),k=norm(ca)+'|'+norm(fa);if(seen[k])return;seen[k]=1;pares.push({ca:ca,fa:fa});});
      pares.sort(function(a,b){return (a.ca+a.fa).localeCompare(b.ca+b.fa,'es');});S.catP=pares;
      S.provs={};(r[1]||[]).forEach(function(f){if(f.razon_social&&!S.provs[f.razon_social])S.provs[f.razon_social]=f.rut_proveedor;});
      S.ult=(r[2]&&r[2].data)||[];
    });
  }
  function guardarManualAdmin(){
    var m=S.man,monto=Math.round(+m.monto||0),nombre=(m.prov||'').trim();
    if(!m.fecha||!nombre||monto<=0||!m.medio){msg('Completa fecha, proveedor, monto y medio de pago.',false);return;}
    if(m.medio=='Cheque'&&!(m.chq||'').trim()){msg('Indica el número de cheque.',false);return;}
    if(m.file&&m.file.size>3*1024*1024){msg('El comprobante pesa más de 3 MB.',false);return;}
    var rut=S.provs[nombre]||null;if(!rut)Object.keys(S.provs).forEach(function(n){if(norm(n)==norm(nombre))rut=S.provs[n];});if(!rut)rut='SR-'+norm(nombre).slice(0,40);
    var q=(m.cat||'').split('||'),id=uid(),folio='M-'+Date.now();S.busy=true;render();
    var up=m.file?sb.storage.from('comprobantes').upload(S.id+'/'+id+'/'+Date.now()+'_'+String(m.file.name||'archivo').replace(/[^A-Za-z0-9._-]/g,'_'),m.file).then(function(r){if(r.error)throw r.error;return r.data&&r.data.path;}):Promise.resolve(null);
    up.then(function(path){
      var fac={id:id,cliente_id:S.id,tipo_doc:0,folio:folio,rut_proveedor:rut,razon_social:nombre,fecha_docto:m.fecha,monto_exento:0,monto_neto:monto,iva_recuperable:0,monto_total:monto,categoria:q[0]||null,familia:q[1]||null,estado_pago:'pagada',monto_pagado:monto,fecha_ultimo_pago:m.fecha,num_cuotas:1,origen:m.sf?'sin_factura':'manual',notas:m.nota||null};
      return sb.from('facturas_compra').insert(fac).then(function(r){if(r.error)throw r.error;return sb.from('facturas_cuotas').insert({factura_id:id,cliente_id:S.id,numero:1,monto:monto,pagada:true,fecha_pago:m.fecha,metodo_pago:m.medio,referencia:m.medio=='Cheque'?m.chq.trim():null,banco:S.cli.banco_pago||null,comprobante_path:path,registrado_por:'admin'});}).then(function(r){if(r.error)throw r.error;});
    }).then(function(){S.man={fecha:hoy(),prov:'',monto:'',cat:'',medio:'',chq:'',file:null,nota:'',sf:false};return cargarAux();}).then(function(){S.busy=false;msg('Gasto guardado.');}).catch(function(e){S.busy=false;msg('No se pudo guardar: '+(e.message||e),false);});
  }
  function leerHist(file){
    if(!window.XLSX){msg('No se pudo cargar el lector de Excel. Recarga la página.',false);return;}
    S.prog='';S.hist=null;msg('Leyendo planilla…');
    file.arrayBuffer().then(function(buf){
      var X=window.XLSX,pre=X.read(buf,{type:'array',bookSheets:true}),name=pre.SheetNames.filter(function(n){return norm(n)=='BASE DATOS';})[0]||pre.SheetNames[0];
      var wb=X.read(buf,{type:'array',sheets:name,cellDates:false}),ws=wb.Sheets[name];if(!ws)throw new Error('No encuentro la hoja "Base Datos".');
      var rg=X.utils.decode_range(ws['!ref']);rg.e.c=Math.min(rg.e.c,25);
      var rows=X.utils.sheet_to_json(ws,{header:1,raw:true,range:rg,blankrows:false});
      var dn=pre.SheetNames.filter(function(n){return norm(n)=='DATOS';})[0],datos=null;
      if(dn){var wd=X.read(buf,{type:'array',sheets:dn}),wsd=wd.Sheets[dn];if(wsd){var rd=X.utils.decode_range(wsd['!ref']);rd.e.c=Math.min(rd.e.c,6);datos=X.utils.sheet_to_json(wsd,{header:1,raw:true,range:rd,blankrows:false});}}
      S.hist=parseHist(rows,{year:2026,cliente_id:S.id,datos:datos});S.histNombre=file.name;S.msg=null;render();
    }).catch(function(e){S.hist=null;msg(e.message||String(e),false);});
  }
  function completarReglas(idc,P,prog){
    prog=prog||function(){};prog('Completando categorías de proveedores…');
    return Promise.all([
      pag(function(){return sb.from('facturas_compra').select('rut_proveedor,razon_social,categoria').eq('cliente_id',idc);}),
      pag(function(){return sb.from('proveedores_cuadratura').select('id,rut_proveedor,nombre,categoria,familia').eq('cliente_id',idc);})
    ]).then(function(r){
      var provs={},R={};r[0].forEach(function(f){if(!provs[f.rut_proveedor])provs[f.rut_proveedor]=f.razon_social;});r[1].forEach(function(x){R[x.rut_proveedor]=x;});
      var ops=[],cont={act:0,nuevas:0,fact:0};
      Object.keys(provs).forEach(function(rut){
        var m=P.mapRut[rut]||P.mapNom[norm(provs[rut])]||(R[rut]&&P.mapNom[norm(R[rut].nombre)]);if(!m)return;
        if(R[rut]){if(!R[rut].categoria){cont.act++;ops.push(function(){return sb.from('proveedores_cuadratura').update({categoria:m.categoria,familia:m.familia||null}).eq('id',R[rut].id);});}}
        else{cont.nuevas++;ops.push(function(){return sb.from('proveedores_cuadratura').insert({cliente_id:idc,rut_proveedor:rut,nombre:provs[rut],categoria:m.categoria,familia:m.familia||null});});}
        var usa=R[rut]&&R[rut].categoria?{categoria:R[rut].categoria,familia:R[rut].familia}:m;
        ops.push(function(){return sb.from('facturas_compra').update({categoria:usa.categoria,familia:usa.familia||null}).eq('cliente_id',idc).eq('rut_proveedor',rut).is('categoria',null);});
      });
      var ps=Promise.resolve(),n=0;ops.forEach(function(op){ps=ps.then(function(){n++;if(n%10==0)prog('Completando categorías de proveedores: '+n+' de '+ops.length);return op();}).then(function(x){if(x&&x.error)throw x.error;});});
      return ps.then(function(){return cont;});
    });
  }
  function importarHist(){
    var P=S.hist,idc=S.id;S.busy=true;S.prog='Revisando lo que ya existe…';render();
    function lote(arr,n,fn){var ps=Promise.resolve();for(var i=0;i<arr.length;i+=n)(function(ch,k){ps=ps.then(function(){return fn(ch);}).then(function(r){if(r&&r.error)throw r.error;});})(arr.slice(i,i+n),i);return ps;}
    function prog(t){S.prog=t;var e=root.querySelector('.note[style*="margin-top:8px"]');if(e)e.textContent=t;}
    Promise.all([
      pag(function(){return sb.from('facturas_compra').select('id,rut_proveedor,tipo_doc,folio,categoria,familia,vencimiento').eq('cliente_id',idc);}),
      pag(function(){return sb.from('facturas_cuotas').select('factura_id').eq('cliente_id',idc);}),
      pag(function(){return sb.from('proveedores_cuadratura').select('id,rut_proveedor,categoria').eq('cliente_id',idc);})
    ]).then(function(r){
      var ex={};r[0].forEach(function(f){ex[f.rut_proveedor+'|'+f.tipo_doc+'|'+f.folio]=f;});
      var conC={};r[1].forEach(function(c){conC[c.factura_id]=1;});var tieneR={},vacias={};r[2].forEach(function(p){tieneR[p.rut_proveedor]=1;if(!p.categoria)vacias[p.rut_proveedor]=p.id;});
      var nuevas=[],cuotas=[],parches=[],ya=0;
      P.docs.forEach(function(d){var e=ex[d.key];
        if(!e){d.fac.cliente_id=idc;nuevas.push(d.fac);d.cuotas.forEach(function(c){cuotas.push(Object.assign({factura_id:d.fac.id,cliente_id:idc,banco:c.pagada?(S.cli.banco_pago||null):null,registrado_por:'historial'},c));});}
        else{ya++;var p={},tieneCuotas=!!conC[e.id];if(!e.categoria&&d.fac.categoria){p.categoria=d.fac.categoria;p.familia=d.fac.familia;}if(d.fac.tipo_gasto)p.tipo_gasto=d.fac.tipo_gasto;
          if(!tieneCuotas&&d.cuotas.length){['monto_pagado','estado_pago','fecha_ultimo_pago','num_cuotas'].forEach(function(k){p[k]=d.fac[k];});if(!e.vencimiento&&d.fac.vencimiento){p.vencimiento=d.fac.vencimiento;p.vencimiento_confirmado=true;}d.cuotas.forEach(function(c){cuotas.push(Object.assign({factura_id:e.id,cliente_id:idc,banco:c.pagada?(S.cli.banco_pago||null):null,registrado_por:'historial'},c));});}
          if(Object.keys(p).length)parches.push([e.id,p]);}
      });
      var guias=P.guias.map(function(g){return Object.assign({},g,{cliente_id:idc});});
      return Promise.resolve()
       .then(function(){var done=0;return lote(nuevas,150,function(ch){done+=ch.length;prog('Facturas: '+done+' de '+nuevas.length);return sb.from('facturas_compra').insert(ch);});})
       .then(function(){var done=0;return lote(cuotas,300,function(ch){done+=ch.length;prog('Pagos: '+done+' de '+cuotas.length);return sb.from('facturas_cuotas').insert(ch);});})
       .then(function(){return lote(guias,200,function(ch){prog('Guías de despacho…');return sb.from('guias_despacho').upsert(ch,{onConflict:'cliente_id,proveedor,folio'});});})
       .then(function(){var ps=Promise.resolve(),n=0;parches.forEach(function(x){ps=ps.then(function(){n++;prog('Actualizando facturas del SII: '+n+' de '+parches.length);return sb.from('facturas_compra').update(x[1]).eq('id',x[0]);}).then(function(r){if(r&&r.error)throw r.error;});});return ps;})
       .then(function(){return completarReglas(idc,P,prog);})
       .then(function(){return sb.from('sync_sii_log').insert({cliente_id:idc,periodo:'historial 2026',filas_leidas:P.stats.filas,nuevas:nuevas.length,actualizadas:parches.length});})
       .then(function(){S.busy=false;S.hist=null;S.prog='';msg('Historial importado: '+nuevas.length+' documentos nuevos, '+cuotas.length+' pagos, '+guias.length+' guías. '+ya+' ya existían desde el SII.');});
    }).catch(function(e){S.busy=false;S.prog='';msg('No se pudo importar: '+(e.message||e)+' ¿Ejecutaste el SQL de historial?',false);});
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
    if(t.dataset.c=='cli'){S.id=t.value||null;S.cli=S.clientes.filter(function(c){return c.id==S.id;})[0]||null;S.docs=null;S.hist=null;S.msg=null;render();cargarAux().then(render).catch(function(){});}
    else if(t.dataset.c=='man_fecha')S.man.fecha=t.value;else if(t.dataset.c=='man_prov')S.man.prov=t.value;else if(t.dataset.c=='man_monto')S.man.monto=t.value;else if(t.dataset.c=='man_nota')S.man.nota=t.value;else if(t.dataset.c=='man_cat')S.man.cat=t.value;else if(t.dataset.c=='man_medio'){S.man.medio=t.value;var ce=document.querySelector('[data-chq="man"]');if(ce)ce.style.display=t.value=='Cheque'?'':'none';}else if(t.dataset.c=='man_chq')S.man.chq=t.value;else if(t.dataset.c=='man_sf')S.man.sf=t.checked;else if(t.dataset.c=='man_file')S.man.file=t.files&&t.files[0]||null;
    else if(t.id=='cu-file'&&t.files[0])cargarDocs(t.files[0]);
    else if(t.id=='cu-hist'&&t.files[0])leerHist(t.files[0]);});
  root.addEventListener('input',function(e){var c=e.target.dataset&&e.target.dataset.c;if(c=='man_prov')S.man.prov=e.target.value;else if(c=='man_monto')S.man.monto=e.target.value;else if(c=='man_nota')S.man.nota=e.target.value;});
  root.addEventListener('click',function(e){var t=e.target.closest('[data-a]');if(!t)return;var a=t.dataset.a;
    if(a=='cfg'){var act=document.getElementById('cu-act').checked,bk=document.getElementById('cu-banco').value||null;sb.from('clientes').update({cuadratura_activa:act,banco_pago:bk}).eq('id',S.id).then(function(r){if(r.error)throw r.error;S.cli.cuadratura_activa=act;S.cli.banco_pago=bk;msg('Configuración guardada.');}).catch(function(er){msg('No se pudo guardar: '+(er.message||er)+' ¿Ejecutaste los SQL de Pagos de factura?',false);});}
    else if(a=='mansave'){guardarManualAdmin();}
    else if(a=='compreg'){S.busy=true;S.prog='Revisando…';render();completarReglas(S.id,S.hist,function(t){S.prog=t;var e=root.querySelector('.note[style*="margin-top:8px"]');if(e)e.textContent=t;}).then(function(c){S.busy=false;S.prog='';msg('Categorías completadas: '+c.act+' proveedores actualizados, '+c.nuevas+' reglas nuevas.');}).catch(function(e){S.busy=false;S.prog='';msg('No se pudo completar: '+(e.message||e),false);});}
    else if(a=='imphist')importarHist();else if(a=='deshist'){S.hist=null;render();}
    else if(a=='cargar')cargarAlPortal();else if(a=='descartar'){S.docs=null;render();}
    else if(a=='enviada'||a=='noenc'){sb.from('solicitudes_pdf').update({estado:a=='enviada'?'enviada':'no_encontrada',atendido:new Date().toISOString()}).eq('id',t.dataset.id).then(function(){return cargarSol();}).then(render);}});
  render();
  cargarClientes().then(cargarSol).then(render).catch(function(e){msg('No se pudo cargar: '+(e.message||e)+' ¿Ejecutaste los SQL de Pagos de factura?',false);});
  return {};
}

window.CUAD={mountCliente:mountCliente,mountAdmin:mountAdmin,_parseRCV:parseRCV,_parseHist:parseHist};
})();
