import { useEffect, useMemo, useRef, useState } from "react";
import { Html5Qrcode } from "html5-qrcode";
import {
  Activity, Archive, Barcode, Bell, Boxes, Check, ChevronDown, CircleDollarSign,
  ClipboardList, CreditCard, FileText, LayoutDashboard, LogOut, Menu, Package,
  Plus, Printer, Search, Settings, ShieldCheck, ShoppingCart, Smartphone,
  Trash2, TrendingUp, UserRound, Users, Wallet, X
} from "lucide-react";
import { createClient, SupabaseClient } from "@supabase/supabase-js";

type Product = { id:string; barcode:string; name:string; category:string; cost:number; price:number; stock:number };
type Employee = { id:string; barcode:string; name:string; role:string };
type CartItem = { product:Product; qty:number };
type Sale = { id:string; date:string; total:number; payment:string; operator:string; items:CartItem[] };

const money = (v:number) => v.toLocaleString("pt-BR",{style:"currency",currency:"BRL"});
const initialProducts:Product[] = [
  {id:"p1",barcode:"7891000315507",name:"Arroz Tipo 1 5kg",category:"Mercearia",cost:20,price:25.9,stock:42},
  {id:"p2",barcode:"7896006711122",name:"Feijão Carioca 1kg",category:"Mercearia",cost:6.2,price:8.49,stock:65},
  {id:"p3",barcode:"7891910000197",name:"Açúcar Refinado 1kg",category:"Mercearia",cost:3.8,price:5.49,stock:80},
  {id:"p4",barcode:"7891025100018",name:"Leite Integral 1L",category:"Laticínios",cost:4.1,price:5.39,stock:90}
];
const initialEmployees:Employee[] = [
  {id:"e1",barcode:"10001",name:"Danilo Fernandes",role:"Operador de caixa"},
  {id:"e2",barcode:"10002",name:"Juliano Sampaio",role:"Fiscal"}
];
const read = <T,>(key:string,fallback:T):T => {
  try { const v=localStorage.getItem(key); return v?JSON.parse(v) as T:fallback; } catch { return fallback; }
};
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;
const supabase:SupabaseClient|null = supabaseUrl && supabaseKey ? createClient(supabaseUrl,supabaseKey) : null;

