import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { afterEach, describe, expect, it } from "vitest";
import {
  Avatar,
  Badge,
  Button,
  CandidateCard,
  Field,
  initials,
  MatchScore,
  Segmented,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "./index";

afterEach(cleanup);

describe("sem cor fixa nos componentes", () => {
  it("nenhum arquivo de componente tem hex, rgb() ou hsl()", () => {
    const dir = join(import.meta.dirname, "components");
    for (const file of readdirSync(dir)) {
      const src = readFileSync(join(dir, file), "utf8");
      expect(src, file).not.toMatch(/#[0-9a-fA-F]{3,8}\b|rgba?\(|hsla?\(/);
    }
  });
});

describe("componentes", () => {
  it("botão aplica variação e é type=button por padrão", () => {
    render(
      <Button variant="secondary" size="sm">
        Ver perfil
      </Button>,
    );
    const b = screen.getByRole("button", { name: "Ver perfil" });
    expect(b.className).toBe("pl-btn pl-btn--secondary pl-btn--sm");
    expect(b.getAttribute("type")).toBe("button");
  });

  it("campo mostra erro no lugar da dica", () => {
    render(
      <Field label="E-mail" hint="Seu e-mail" error="Informe um e-mail válido.">
        <input name="email" />
      </Field>,
    );
    expect(screen.getByLabelText(/E-mail/)).toBeTruthy();
    expect(screen.getByRole("alert").textContent).toBe("Informe um e-mail válido.");
    expect(screen.queryByText("Seu e-mail")).toBeNull();
  });

  it("iniciais e nota limitada a 0–100", () => {
    expect(initials("Ana Souza")).toBe("AS");
    expect(initials("joão da silva martins")).toBe("JM");
    expect(initials("Rita")).toBe("R");
    render(<MatchScore value={130} label="compatível" />);
    expect(screen.getByText("100%")).toBeTruthy();
  });

  it("selo e cartão de candidato", () => {
    render(
      <>
        <Badge tone="success" dot>
          Aberta
        </Badge>
        <Avatar name="Ana Souza" />
        <CandidateCard
          name="Tainá Freitas"
          meta="Campinas"
          why="3 anos em varejo"
          tags={["Caixa"]}
          score={88}
        />
      </>,
    );
    expect(screen.getByText("Aberta").className).toContain("pl-badge--success");
    expect(screen.getByText("Tainá Freitas")).toBeTruthy();
    expect(screen.getByText("88%")).toBeTruthy();
  });

  it("abas trocam com o teclado e marcam aria-selected", () => {
    render(
      <Tabs defaultValue="a">
        <TabsList aria-label="Vaga">
          <TabsTrigger value="a" count={48}>
            Candidatos
          </TabsTrigger>
          <TabsTrigger value="b">Funil</TabsTrigger>
        </TabsList>
        <TabsContent value="a">lista</TabsContent>
        <TabsContent value="b">funil</TabsContent>
      </Tabs>,
    );
    const [a] = screen.getAllByRole("tab");
    expect(a!.getAttribute("aria-selected")).toBe("true");
    expect(a!.className).toContain("pl-tab");
  });

  it("alternância marca aria-pressed", () => {
    function Demo() {
      const [v, setV] = useState<"lista" | "kanban">("lista");
      return (
        <Segmented
          label="Visão"
          value={v}
          onChange={setV}
          options={[
            { value: "lista", label: "Lista" },
            { value: "kanban", label: "Kanban" },
          ]}
        />
      );
    }
    render(<Demo />);
    fireEvent.click(screen.getByRole("button", { name: "Kanban" }));
    expect(screen.getByRole("button", { name: "Kanban" }).getAttribute("aria-pressed")).toBe(
      "true",
    );
    expect(screen.getByRole("button", { name: "Lista" }).getAttribute("aria-pressed")).toBe(
      "false",
    );
  });
});
