import { describe, expect, it } from "vitest";
import { invitationEmail, magicLinkEmail } from "./emails";

describe("e-mails", () => {
  it("link de acesso leva a URL no texto e no HTML", () => {
    const url =
      "https://app.plugse.com.br/api/auth/magic-link/verify?token=abc&callbackURL=%2Fpainel";
    const email = magicLinkEmail("ana@empresa.com", url);
    expect(email.text).toContain(url);
    expect(email.html).toContain(url.replace(/&/g, "&amp;"));
  });

  it("convite escapa o nome da empresa e mostra papel e prazo", () => {
    const email = invitationEmail({
      to: "rita@empresa.com",
      url: "https://app.plugse.com.br/convite/xyz",
      organizationName: "<script>alert(1)</script> Ltda",
      inviterName: "Fernanda",
      role: "RECRUITER",
    });
    expect(email.html).not.toContain("<script>");
    expect(email.html).toContain("&lt;script&gt;");
    expect(email.text).toContain("Recrutador");
    expect(email.text).toContain("7 dias");
  });
});