export default function App() {
  const [products,setProducts] = useState<Product[]>(()=>read("baratin_products",initialProducts));
  const [employees,setEmployees] = useState<Employee[]>(()=>read("baratin_employees",initialEmployees));
  const [sales,setSales] = useState<Sale[]>(()=>read("baratin_sales",[]));
  const [session,setSession] = useState<{name:string;role:string}|null>(null);
  const [page,setPage] = useState("dashboard");
  const [sidebar,setSidebar] = useState(false);
  const [search,setSearch] = useState("");
  const [cart,setCart] = useState<CartItem[]>([]);
  const [scanValue,setScanValue] = useState("");
  const [payment,setPayment] = useState("Dinheiro");
  const [notice,setNotice] = useState("");
  const [fiscalCode,setFiscalCode] = useState("");
  const [loginError,setLoginError] = useState("");
  const [modal,setModal] = useState<"product"|"employee"|"scanner"|"confirm"|"">("");
  const [form,setForm] = useState({barcode:"",name:"",category:"Mercearia",cost:"",price:"",stock:""});
  const [employeeForm,setEmployeeForm] = useState({barcode:"",name:"",role:"Operador de caixa"});
  const [displayMode,setDisplayMode] = useState(false);
  const scannerRef = useRef<Html5Qrcode|null>(null);
  const total = cart.reduce((s,i)=>s+i.product.price*i.qty,0);
  const profit = sales.reduce((s,v)=>s+v.items.reduce((a,i)=>a+(i.product.price-i.product.cost)*i.qty,0),0);
  const todaySales = sales.filter(s=>new Date(s.date).toDateString()===new Date().toDateString());
  const filteredProducts = products.filter(p=>(p.name+" "+p.barcode).toLowerCase().includes(search.toLowerCase()));

  useEffect(()=>{localStorage.setItem("baratin_products",JSON.stringify(products));},[products]);
  useEffect(()=>{localStorage.setItem("baratin_employees",JSON.stringify(employees));},[employees]);
  useEffect(()=>{localStorage.setItem("baratin_sales",JSON.stringify(sales));},[sales]);
  useEffect(()=>{const q=new URLSearchParams(location.search);if(q.get("display")==="1")setDisplayMode(true);},[]);
  useEffect(()=>{const onKey=(e:KeyboardEvent)=>{if(!session||displayMode||modal)return;
    if(e.key==="F1"){e.preventDefault();setPage("pos");}
    if(e.key==="F5"){e.preventDefault();document.getElementById("payment-select")?.focus();}
    if(e.key==="F6"){e.preventDefault();finishSale();}
    if(e.key==="Escape"){setModal("");}
  };window.addEventListener("keydown",onKey);return()=>window.removeEventListener("keydown",onKey);});

  function notify(msg:string){setNotice(msg);window.setTimeout(()=>setNotice(""),3200);}
  function loginFiscal(){
    // Demo local: troque por autenticação no servidor antes de usar em operação real.
    if(fiscalCode.trim()==="123456"){setSession({name:"Juliano Sampaio",role:"Fiscal"});setLoginError("");}
    else setLoginError("Código não reconhecido. Confira e tente novamente.");
  }
  function loginEmployee(code:string){
    const emp=employees.find(e=>e.barcode===code.trim());
    if(emp){setSession({name:emp.name,role:emp.role});setPage("pos");setLoginError("");}
    else setLoginError("Cartão/código de funcionário não cadastrado.");
  }
  function addBarcode(code:string){
    const p=products.find(x=>x.barcode===code.trim());
    if(!p){notify("Produto não cadastrado. Faça o cadastro no painel fiscal.");return;}
    setCart(old=>{const found=old.find(x=>x.product.id===p.id);return found?old.map(x=>x.product.id===p.id?{...x,qty:x.qty+1}:x):[...old,{product:p,qty:1}];});
    setScanValue("");notify(`${p.name} adicionado ao caixa`);
  }
  function changeQty(id:string,delta:number){setCart(old=>old.map(i=>i.product.id===id?{...i,qty:i.qty+delta}:i).filter(i=>i.qty>0));}
  function finishSale(){
    if(!cart.length){notify("Adicione produtos antes de finalizar.");return;}
    const sale:Sale={id:`V${Date.now()}`,date:new Date().toISOString(),total,payment,operator:session?.name||"Operador",items:cart};
    setSales(old=>[sale,...old]);
    setProducts(old=>old.map(p=>({...p,stock:p.stock-(cart.find(i=>i.product.id===p.id)?.qty||0)})));
    setCart([]);notify("Venda registrada com sucesso.");setPage("pos");
  }
  function saveProduct(){
    if(!form.barcode||!form.name||!form.price){notify("Preencha código, nome e preço.");return;}
    if(products.some(p=>p.barcode===form.barcode)){notify("Esse código de barras já está cadastrado.");return;}
    setProducts(old=>[{id:crypto.randomUUID(),barcode:form.barcode,name:form.name,category:form.category,cost:Number(form.cost)||0,price:Number(form.price),stock:Number(form.stock)||0},...old]);
    setForm({barcode:"",name:"",category:"Mercearia",cost:"",price:"",stock:""});setModal("");notify("Produto cadastrado.");
  }
  function saveEmployee(){
    if(!employeeForm.barcode||!employeeForm.name){notify("Informe o código e o nome.");return;}
    if(employees.some(e=>e.barcode===employeeForm.barcode)){notify("Código já utilizado.");return;}
    setEmployees(old=>[...old,{id:crypto.randomUUID(),...employeeForm}]);setEmployeeForm({barcode:"",name:"",role:"Operador de caixa"});setModal("");notify("Funcionário cadastrado.");
  }
  async function startScanner(target:"product"|"employee"|"checkout"|"login"){
    setModal("scanner");
    window.setTimeout(async()=>{
      try{
        const scanner=new Html5Qrcode("baratin-reader");scannerRef.current=scanner;
        await scanner.start({facingMode:"environment"},{fps:10,qrbox:{width:260,height:150}},(decoded)=>{
          scanner.stop().catch(()=>{});scannerRef.current=null;setModal("");
          if(target==="product")setForm(f=>({...f,barcode:decoded}));
          else if(target==="employee")setEmployeeForm(f=>({...f,barcode:decoded}));
          else addBarcode(decoded);
        },()=>{});
      }catch{notify("Não foi possível abrir a câmera. Verifique a permissão do navegador.");setModal("");}
    },180);
  }
  function closeScanner(){scannerRef.current?.stop().catch(()=>{});scannerRef.current=null;setModal("");}
  const nav=[
    {id:"dashboard",label:"Visão geral",icon:LayoutDashboard,roles:["Fiscal"]},
    {id:"pos",label:"Frente de caixa",icon:ShoppingCart,roles:["Fiscal","Operador de caixa"]},
    {id:"products",label:"Produtos e estoque",icon:Package,roles:["Fiscal"]},
    {id:"employees",label:"Funcionários",icon:Users,roles:["Fiscal"]},
    {id:"sales",label:"Vendas",icon:ClipboardList,roles:["Fiscal"]},
    {id:"finance",label:"Financeiro",icon:Wallet,roles:["Fiscal"]},
    {id:"fiscal",label:"Notas fiscais",icon:FileText,roles:["Fiscal"]},
    {id:"settings",label:"Configurações",icon:Settings,roles:["Fiscal"]}
  ];
  const visibleNav=nav.filter(n=>session&&n.roles.includes(session.role));
  if(displayMode)return <CustomerDisplay cart={cart} total={total}/>;
  if(!session)return <main className="login-shell"><div className="login-card"><div className="brand-mark"><span className="brand-icon"><ShoppingCart size={25}/></span><span>BARATIN<small>GESTÃO DE SUPERMERCADO</small></span></div><div className="login-art"><div className="art-orbit"><Boxes size={52}/></div><h1>Seu mercado,<br/><em>sob controle.</em></h1><p>Uma operação simples, organizada e inteligente.</p><div className="login-pills"><span><ShieldCheck size={14}/> Acesso protegido</span><span><Activity size={14}/> Caixa integrado</span></div></div><div className="login-form"><span className="eyebrow">ÁREA DE ACESSO</span><h2>Entrar no sistema</h2><p>Apresente o código do fiscal para liberar o sistema. Funcionários cadastrados podem entrar com seu próprio código de barras.</p><label>Código do fiscal</label><input autoFocus type="password" inputMode="numeric" value={fiscalCode} onChange={e=>setFiscalCode(e.target.value)} onKeyDown={e=>e.key==="Enter"&&loginFiscal()} placeholder="Digite o código de acesso"/><button className="btn primary full" onClick={loginFiscal}>Acessar sistema <ChevronDown size={17}/></button><div className="or"><span>OU ACESSO DO FUNCIONÁRIO</span></div><button className="btn outline full" onClick={()=>setModal("confirm")}><Barcode size={18}/> Ler cartão / código de barras</button>{loginError&&<div className="error">{loginError}</div>}<div className="login-foot"><ShieldCheck size={15}/> Acesso de demonstração — configure autenticação segura antes de usar com dados reais.</div></div></div>{modal==="confirm"&&<Modal title="Acesso do funcionário" onClose={()=>setModal("")}><p className="muted">Digite o código do cartão ou use a câmera do celular.</p><input autoFocus placeholder="Código de barras do funcionário" onKeyDown={e=>{if(e.key==="Enter")loginEmployee((e.target as HTMLInputElement).value)}}/><button className="btn primary full" onClick={()=>{const el=document.querySelector<HTMLInputElement>(".modal input");if(el)loginEmployee(el.value)}}>Entrar como funcionário</button><button className="btn outline full" onClick={()=>startScanner("login")}><Barcode size={17}/> Ler com câmera</button></Modal>}</main>;

  return <div className="app-shell">
    <aside className={`sidebar ${sidebar?"show":""}`}><div className="side-brand"><span className="brand-icon"><ShoppingCart size={22}/></span><span>BARATIN<small>SUPERMERCADO</small></span><button className="mobile-close" onClick={()=>setSidebar(false)}><X/></button></div><div className="store-label">MENU PRINCIPAL</div><nav>{visibleNav.map(n=><button key={n.id} className={page===n.id?"nav-item active":"nav-item"} onClick={()=>{setPage(n.id);setSidebar(false);}}><n.icon size={18}/>{n.label}{page===n.id&&<span className="nav-dot"/>}</button>)}</nav><div className="sidebar-bottom"><div className="secure-card"><ShieldCheck size={18}/><div><b>Sessão protegida</b><small>Operação registrada</small></div></div><button className="nav-item logout" onClick={()=>{setSession(null);setCart([]);setFiscalCode("");}}><LogOut size={18}/> Sair do sistema</button></div></aside>
    <main className="main-area"><header className="topbar"><button className="hamburger" onClick={()=>setSidebar(!sidebar)}><Menu/></button><div className="breadcrumb">BARATIN <span>/</span> {nav.find(n=>n.id===page)?.label||"Painel"}</div><div className="top-actions"><button className="icon-btn" title="Notificações"><Bell size={18}/></button><div className="user-chip"><div className="avatar">{session.name.split(" ").map(x=>x[0]).slice(0,2).join("")}</div><div><b>{session.name}</b><small>{session.role}</small></div></div></div></header>
    <div className="content">
      {page==="dashboard"&&<><PageHeading eyebrow="RESUMO DA OPERAÇÃO" title="Visão geral" desc="Acompanhe o desempenho do seu supermercado." action={<button className="btn primary" onClick={()=>setPage("pos")}><ShoppingCart size={17}/> Abrir caixa</button>}/><div className="stats-grid"><Stat icon={<CircleDollarSign/>} label="Vendas hoje" value={money(todaySales.reduce((s,v)=>s+v.total,0))} hint={`${todaySales.length} vendas registradas`} tone="green"/><Stat icon={<TrendingUp/>} label="Lucro bruto estimado" value={money(profit)} hint="Com base no custo cadastrado" tone="blue"/><Stat icon={<Package/>} label="Produtos cadastrados" value={String(products.length)} hint={`${products.filter(p=>p.stock<=5).length} com estoque baixo`} tone="purple"/><Stat icon={<Users/>} label="Funcionários" value={String(employees.length)} hint="Cadastros ativos" tone="orange"/></div><div className="dashboard-grid"><section className="panel"><div className="panel-head"><div><h3>Atividade recente</h3><p>Últimas vendas registradas</p></div><button className="text-btn" onClick={()=>setPage("sales")}>Ver todas</button></div>{sales.slice(0,5).length?sales.slice(0,5).map(s=><div className="activity-row" key={s.id}><div className="activity-icon"><ShoppingCart size={17}/></div><div className="activity-info"><b>Venda {s.id}</b><small>{s.operator} · {new Date(s.date).toLocaleString("pt-BR")}</small></div><strong>{money(s.total)}</strong></div>):<Empty text="Nenhuma venda registrada ainda."/>}</section><section className="panel"><div className="panel-head"><div><h3>Atenção ao estoque</h3><p>Produtos com 5 unidades ou menos</p></div><Boxes size={19}/></div>{products.filter(p=>p.stock<=5).length?products.filter(p=>p.stock<=5).map(p=><div className="stock-row" key={p.id}><div><b>{p.name}</b><small>{p.barcode}</small></div><span className="stock-low">{p.stock} un.</span></div>):<Empty text="Nenhum produto com estoque crítico."/>}</section></div><section className="quick-actions"><h3>Acesso rápido</h3><div className="quick-grid"><Quick icon={<Barcode/>} title="Cadastrar produto" desc="Use o leitor para capturar o código" onClick={()=>{setModal("product");}}/><Quick icon={<UserRound/>} title="Cadastrar funcionário" desc="Crie cartões com código de barras" onClick={()=>setModal("employee")}/><Quick icon={<Wallet/>} title="Fechar caixa" desc="Confira as vendas do expediente" onClick={()=>setPage("finance")}/></div></section></>}
      {page==="pos"&&<><PageHeading eyebrow="PONTO DE VENDA" title="Frente de caixa" desc={`Operador: ${session.name}. Leia o código de barras para adicionar produtos.`} action={<a className="btn outline link-btn" href="?display=1" target="_blank"><Smartphone size={17}/> Abrir tela do cliente</a>}/><div className="pos-layout"><section className="panel pos-products"><div className="panel-head"><div><h3>Adicionar produtos</h3><p>Leitor conectado ou digitação manual</p></div><span className="live-pill"><i/> CAIXA ATIVO</span></div><div className="scan-box"><Barcode size={23}/><input autoFocus value={scanValue} onChange={e=>setScanValue(e.target.value)} onKeyDown={e=>e.key==="Enter"&&addBarcode(scanValue)} placeholder="Leia ou digite o código de barras..."/><button className="btn primary" onClick={()=>addBarcode(scanValue)}>Adicionar</button><button className="scan-camera" title="Usar câmera" onClick={()=>startScanner("checkout")}><Smartphone/></button></div><div className="scan-tip">Dica: conecte um leitor USB ou use a câmera do celular. Pressione Enter após digitar.</div><div className="cart-title"><b>Itens da compra</b><span>{cart.reduce((s,i)=>s+i.qty,0)} itens</span></div>{cart.length?cart.map(i=><div className="cart-row" key={i.product.id}><div className="product-thumb"><Package size={19}/></div><div className="cart-desc"><b>{i.product.name}</b><small>{i.product.barcode} · {money(i.product.price)} / un.</small></div><div className="qty-control"><button onClick={()=>changeQty(i.product.id,-1)}>−</button><b>{i.qty}</b><button onClick={()=>changeQty(i.product.id,1)}>+</button></div><strong>{money(i.product.price*i.qty)}</strong><button className="remove-btn" onClick={()=>setCart(c=>c.filter(x=>x.product.id!==i.product.id))}><Trash2 size={16}/></button></div>):<Empty text="Aguardando leitura do primeiro produto."/>}</section><section className="panel checkout-panel"><div className="panel-head"><div><h3>Resumo da compra</h3><p>Conferência e pagamento</p></div><Wallet size={20}/></div><div className="total-label">TOTAL A PAGAR</div><div className="total-value">{money(total)}</div><div className="checkout-line"><span>Quantidade de itens</span><b>{cart.reduce((s,i)=>s+i.qty,0)}</b></div><div className="checkout-line"><span>Descontos</span><b>{money(0)}</b></div><label className="field-label" htmlFor="payment-select">Forma de pagamento</label><select id="payment-select" value={payment} onChange={e=>setPayment(e.target.value)}>{["Dinheiro","PIX","Cartão de débito","Cartão de crédito","Vale-alimentação","Pagamento misto"].map(x=><option>{x}</option>)}</select><button className="btn primary full finish-btn" disabled={!cart.length} onClick={finishSale}><Check size={18}/> Finalizar venda · F6</button><button className="btn outline full" onClick={()=>setCart([])} disabled={!cart.length}>Cancelar itens da venda</button><div className="checkout-note"><ShieldCheck size={15}/> Venda registrada no histórico local deste navegador.</div></section></div></>}
      {page==="products"&&<><PageHeading eyebrow="CATÁLOGO E INVENTÁRIO" title="Produtos e estoque" desc="Cadastre produtos manualmente ou capture o código com a câmera." action={<button className="btn primary" onClick={()=>setModal("product")}><Plus size={17}/> Novo produto</button>}/><div className="panel"><div className="table-tools"><div className="search-box"><Search size={17}/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Buscar por nome ou código..."/></div><span className="muted">{products.length} produtos</span></div><div className="table-wrap"><table><thead><tr><th>PRODUTO</th><th>CÓDIGO DE BARRAS</th><th>CUSTO</th><th>PREÇO</th><th>ESTOQUE</th><th></th></tr></thead><tbody>{filteredProducts.map(p=><tr key={p.id}><td><b>{p.name}</b><small className="table-sub">{p.category}</small></td><td className="mono">{p.barcode}</td><td>{money(p.cost)}</td><td><b>{money(p.price)}</b></td><td><span className={p.stock<=5?"stock-low":"stock-ok"}>{p.stock} un.</span></td><td><button className="remove-btn" onClick={()=>setProducts(old=>old.filter(x=>x.id!==p.id))}><Trash2 size={16}/></button></td></tr>)}</tbody></table></div>{!filteredProducts.length&&<Empty text="Nenhum produto encontrado."/>}</div></>}
      {page==="employees"&&<><PageHeading eyebrow="EQUIPE E PERMISSÕES" title="Funcionários" desc="Cadastre colaboradores e associe um cartão ou código de barras para acesso." action={<button className="btn primary" onClick={()=>setModal("employee")}><Plus size={17}/> Novo funcionário</button>}/><div className="employee-grid">{employees.map(e=><div className="panel employee-card" key={e.id}><div className="employee-avatar"><UserRound/></div><div className="employee-details"><b>{e.name}</b><small>{e.role}</small></div><div className="barcode-label"><Barcode size={18}/><span>{e.barcode}</span></div><button className="remove-btn" onClick={()=>setEmployees(old=>old.filter(x=>x.id!==e.id))}><Trash2 size={16}/></button></div>)}</div><div className="info-banner"><ShieldCheck/><div><b>Como funciona o cartão do funcionário?</b><p>Cadastre o código de barras do crachá. Na tela de login, o funcionário poderá digitar o código ou usar a câmera do celular para entrar. O acesso é associado ao perfil cadastrado.</p></div></div></>}
      {page==="sales"&&<><PageHeading eyebrow="HISTÓRICO" title="Vendas realizadas" desc="Consulte operações registradas neste dispositivo."/><div className="panel"><div className="table-wrap"><table><thead><tr><th>Nº DA VENDA</th><th>DATA E HORA</th><th>OPERADOR</th><th>PAGAMENTO</th><th>TOTAL</th></tr></thead><tbody>{sales.map(s=><tr key={s.id}><td className="mono">{s.id}</td><td>{new Date(s.date).toLocaleString("pt-BR")}</td><td>{s.operator}</td><td>{s.payment}</td><td><b>{money(s.total)}</b></td></tr>)}</tbody></table></div>{!sales.length&&<Empty text="As vendas aparecerão aqui após a primeira finalização."/>}</div></>}
      {page==="finance"&&<><PageHeading eyebrow="CONTROLE FINANCEIRO" title="Financeiro e caixa" desc="Indicadores calculados a partir das vendas registradas."/><div className="stats-grid"><Stat icon={<CircleDollarSign/>} label="Faturamento acumulado" value={money(sales.reduce((s,v)=>s+v.total,0))} hint="Vendas registradas" tone="green"/><Stat icon={<TrendingUp/>} label="Lucro bruto estimado" value={money(profit)} hint="Preço de venda menos custo" tone="blue"/><Stat icon={<CreditCard/>} label="Vendas registradas" value={String(sales.length)} hint="Histórico local" tone="purple"/><Stat icon={<Wallet/>} label="Ticket médio" value={money(sales.length?sales.reduce((s,v)=>s+v.total,0)/sales.length:0)} hint="Média por venda" tone="orange"/></div><div className="info-banner"><Activity/><div><b>Sobre impostos e lucro líquido</b><p>O lucro mostrado é bruto estimado. Para apurar lucro líquido, impostos, taxas de cartão, despesas e obrigações fiscais corretamente, configure o regime tributário e integre um serviço contábil/fiscal.</p></div></div></>}
      {page==="fiscal"&&<><PageHeading eyebrow="DOCUMENTOS FISCAIS" title="Notas fiscais" desc="Área preparada para integração com emissão fiscal oficial."/><div className="empty-state large"><div className="empty-icon"><FileText/></div><h3>Integração fiscal necessária</h3><p>Para emitir NFC-e/NF-e válidas, conecte um provedor fiscal, configure certificado digital e credenciamento estadual. Este protótipo não gera documentos fiscais oficiais.</p><span className="tag">Módulo preparado para integração</span></div></>}
      {page==="settings"&&<><PageHeading eyebrow="SISTEMA" title="Configurações" desc="Preferências e informações do ambiente BARATIN."/><div className="panel settings-panel"><div className="setting-row"><div><b>Nome do estabelecimento</b><small>Identificação do sistema</small></div><strong>BARATIN</strong></div><div className="setting-row"><div><b>Fiscal responsável</b><small>Administrador principal</small></div><strong>Juliano Sampaio</strong></div><div className="setting-row"><div><b>Operador cadastrado</b><small>Funcionário inicial</small></div><strong>Danilo Fernandes</strong></div><div className="setting-row"><div><b>Armazenamento</b><small>Modo atual do protótipo</small></div><span className="tag warning">Local neste navegador</span></div><div className="setting-row"><div><b>Banco de dados</b><small>Supabase configurável pelo arquivo .env</small></div><span className={supabase?"tag":"tag warning"}>{supabase?"Conectado":"Não configurado"}</span></div></div></>}
    </div></main>
    {notice&&<div className="toast"><Check size={17}/>{notice}</div>}
    {modal==="product"&&<Modal title="Cadastrar produto" onClose={()=>setModal("")}><p className="muted">Leia o código de barras com o celular ou preencha manualmente.</p><label>Código de barras</label><div className="input-with-action"><input value={form.barcode} onChange={e=>setForm({...form,barcode:e.target.value})} placeholder="EAN / código interno"/><button className="scan-camera" onClick={()=>startScanner("product")}><Barcode/></button></div><label>Nome do produto</label><input value={form.name} onChange={e=>setForm({...form,name:e.target.value})} placeholder="Ex.: Arroz tipo 1 5kg"/><label>Categoria</label><select value={form.category} onChange={e=>setForm({...form,category:e.target.value})}>{["Mercearia","Bebidas","Laticínios","Hortifruti","Limpeza","Higiene","Padaria","Outros"].map(x=><option>{x}</option>)}</select><div className="form-grid"><div><label>Preço de custo (R$)</label><input type="number" step="0.01" value={form.cost} onChange={e=>setForm({...form,cost:e.target.value})} placeholder="0,00"/></div><div><label>Preço de venda (R$)</label><input type="number" step="0.01" value={form.price} onChange={e=>setForm({...form,price:e.target.value})} placeholder="0,00"/></div><div><label>Estoque inicial</label><input type="number" value={form.stock} onChange={e=>setForm({...form,stock:e.target.value})} placeholder="0"/></div></div><button className="btn primary full" onClick={saveProduct}>Salvar produto</button></Modal>}
    {modal==="employee"&&<Modal title="Cadastrar funcionário" onClose={()=>setModal("")}><p className="muted">Associe um código de barras para que o colaborador possa entrar no sistema.</p><label>Código de barras / cartão</label><div className="input-with-action"><input value={employeeForm.barcode} onChange={e=>setEmployeeForm({...employeeForm,barcode:e.target.value})} placeholder="Leia ou digite o código"/><button className="scan-camera" onClick={()=>startScanner("employee")}><Barcode/></button></div><label>Nome completo</label><input value={employeeForm.name} onChange={e=>setEmployeeForm({...employeeForm,name:e.target.value})} placeholder="Nome do funcionário"/><label>Função</label><select value={employeeForm.role} onChange={e=>setEmployeeForm({...employeeForm,role:e.target.value})}><option>Operador de caixa</option><option>Fiscal</option><option>Estoquista</option></select><button className="btn primary full" onClick={saveEmployee}>Cadastrar funcionário</button></Modal>}
    {modal==="scanner"&&<Modal title="Leitor de código de barras" onClose={closeScanner}><p className="muted">Aponte a câmera traseira para o código de barras. Permita o acesso à câmera quando solicitado.</p><div id="baratin-reader" className="reader-box"/><button className="btn outline full" onClick={closeScanner}>Cancelar leitura</button></Modal>}
  </div>;
}

function CustomerDisplay({cart,total}:{cart:CartItem[];total:number}){
  return <div className="customer-screen"><div className="customer-top"><div className="brand-mark"><span className="brand-icon"><ShoppingCart/></span><span>BARATIN<small>SEJA BEM-VINDO</small></span></div><span className="customer-live"><i/> CAIXA EM ATENDIMENTO</span></div><div className="customer-body"><div className="customer-items"><span className="eyebrow">SUA COMPRA</span><h1>Acompanhe seus produtos</h1><div className="customer-table">{cart.length?cart.map(i=><div className="customer-item" key={i.product.id}><div><b>{i.product.name}</b><small>{i.qty} × {money(i.product.price)}</small></div><strong>{money(i.qty*i.product.price)}</strong></div>):<div className="customer-wait"><ShoppingCart size={46}/><h3>Olá! Vamos às compras?</h3><p>Os produtos aparecerão aqui conforme forem registrados no caixa.</p></div>}</div></div><aside className="customer-total"><span>TOTAL DA COMPRA</span><strong>{money(total)}</strong><div className="customer-divider"/><p>Obrigado por comprar no</p><h2>BARATIN<span>.</span></h2><small>Preço bom, compra inteligente.</small></aside></div><div className="customer-footer">BARATIN · SISTEMA DE FRENTE DE CAIXA</div></div>
}
function PageHeading({eyebrow,title,desc,action}:{eyebrow:string;title:string;desc:string;action?:React.ReactNode}){return <div className="page-heading"><div><span className="eyebrow">{eyebrow}</span><h1>{title}</h1><p>{desc}</p></div>{action}</div>}
function Stat({icon,label,value,hint,tone}:{icon:React.ReactNode;label:string;value:string;hint:string;tone:string}){return <div className="stat-card"><div className={`stat-icon ${tone}`}>{icon}</div><span>{label}</span><strong>{value}</strong><small>{hint}</small></div>}
function Quick({icon,title,desc,onClick}:{icon:React.ReactNode;title:string;desc:string;onClick:()=>void}){return <button className="quick-card" onClick={onClick}><div>{icon}</div><span><b>{title}</b><small>{desc}</small></span><Plus size={17}/></button>}
function Empty({text}:{text:string}){return <div className="empty-state"><div className="empty-icon"><Archive/></div><p>{text}</p></div>}
function Modal({title,onClose,children}:{title:string;onClose:()=>void;children:React.ReactNode}){return <div className="modal-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)onClose();}}><div className="modal"><div className="modal-head"><h2>{title}</h2><button className="icon-btn" onClick={onClose}><X/></button></div><div className="modal-body">{children}</div></div></div>}
