import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import HomePage from "./page";

describe("HomePage", () => {
  it("mostra o logo e o descritor da marca", () => {
    render(<HomePage />);
    expect(screen.getByAltText("Plugse")).toBeTruthy();
    expect(screen.getByText(/Gente certa, vaga certa/)).toBeTruthy();
  });
});
