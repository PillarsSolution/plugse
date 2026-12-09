import os
B='/home/user/plugse-ds/project/components'
HEAD='''<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=Plus+Jakarta+Sans:wght@700;800&display=swap" rel="stylesheet">
<style>
html,body{margin:0;background:var(--surface)}
.stage{padding:24px;display:flex;flex-direction:column;gap:20px}
.row{display:flex;flex-wrap:wrap;align-items:center;gap:12px}
.cap{margin:0 0 -8px;font:600 12px/16px Inter,system-ui,sans-serif;letter-spacing:.08em;text-transform:uppercase;color:var(--ink-muted)}
%s
</style>
</head>
<body>
<div class="pl stage">
%s
</div>
</body>
</html>
'''
I={ # ícones de contorno 2px
'plus':'<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>',
'send':'<svg viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
'search':'<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="6"/><path d="m20 20-4.5-4.5"/></svg>',
'pin':'<svg viewBox="0 0 24 24"><path d="M12 21s-6-5.3-6-10a6 6 0 0 1 12 0c0 4.7-6 10-6 10z"/><circle cx="12" cy="11" r="2"/></svg>',
'more':'<svg viewBox="0 0 24 24"><circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/></svg>',
'chev':'<svg viewBox="0 0 24 24"><path d="m6 9 6 6 6-6"/></svg>',
'check':'<svg viewBox="0 0 24 24"><path d="m5 12 5 5 9-10"/></svg>',
}

I.update({
'loc':'<svg viewBox="0 0 24 24"><path d="M12 21s-6-5.3-6-10a6 6 0 0 1 12 0c0 4.7-6 10-6 10z"/><circle cx="12" cy="11" r="2"/></svg>',
'case':'<svg viewBox="0 0 24 24"><rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2"/></svg>',
'money':'<svg viewBox="0 0 24 24"><rect x="3" y="6" width="18" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/></svg>',
'clock':'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8"/><path d="M12 8v4l3 2"/></svg>',
'x':'<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg>',
'home':'<svg viewBox="0 0 24 24"><path d="M4 11 12 4l8 7v8a1 1 0 0 1-1 1h-5v-6h-4v6H5a1 1 0 0 1-1-1z"/></svg>',
'users':'<svg viewBox="0 0 24 24"><circle cx="9" cy="8" r="3.5"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7M21 20c0-2.6-1.6-4.8-4-5.6"/></svg>',
'cal':'<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>',
'chart':'<svg viewBox="0 0 24 24"><path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/></svg>',
'gear':'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1 7 17M17 7l2.1-2.1"/></svg>',
'waves':'<svg viewBox="0 0 24 24"><path d="M8 7a7 7 0 0 1 0 10M12 4a11 11 0 0 1 0 16"/><circle cx="5" cy="12" r="1.5"/></svg>',
})
def match(v,label=True):
    return f'<span class="pl-match"><span class="pl-match__bar"><span class="pl-match__fill" style="width:{v}%"></span></span><span class="pl-match__value">{v}%</span>'+('<span class="pl-match__label">compatível</span>' if label else '')+'</span>'
def cand(ini,name,meta,v,why=None,tags=(),compact=False,soft=False,actions=True,badge=None):
    av=f'<span class="pl-avatar{" pl-avatar--sm" if compact else ""}{" pl-avatar--soft" if soft else ""}">{ini}</span>'
    h=f'<article class="pl-cand{" pl-cand--compact" if compact else ""}"><div class="pl-cand__head">{av}<div class="pl-cand__who"><p class="pl-cand__name">{name}</p><p class="pl-cand__meta">{meta}</p></div>'
    if not compact: h+=f'<button class="pl-btn pl-btn--ghost pl-btn--sm pl-btn--icon" aria-label="Mais ações">{I["more"]}</button>'
    h+='</div>'
    if why: h+=f'<p class="pl-cand__why">{why}</p>'
    if tags: h+='<div class="pl-cand__tags">'+''.join(f'<span class="pl-tag">{t}</span>' for t in tags)+'</div>'
    h+=f'<div class="pl-cand__foot">{match(v, not compact)}'
    if badge: h+=badge
    if actions and not compact: h+=f'<div class="pl-cand__actions"><button class="pl-btn pl-btn--secondary pl-btn--sm">Ver perfil</button><button class="pl-btn pl-btn--primary pl-btn--sm">Avançar</button></div>'
    return h+'</div></article>'
