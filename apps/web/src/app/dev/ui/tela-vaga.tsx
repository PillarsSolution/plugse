"use client";

import {
  Avatar,
  Badge,
  Board,
  Button,
  CandidateCard,
  Column,
  Field,
  Icon,
  JobMeta,
  MatchScore,
  Modal,
  PersonCell,
  Segmented,
  Sidebar,
  Table,
  Tabs,
  TabsList,
  TabsTrigger,
  Tag,
  Toast,
  ToastProvider,
  type BadgeTone,
} from "@plugse/ui";
import Image from "next/image";
import { useEffect, useMemo, useState } from "react";
import s from "./tela-vaga.module.css";

// Dados fictícios da tela de referência (brand/components/TelaVaga).
type Stage = "Nova" | "Triagem" | "Teste prático" | "Entrevista";
const STAGE_TONE: Record<Stage, BadgeTone> = {
  Nova: "brand",
  Triagem: "neutral",
  "Teste prático": "neutral",
  Entrevista: "navy",
};

interface Candidate {
  name: string;
  city: string;
  km: number;
  score: number;
  stage: Stage;
  when: string;
  soft?: boolean;
  why: string[];
  tags: string[];
}

const CANDIDATES: Candidate[] = [
  {
    name: "Ana Souza",
    city: "Campinas",
    km: 4,
    score: 92,
    stage: "Nova",
    when: "há 2 h",
    why: [
      "3 anos como atendente em loja de varejo",
      "Mora a 4 km da loja, a 15 min de ônibus",
      "Pode trabalhar aos sábados",
    ],
    tags: ["Atendimento", "Caixa", "Ensino médio"],
  },
  {
    name: "Tainá Freitas",
    city: "Campinas",
    km: 6,
    score: 88,
    stage: "Nova",
    when: "há 5 h",
    soft: true,
    why: ["2 anos em atendimento ao cliente", "Disponível para começar já"],
    tags: ["Atendimento", "Disponível já"],
  },
  {
    name: "João Martins",
    city: "Sumaré",
    km: 18,
    score: 81,
    stage: "Entrevista",
    when: "ontem",
    why: ["Experiência com caixa e estoque", "Tem CNH B"],
    tags: ["Caixa", "CNH B"],
  },
  {
    name: "Lucas Pereira",
    city: "Valinhos",
    km: 12,
    score: 77,
    stage: "Triagem",
    when: "há 3 dias",
    soft: true,
    why: ["1 ano em loja de roupas"],
    tags: ["Vendas"],
  },
  {
    name: "Rita Campos",
    city: "Hortolândia",
    km: 22,
    score: 74,
    stage: "Teste prático",
    when: "há 4 dias",
    why: ["Boa comunicação na triagem"],
    tags: ["Atendimento"],
  },
  {
    name: "Bruno Melo",
    city: "Paulínia",
    km: 25,
    score: 69,
    stage: "Triagem",
    when: "há 5 dias",
    soft: true,
    why: ["Primeiro emprego, curso de atendimento"],
    tags: ["Ensino médio"],
  },
];

type Theme = "light" | "dark";

