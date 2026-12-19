import { describe, expect, it } from "vitest";
import { authErrorField, authErrorMessage, authFieldErrors } from "@/lib/auth-errors";

describe("authErrorMessage", () => {
  it("traduz pelo código do erro", () => {
    expect(authErrorMessage({ code: "invalid_credentials", message: "x" }, "in")).toBe(
      "E-mail ou senha incorretos.",
    );
    expect(authErrorMessage({ code: "weak_password" }, "up")).toBe(
      "A senha é fraca. Use pelo menos 8 caracteres, misturando letras e números.",
    );
  });

  it("traduz pelo texto quando não há código", () => {
    expect(authErrorMessage(new Error("Invalid login credentials"), "in")).toBe(
      "E-mail ou senha incorretos.",
    );
    expect(authErrorMessage(new Error("User already registered"), "up")).toBe(
      "Já existe uma conta com esse e-mail.",
    );
    expect(authErrorMessage(new Error("Failed to fetch"), "in")).toBe(
      "Sem conexão. Confira a internet e tente de novo.",
    );
  });

  it("nunca mostra o inglês: cai na frase padrão", () => {
    expect(authErrorMessage(new Error("Something unexpected"), "in")).toBe(
      "Não foi possível entrar. Tente de novo.",
    );
    expect(authErrorMessage(null, "up")).toBe("Não foi possível criar a conta. Tente de novo.");
  });

  it("cobre a redefinição de senha", () => {
    expect(authErrorMessage({ code: "same_password" }, "reset")).toBe(
      "Escolha uma senha diferente da atual.",
    );
    expect(authErrorMessage(new Error("Email link is invalid or has expired"), "reset")).toBe(
      "O link venceu ou já foi usado. Peça um novo.",
    );
    expect(authErrorMessage(new Error("???"), "reset")).toBe(
      "Não foi possível redefinir a senha. Tente de novo.",
    );
  });
});

describe("authFieldErrors (erro inline por campo)", () => {
  it("criar conta: nome, e-mail, senha curta e aceite", () => {
    const errors = authFieldErrors({
      mode: "up",
      name: " ",
      email: "nao-e-email",
      password: "curta",
      agree: false,
    });
    expect(Object.keys(errors)).toEqual(["name", "email", "password", "agree"]);
    expect(errors.password).toMatch(/8 caracteres/);
  });
  it("entrar: não exige nome nem aceite, senha vazia aponta", () => {
    expect(
      authFieldErrors({ mode: "in", name: "", email: "a@b.co", password: "", agree: false }),
    ).toEqual({ password: "Escreva a sua senha." });
  });
  it("esqueci a senha: só o e-mail", () => {
    expect(
      authFieldErrors({ mode: "forgot", name: "", email: "a@b.co", password: "", agree: false }),
    ).toEqual({});
  });
  it("erro do servidor cai no campo dele", () => {
    expect(authErrorField({ code: "user_already_exists" })).toBe("email");
    expect(authErrorField({ code: "invalid_credentials" })).toBe("password");
    expect(authErrorField(new Error("Failed to fetch"))).toBeNull();
  });
});