P={}
P['Button']=('group="Ações" height=230 subtitle="Primário, secundário, fantasma e destrutivo"','',f'''
<p class="cap">Variações</p>
<div class="row">
<button class="pl-btn pl-btn--primary">{I['send']}Publicar vaga</button>
<button class="pl-btn pl-btn--secondary">Salvar rascunho</button>
<button class="pl-btn pl-btn--ghost">{I['plus']}Adicionar etapa</button>
<button class="pl-btn pl-btn--danger">Reprovar</button>
</div>
<p class="cap">Pequeno, só ícone e desativado</p>
<div class="row">
<button class="pl-btn pl-btn--primary pl-btn--sm">Avançar</button>
<button class="pl-btn pl-btn--secondary pl-btn--sm">Ver perfil</button>
<button class="pl-btn pl-btn--secondary pl-btn--icon" aria-label="Buscar">{I['search']}</button>
<button class="pl-btn pl-btn--primary" disabled>Publicar vaga</button>
</div>''')
P['Field']=('group="Formulários" height=250 subtitle="Texto, seleção, busca e erro"','.grid{display:grid;grid-template-columns:repeat(2,minmax(0,300px));gap:20px 24px}',f'''
<div class="grid">
<label class="pl-field"><span class="pl-field__label">Título da vaga</span><span class="pl-field__control"><input value="Atendente de loja"></span><span class="pl-field__hint">Use o nome que o candidato procuraria.</span></label>
<label class="pl-field"><span class="pl-field__label">Modelo de trabalho</span><span class="pl-field__control"><select><option>Presencial</option><option>Híbrido</option><option>Remoto</option></select>{I['chev']}</span></label>
<label class="pl-field"><span class="pl-field__label">Buscar candidatos</span><span class="pl-field__control">{I['search']}<input placeholder="Nome, cargo ou habilidade"></span></label>
<label class="pl-field pl-field--error"><span class="pl-field__label">Salário (R$)</span><span class="pl-field__control"><input value="1.2"></span><span class="pl-field__hint">Informe um valor mensal, por exemplo 2.400.</span></label>
</div>''')
P['Badge']=('group="Status" height=150 subtitle="Selos de etapa e tags de habilidade"','',f'''
<p class="cap">Selos</p>
<div class="row">
<span class="pl-badge pl-badge--brand"><span class="pl-badge__dot"></span>Nova candidatura</span>
<span class="pl-badge">Em triagem</span>
<span class="pl-badge pl-badge--navy">Entrevista marcada</span>
<span class="pl-badge pl-badge--success">{I['check'].replace('<svg','<svg width="12" height="12" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"')}Contratado</span>
<span class="pl-badge pl-badge--danger">Reprovado</span>
</div>
<p class="cap">Tags</p>
<div class="row"><span class="pl-tag">Atendimento</span><span class="pl-tag">Excel</span><span class="pl-tag">CNH B</span><span class="pl-tag">Disponível já</span></div>''')
P['Avatar']=('group="Identidade" height=110 subtitle="Iniciais ou foto, em três tamanhos"','',f'''
<div class="row">
<span class="pl-avatar pl-avatar--lg">AS</span>
<span class="pl-avatar">JM</span>
<span class="pl-avatar pl-avatar--soft">RC</span>
<span class="pl-avatar pl-avatar--sm">LP</span>
<span class="pl-avatar pl-avatar--sm pl-avatar--soft">TF</span>
</div>''')
P['MatchScore']=('group="Status" height=110 subtitle="Quanto o candidato combina com a vaga"','',f'''
<div class="row" style="gap:32px">{match(92)}{match(74)}{match(48)}{match(81,False)}</div>''')
P['CandidateCard']=('group="Recrutamento" height=330 subtitle="Completo e compacto"','.grid{display:grid;grid-template-columns:420px 248px;gap:24px;align-items:start}',
'<div class="grid">'+cand('AS','Ana Souza','Atendente de loja · Campinas, SP',92,'<b>Por que combina:</b> 3 anos em varejo, mora a 4 km da loja e pode começar já.',('Atendimento','Caixa','Disponível já'))+
'<div style="display:flex;flex-direction:column;gap:10px">'+cand('JM','João Martins','Auxiliar de estoque · Sumaré',81,compact=True)+cand('RC','Rita Campos','Atendente · Hortolândia',74,compact=True,soft=True)+'</div></div>')
cols=[('Triagem',12,[('AS','Ana Souza','Atendente · Campinas',92,False),('LP','Lucas Pereira','Atendente · Valinhos',77,True)]),
('Entrevista',4,[('JM','João Martins','Atendente · Sumaré',81,False)]),
('Teste prático',2,[('RC','Rita Campos','Atendente · Hortolândia',74,True)]),
('Contratado',1,[('TF','Tainá Freitas','Atendente · Campinas',95,False)])]
k='<div class="pl-board">'
for t,n,cs in cols:
    k+=f'<section class="pl-col{" pl-col--done" if t=="Contratado" else ""}"><header class="pl-col__head"><h3 class="pl-col__title">{t}</h3><span class="pl-col__count">{n}</span></header>'
    for c in cs: k+=cand(c[0],c[1],c[2],c[3],compact=True,soft=c[4])
    if t!='Contratado': k+=f'<button class="pl-col__add">{I["plus"].replace("<svg","<svg width=\"16\" height=\"16\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\"")}Adicionar candidato</button>'
    k+='</section>'
