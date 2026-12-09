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
for name,(marker,css,body) in P.items():
    open(f'{B}/{name}/preview.html','w').write(f'<!-- @dsCard {marker} -->\n'+HEAD%(css,body))
print('ok')