export function TelaVaga({ initialTheme }: { initialTheme: Theme }) {
  const [theme, setTheme] = useState<Theme>(initialTheme);
  const [selected, setSelected] = useState(CANDIDATES[0]!.name);
  const [checked, setChecked] = useState<Set<string>>(new Set([CANDIDATES[0]!.name]));
  const [filter, setFilter] = useState<"todos" | "80">("todos");
  const [view, setView] = useState<"lista" | "kanban">("lista");
  const [query, setQuery] = useState("");
  const [toastOpen, setToastOpen] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);

  // O tema vale para a página inteira (inclusive modal e avisos, que ficam fora da tela).
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  const rows = useMemo(
    () =>
      CANDIDATES.filter((c) => (filter === "80" ? c.score >= 80 : true)).filter((c) =>
        c.name.toLocaleLowerCase("pt-BR").includes(query.toLocaleLowerCase("pt-BR")),
      ),
    [filter, query],
  );
  const current = CANDIDATES.find((c) => c.name === selected) ?? CANDIDATES[0]!;
  const allChecked = rows.length > 0 && rows.every((r) => checked.has(r.name));

  const toggle = (name: string) =>
    setChecked((prev) => {
      const next = new Set(prev);
      if (next.has(name)) next.delete(name);
      else next.add(name);
      return next;
    });

  return (
    <ToastProvider>
      <div className={s.frame} data-theme={theme}>
        <div className={s.app}>
          <Sidebar
            logo={
              <Image
                src="/plugse-logo-negativo.svg"
                alt="Plugse"
                width={125}
                height={40}
                style={{ width: "auto", height: 40 }}
                priority
              />
            }
            groups={[
              {
                label: "Geral",
                items: [
                  { label: "Início", href: "#", icon: "home" },
                  { label: "Vagas", href: "#vagas", icon: "briefcase", badge: 4, current: true },
                  { label: "Banco de talentos", href: "#talentos", icon: "users" },
                  { label: "Agenda", href: "#agenda", icon: "calendar", badge: 2 },
                ],
              },
              {
                label: "Gestão",
                items: [
                  { label: "Relatórios", href: "#relatorios", icon: "chart" },
                  { label: "Configurações", href: "#configuracoes", icon: "settings" },
                ],
              },
            ]}
            user={{ name: "Fernando Santos", detail: "Loja Centro" }}
          />

          <main className={s.main}>
            <div className={s.crumbRow}>
              <p className={s.crumb}>
                <a href="#vagas">Vagas</a> / Atendente de loja
              </p>
              <Segmented
                label="Tema"
                value={theme}
                onChange={setTheme}
                options={[
                  { value: "light", label: "Claro" },
                  { value: "dark", label: "Escuro" },
                ]}
              />
            </div>

            <div className={s.head}>
              <div>
                <h1 className={s.title}>
                  Atendente de loja
                  <Badge tone="success" dot>
                    Aberta
                  </Badge>
                </h1>
                <JobMeta
                  items={[
                    { icon: "pin", text: "Campinas, SP" },
                    { icon: "briefcase", text: "CLT · Presencial" },
                    { icon: "money", text: "R$ 2.200 + VT + VR" },
                    { icon: "clock", text: "Seg a sáb, 9h às 18h" },
                  ]}
                />
              </div>
              <div className={s.acts}>
                <Button variant="secondary">Editar vaga</Button>
                <Button icon="broadcast">Divulgar em mais canais</Button>
              </div>
            </div>

            <dl className={s.stats}>
              <div className={`${s.stat} ${s.reach}`} data-theme="dark">
                <dt>Alcance</dt>
                <dd>
                  3.412<small>pessoas em 8 canais</small>
                </dd>
              </div>
              <div className={s.stat}>
                <dt>Candidatos</dt>
                <dd>
                  48<small>+3 hoje</small>
                </dd>
              </div>
              <div className={s.stat}>
                <dt>Combinam</dt>
                <dd>
                  12<small>acima de 80%</small>
                </dd>
              </div>
              <div className={s.stat}>
                <dt>Entrevistas</dt>
                <dd>
                  4<small>2 esta semana</small>
                </dd>
              </div>
            </dl>

            <Tabs defaultValue="candidatos">
              <TabsList aria-label="Seções da vaga">
                <TabsTrigger value="candidatos" count={48}>
                  Candidatos
                </TabsTrigger>
                <TabsTrigger value="funil">Funil</TabsTrigger>
                <TabsTrigger value="divulgacao" count={8}>
                  Divulgação
                </TabsTrigger>
                <TabsTrigger value="detalhes">Detalhes da vaga</TabsTrigger>
              </TabsList>
            </Tabs>

            <div className={s.work}>
              <section className={s.list} aria-label="Candidatos">
                <div className={s.tools}>
                  <Field icon="search">
                    <input
                      placeholder="Buscar candidato"
                      aria-label="Buscar candidatos"
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                    />
                  </Field>
                  <Segmented
                    label="Filtro de compatibilidade"
                    value={filter}
                    onChange={setFilter}
                    options={[
                      { value: "todos", label: "Todos" },
                      { value: "80", label: "Acima de 80%" },
                    ]}
                  />
                  <span className={s.spacer} />
                  <Segmented
                    label="Visão"
                    value={view}
                    onChange={setView}
                    options={[
                      { value: "lista", label: "Lista" },
                      { value: "kanban", label: "Kanban" },
                    ]}
                  />
                </div>

                {view === "lista" ? (
                  <Table>
                    <thead>
                      <tr>
                        <th style={{ width: 44 }}>
                          <input
                            type="checkbox"
                            className="pl-check"
                            aria-label="Selecionar todos"
                            checked={allChecked}
                            onChange={() =>
                              setChecked(allChecked ? new Set() : new Set(rows.map((r) => r.name)))
                            }
                          />
                        </th>
                        <th>Candidato</th>
                        <th>Compatibilidade</th>
                        <th>Etapa</th>
                        <th className="pl-num">Candidatou-se</th>
                      </tr>
                    </thead>
                    <tbody>
                      {rows.map((c) => (
                        <tr
                          key={c.name}
                          className={s.row}
                          aria-selected={c.name === selected}
                          onClick={() => setSelected(c.name)}
                        >
                          <td>
                            <input
                              type="checkbox"
                              className="pl-check"
                              aria-label={`Selecionar ${c.name}`}
                              checked={checked.has(c.name)}
                              onChange={() => toggle(c.name)}
                              onClick={(e) => e.stopPropagation()}
                            />
                          </td>
                          <td>
                            <PersonCell
                              name={c.name}
                              detail={`${c.city} · ${c.km} km`}
                              softAvatar={c.soft}
                            />
                          </td>
                          <td>
                            <MatchScore value={c.score} />
                          </td>
                          <td>
                            <Badge tone={STAGE_TONE[c.stage]}>{c.stage}</Badge>
                          </td>
                          <td className={`pl-num ${s.when}`}>{c.when}</td>
                        </tr>
                      ))}
                    </tbody>
                  </Table>
                ) : (
                  <Board>
                    {(["Nova", "Triagem", "Teste prático", "Entrevista"] as Stage[]).map(
                      (stage) => {
                        const inStage = rows.filter((c) => c.stage === stage);
                        return (
                          <Column key={stage} title={stage} count={inStage.length}>
                            {inStage.map((c) => (
                              <CandidateCard
                                key={c.name}
                                compact
                                name={c.name}
                                meta={`Atendente · ${c.city}`}
                                score={c.score}
                                softAvatar={c.soft}
                              />
                            ))}
                          </Column>
                        );
                      },
                    )}
                  </Board>
                )}
              </section>

              <aside className={s.panel} aria-label="Candidato selecionado">
                <div className={s.pHead}>
                  <Avatar name={current.name} size="lg" />
                  <div>
                    <h2>{current.name}</h2>
                    <p>{current.city}, SP · disponível já</p>
                  </div>
                </div>
                <MatchScore value={current.score} label="compatível" />
                <div className={s.why}>
                  <h3>Por que combina</h3>
                  <ul>
                    {current.why.map((w) => (
                      <li key={w}>
                        <Icon name="check" />
                        {w}
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="pl-cand__tags">
                  {current.tags.map((t) => (
                    <Tag key={t}>{t}</Tag>
                  ))}
                </div>
                <ul className={s.tl}>
                  <li>
                    <span>
                      <b>Candidatou-se</b> pelo Indeed · {current.when}
                    </span>
                  </li>
                  <li>
                    <span>
                      <b>Respondeu a triagem</b> em 3 min · há 1 h
                    </span>
                  </li>
                </ul>
                <div className={s.pActs}>
                  <Button variant="secondary">Reprovar</Button>
                  <Button onClick={() => setModalOpen(true)}>Avançar</Button>
                </div>
              </aside>
            </div>
          </main>
        </div>
      </div>

      <Modal
        open={modalOpen}
        onOpenChange={setModalOpen}
        title={`Avançar ${current.name.split(" ")[0]} para Entrevista?`}
        description="A pessoa recebe o convite com os horários livres da agenda e escolhe o melhor para ela."
        footer={
          <>
            <Button variant="secondary" onClick={() => setModalOpen(false)}>
              Cancelar
            </Button>
            <Button onClick={() => setModalOpen(false)}>Enviar convite</Button>
          </>
        }
      >
        <Field label="Entrevistador">
          <select defaultValue="marcos">
            <option value="marcos">Marcos (gerente da loja)</option>
          </select>
        </Field>
      </Modal>

      <Toast
        tone="info"
        open={toastOpen}
        onOpenChange={setToastOpen}
        duration={Infinity}
        action={{ label: "Ver", onClick: () => setFilter("80") }}
      >
        3 novos candidatos combinam com a vaga.
      </Toast>
    </ToastProvider>
  );
}