k+='</div>'
P['Kanban']=('group="Recrutamento" height=380 width=1100 subtitle="Funil da vaga por etapa"','.pl-board .pl-match__bar{width:44px}',k)

ck=I['check']
SEL=' aria-selected="true"'
CUR=' aria-current="page"'
P['JobCard']=('group="Recrutamento" height=330 subtitle="Resumo de uma vaga aberta"','.grid{display:grid;grid-template-columns:440px;}',f"""
<div class="grid"><article class="pl-job">
<div class="pl-job__top"><div><h3 class="pl-job__title">Atendente de loja</h3>
<ul class="pl-job__meta"><li>{I['loc']}Campinas, SP</li><li>{I['case']}CLT · Presencial</li><li>{I['money']}R$ 2.200</li></ul></div>
<span class="pl-badge pl-badge--success"><span class="pl-badge__dot"></span>Aberta</span></div>
<p class="pl-job__reach">{I['waves'].replace('<svg','<svg width="18" height="18" fill="none" stroke="var(--brand-orange)" stroke-width="2" stroke-linecap="round"')}<span>Publicada em <b>8 canais</b> · alcançou <b>3.412 pessoas</b></span></p>
<dl class="pl-job__stats"><div class="pl-job__stat"><dt>Candidatos</dt><dd>48</dd></div><div class="pl-job__stat"><dt>Combinam</dt><dd>12<small>acima de 80%</small></dd></div><div class="pl-job__stat"><dt>Aberta há</dt><dd>5<small>dias</small></dd></div></dl>
<div class="pl-job__foot"><span class="pl-badge pl-badge--brand">3 novas hoje</span><div class="pl-cand__actions"><button class="pl-btn pl-btn--secondary pl-btn--sm">Editar</button><button class="pl-btn pl-btn--primary pl-btn--sm">Ver candidatos</button></div></div>
</article></div>""")
rows=[('AS','Ana Souza','Campinas · 4 km',92,'<span class="pl-badge pl-badge--brand">Nova</span>','há 2 h',False,True),
('JM','João Martins','Sumaré · 18 km',81,'<span class="pl-badge pl-badge--navy">Entrevista</span>','ontem',True,False),
('LP','Lucas Pereira','Valinhos · 12 km',77,'<span class="pl-badge">Triagem</span>','há 3 dias',False,False),
('RC','Rita Campos','Hortolândia · 22 km',74,'<span class="pl-badge">Teste prático</span>','há 4 dias',True,False)]
tb=''.join(f'<tr{SEL if sel else ""}><td><input type="checkbox" class="pl-check" aria-label="Selecionar {n}"{" checked" if sel else ""}></td><td><div class="pl-table__person"><span class="pl-avatar pl-avatar--sm{" pl-avatar--soft" if soft else ""}">{i}</span><div><b>{n}</b><span>{m}</span></div></div></td><td>{match(v,False)}</td><td>{b}</td><td class="pl-num" style="color:var(--ink-muted)">{w}</td></tr>' for i,n,m,v,b,w,soft,sel in rows)
P['Table']=('group="Dados" height=330 subtitle="Lista de candidatos com seleção"','',f"""
<div class="pl-table-wrap"><table class="pl-table"><thead><tr><th style="width:44px"><input type="checkbox" class="pl-check" aria-label="Selecionar todos"></th><th>Candidato</th><th>Compatibilidade</th><th>Etapa</th><th class="pl-num">Candidatou-se</th></tr></thead><tbody>{tb}</tbody></table></div>""")
P['Tabs']=('group="Navegação" height=170 subtitle="Abas de página e seletor segmentado"','',"""
<div class="pl-tabs" role="tablist"><button class="pl-tab" role="tab" aria-selected="true">Candidatos <span class="pl-tab__count">48</span></button><button class="pl-tab" role="tab" aria-selected="false">Funil</button><button class="pl-tab" role="tab" aria-selected="false">Divulgação <span class="pl-tab__count">8</span></button><button class="pl-tab" role="tab" aria-selected="false">Detalhes da vaga</button></div>
<div class="row"><div class="pl-seg"><button aria-pressed="true">Lista</button><button aria-pressed="false">Kanban</button></div><div class="pl-seg"><button aria-pressed="false">Todos</button><button aria-pressed="true">Acima de 80%</button></div></div>""")
P['Modal']=('group="Sobreposições" height=360 subtitle="Confirmação de uma ação importante"','.stage{padding:0}',f"""
<div class="pl-scrim" style="height:360px"><div class="pl-modal" role="dialog" aria-modal="true" aria-labelledby="mt">
<div class="pl-modal__head"><h2 class="pl-modal__title" id="mt">Avançar Ana para Entrevista?</h2><button class="pl-btn pl-btn--ghost pl-btn--sm pl-btn--icon" aria-label="Fechar">{I['x']}</button></div>
<div class="pl-modal__body"><p>Ela recebe o convite com os horários livres da agenda e escolhe o melhor para ela.</p>
<label class="pl-field"><span class="pl-field__label">Entrevistador</span><span class="pl-field__control"><select><option>Marcos (gerente da loja)</option></select>{I['chev']}</span></label></div>
<div class="pl-modal__foot"><button class="pl-btn pl-btn--secondary">Cancelar</button><button class="pl-btn pl-btn--primary">Enviar convite</button></div>
</div></div>""")
P['Toast']=('group="Sobreposições" height=200 subtitle="Avisos rápidos depois de uma ação"','',f"""
<div class="pl-toast pl-toast--success" role="status"><span class="pl-toast__icon">{ck}</span><span class="pl-toast__msg">Vaga publicada em 8 canais.</span><button class="pl-toast__action">Ver vaga</button></div>
<div class="pl-toast pl-toast--info" role="status"><span class="pl-toast__icon">{I['plus']}</span><span class="pl-toast__msg">3 novos candidatos combinam com a vaga.</span><button class="pl-toast__action">Ver</button></div>
<div class="pl-toast pl-toast--danger" role="alert"><span class="pl-toast__icon">{I['x']}</span><span class="pl-toast__msg">Ana Souza foi reprovada.</span><button class="pl-toast__action">Desfazer</button></div>""")
nav=[('Geral',[('home','Início',None,False),('case','Vagas','4',True),('users','Banco de talentos',None,False),('cal','Agenda','2',False)]),('Gestão',[('chart','Relatórios',None,False),('gear','Configurações',None,False)])]
nv=''
for g,items in nav:
    nv+=f'<div class="pl-nav__group"><span class="pl-nav__label">{g}</span>'+''.join(f'<a class="pl-nav__item" href="#"{CUR if cur else ""}>{I[ic]}{t}'+(f'<span class="pl-nav__badge">{b}</span>' if b else '')+'</a>' for ic,t,b,cur in items)+'</div>'
P['Sidebar']=('group="Navegação" height=520 subtitle="Menu principal do app"','.stage{padding:0;flex-direction:row;gap:0}.pl-nav{height:520px}.content{flex:1;background:var(--surface-soft)}',f"""
<nav class="pl-nav" aria-label="Principal"><a class="pl-nav__logo" href="#"><img src="/_blob/31ec93a748ee245a9590069f2bdbcc0d" alt="Plugse"></a>{nv}
<div class="pl-nav__foot"><span class="pl-avatar pl-avatar--sm pl-avatar--soft">FS</span><div><b>Fernando</b>Loja Centro</div></div></nav><div class="content"></div>""")

# ---------- Tela completa: vaga com candidatos ----------
rows2=[('AS','Ana Souza','Campinas · 4 km',92,'<span class="pl-badge pl-badge--brand">Nova</span>','há 2 h',False,True),
('TF','Tainá Freitas','Campinas · 6 km',88,'<span class="pl-badge pl-badge--brand">Nova</span>','há 5 h',True,False),
('JM','João Martins','Sumaré · 18 km',81,'<span class="pl-badge pl-badge--navy">Entrevista</span>','ontem',False,False),
('LP','Lucas Pereira','Valinhos · 12 km',77,'<span class="pl-badge">Triagem</span>','há 3 dias',True,False),
('RC','Rita Campos','Hortolândia · 22 km',74,'<span class="pl-badge">Teste prático</span>','há 4 dias',False,False),
('BM','Bruno Melo','Paulínia · 25 km',69,'<span class="pl-badge">Triagem</span>','há 5 dias',True,False)]
tb2=''.join(f'<tr{SEL if sel else ""}><td><input type="checkbox" class="pl-check" aria-label="Selecionar {n}"{" checked" if sel else ""}></td><td><div class="pl-table__person"><span class="pl-avatar pl-avatar--sm{" pl-avatar--soft" if soft else ""}">{i}</span><div><b>{n}</b><span>{m}</span></div></div></td><td>{match(v,False)}</td><td>{b}</td><td class="pl-num" style="color:var(--ink-muted)">{w}</td></tr>' for i,n,m,v,b,w,soft,sel in rows2)
nav2=''
for g,items in nav:
    nav2+=f'<div class="pl-nav__group"><span class="pl-nav__label">{g}</span>'+''.join(f'<a class="pl-nav__item" href="#"{CUR if cur else ""}>{I[ic]}{t}'+(f'<span class="pl-nav__badge">{b}</span>' if b else '')+'</a>' for ic,t,b,cur in items)+'</div>'
TCSS="""
.stage{padding:0;display:block}
.app{display:flex;width:1440px;height:900px;background:var(--surface-soft);overflow:hidden}
.pl-nav{height:900px;flex:none}
.main{flex:1;min-width:0;display:flex;flex-direction:column;gap:20px;padding:28px 32px;overflow:hidden}
.crumb{margin:0;font:500 13px/18px Inter,system-ui,sans-serif;color:var(--ink-muted)}
.crumb a{color:var(--ink-muted);text-decoration:none}
.head{display:flex;align-items:flex-start;justify-content:space-between;gap:24px}
.head h1{margin:0;display:flex;align-items:center;gap:12px;font:800 32px/38px "Plus Jakarta Sans",system-ui,sans-serif;letter-spacing:-0.02em;color:var(--ink)}
.head .pl-job__meta{margin-top:8px}
.acts{display:flex;gap:8px;flex:none}
.stats{display:grid;grid-template-columns:repeat(4,1fr);gap:16px}
.stat{padding:16px 20px;background:var(--surface);border:1px solid var(--border);border-radius:var(--radius-lg)}
.stat dt{font:600 12px/16px Inter,system-ui,sans-serif;letter-spacing:.08em;text-transform:uppercase;color:var(--ink-muted)}
.stat dd{margin:6px 0 0;font:800 28px/32px "Plus Jakarta Sans",system-ui,sans-serif;letter-spacing:-0.02em;color:var(--ink)}
.stat dd small{font:500 13px/1 Inter,system-ui,sans-serif;letter-spacing:0;color:var(--ink-muted);margin-left:6px}
.stat--reach{background:var(--brand-deep);border-color:var(--brand-deep)}
.stat--reach dt{color:#CBD5E1}.stat--reach dd{color:#fff}.stat--reach dd small{color:#FDBA74}
.work{flex:1;min-height:0;display:grid;grid-template-columns:minmax(0,1fr) 340px;gap:20px}
.list{min-width:0;display:flex;flex-direction:column;gap:14px}
.tools{display:flex;align-items:center;gap:10px}
.tools .pl-field{flex:1;max-width:320px}
.tools .sp{flex:1}
.panel{display:flex;flex-direction:column;gap:16px;padding:20px;background:var(--surface);border:1px solid var(--border);border-radius:var(--radius-lg);overflow:hidden}
.p-head{display:flex;align-items:center;gap:14px}
.p-head h2{margin:0;font:700 20px/26px "Plus Jakarta Sans",system-ui,sans-serif;color:var(--ink)}
.p-head p{margin:2px 0 0;font:400 13px/18px Inter,system-ui,sans-serif;color:var(--ink-muted)}
.why{margin:0;padding:14px 16px;border-radius:var(--radius-md);background:var(--surface-soft);display:flex;flex-direction:column;gap:10px}
.why h3{margin:0;font:600 12px/16px Inter,system-ui,sans-serif;letter-spacing:.08em;text-transform:uppercase;color:var(--ink-muted)}
.why ul{margin:0;padding:0;list-style:none;display:flex;flex-direction:column;gap:8px;font:400 14px/20px Inter,system-ui,sans-serif;color:var(--ink)}
.why li{display:flex;gap:8px}
.why li svg{width:18px;height:18px;flex:none;margin-top:1px;fill:none;stroke:var(--success);stroke-width:2.5;stroke-linecap:round;stroke-linejoin:round}
.tl{margin:0;padding:0;list-style:none;display:flex;flex-direction:column;gap:10px;font:400 13px/18px Inter,system-ui,sans-serif;color:var(--ink-muted)}
.tl li{display:flex;gap:10px}
.tl li::before{content:"";width:8px;height:8px;margin-top:5px;border-radius:50%;background:var(--wave-2);flex:none}
.tl b{color:var(--ink);font-weight:600}
.p-acts{margin-top:auto;display:flex;gap:8px}
.p-acts .pl-btn{flex:1}
.toastpos{position:absolute;right:32px;top:24px}
"""
TBODY=f"""<div class="app" style="position:relative">
<nav class="pl-nav" aria-label="Principal"><a class="pl-nav__logo" href="#"><img src="/_blob/31ec93a748ee245a9590069f2bdbcc0d" alt="Plugse"></a>{nav2}
<div class="pl-nav__foot"><span class="pl-avatar pl-avatar--sm pl-avatar--soft">FS</span><div><b>Fernando</b>Loja Centro</div></div></nav>
<main class="main">
<p class="crumb"><a href="#">Vagas</a> / Atendente de loja</p>
<div class="head"><div><h1>Atendente de loja <span class="pl-badge pl-badge--success"><span class="pl-badge__dot"></span>Aberta</span></h1>
<ul class="pl-job__meta"><li>{I['loc']}Campinas, SP</li><li>{I['case']}CLT · Presencial</li><li>{I['money']}R$ 2.200 + VT + VR</li><li>{I['clock']}Seg a sáb, 9h às 18h</li></ul></div>
<div class="acts"><button class="pl-btn pl-btn--secondary">Editar vaga</button><button class="pl-btn pl-btn--primary">{I['waves']}Divulgar em mais canais</button></div></div>
<dl class="stats"><div class="stat stat--reach"><dt>Alcance</dt><dd>3.412<small>pessoas em 8 canais</small></dd></div><div class="stat"><dt>Candidatos</dt><dd>48<small>+3 hoje</small></dd></div><div class="stat"><dt>Combinam</dt><dd>12<small>acima de 80%</small></dd></div><div class="stat"><dt>Entrevistas</dt><dd>4<small>2 esta semana</small></dd></div></dl>
<div class="pl-tabs" role="tablist"><button class="pl-tab" role="tab" aria-selected="true">Candidatos <span class="pl-tab__count">48</span></button><button class="pl-tab" role="tab" aria-selected="false">Funil</button><button class="pl-tab" role="tab" aria-selected="false">Divulgação <span class="pl-tab__count">8</span></button><button class="pl-tab" role="tab" aria-selected="false">Detalhes da vaga</button></div>
<div class="work"><section class="list">
<div class="tools"><label class="pl-field"><span class="pl-field__control">{I['search']}<input placeholder="Buscar candidato" aria-label="Buscar candidatos"></span></label>
<div class="pl-seg"><button aria-pressed="true">Todos</button><button aria-pressed="false">Acima de 80%</button></div><span class="sp"></span>
<div class="pl-seg"><button aria-pressed="true">Lista</button><button aria-pressed="false">Kanban</button></div></div>
<div class="pl-table-wrap"><table class="pl-table"><thead><tr><th style="width:44px"><input type="checkbox" class="pl-check" aria-label="Selecionar todos"></th><th>Candidato</th><th>Compatibilidade</th><th>Etapa</th><th class="pl-num">Candidatou-se</th></tr></thead><tbody>{tb2}</tbody></table></div>
</section>
<aside class="panel" aria-label="Candidato selecionado">
<div class="p-head"><span class="pl-avatar pl-avatar--lg">AS</span><div><h2>Ana Souza</h2><p>Campinas, SP · disponível já</p></div></div>
{match(92)}
<div class="why"><h3>Por que combina</h3><ul><li>{ck}3 anos como atendente em loja de varejo</li><li>{ck}Mora a 4 km da loja, a 15 min de ônibus</li><li>{ck}Pode trabalhar aos sábados</li></ul></div>
<div class="pl-cand__tags"><span class="pl-tag">Atendimento</span><span class="pl-tag">Caixa</span><span class="pl-tag">Ensino médio</span></div>
<ul class="tl"><li><span><b>Candidatou-se</b> pelo Indeed · há 2 h</span></li><li><span><b>Respondeu a triagem</b> em 3 min · há 1 h</span></li></ul>
<div class="p-acts"><button class="pl-btn pl-btn--secondary">Reprovar</button><button class="pl-btn pl-btn--primary">Avançar</button></div>
</aside></div>
</main>
</div>"""
P['TelaVaga']=('page group="Telas" height=900 width=1440 subtitle="Vaga com seus candidatos: tela de referência do app"',TCSS,TBODY)

for name,(marker,css,body) in P.items():
    open(f'{B}/{name}/preview.html','w').write(f'<!-- @dsCard {marker} -->\n'+HEAD%(css,body))
print('ok')
