import { initializeApp } from "firebase/app";
import {
  createUserWithEmailAndPassword,
  getAuth,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
} from "firebase/auth";

const statusBox = document.querySelector("#status");
const panel = document.querySelector("#auth-panel");
const form = document.querySelector("#auth-form");
const emailInput = document.querySelector("#email");
const passwordInput = document.querySelector("#password");
const confirmInput = document.querySelector("#confirm-password");
const confirmRow = document.querySelector("#confirm-row");
const submitButton = document.querySelector("#submit-button");
const resetButton = document.querySelector("#reset-password");
const signupNote = document.querySelector("#signup-note");
const loginModeButton = document.querySelector("#login-mode");
const signupModeButton = document.querySelector("#signup-mode");

let auth;
let mode = "login";
let sessionRequest;

function showStatus(message, kind = "info") {
  statusBox.hidden = false;
  statusBox.textContent = message;
  statusBox.classList.toggle("error", kind === "error");
}

function errorMessage(error) {
  const messages = {
    "auth/email-already-in-use": "Este e-mail já tem uma conta. Tente entrar.",
    "auth/invalid-credential": "E-mail ou senha incorretos.",
    "auth/invalid-email": "Digite um e-mail válido.",
    "auth/weak-password": "Use uma senha com pelo menos 8 caracteres.",
    "auth/too-many-requests": "Muitas tentativas. Aguarde um pouco e tente novamente.",
    "auth/network-request-failed": "Sem conexão no momento. Verifique a internet e tente novamente.",
    "auth/user-disabled": "Esta conta foi desativada.",
    "auth/operation-not-allowed": "O provedor de e-mail/senha ainda não foi ativado no Firebase.",
    "auth/unauthorized-domain": "Este domínio ainda não foi autorizado nas configurações do Firebase.",
    "auth/expired-action-code": "O link de verificação ou redefinição expirou. Solicite outro.",
  };
  return messages[error?.code] || "Não foi possível concluir. Confira os dados e tente novamente.";
}

function setMode(nextMode) {
  mode = nextMode;
  const signup = mode === "signup";
  loginModeButton.classList.toggle("active", !signup);
  signupModeButton.classList.toggle("active", signup);
  loginModeButton.setAttribute("aria-pressed", String(!signup));
  signupModeButton.setAttribute("aria-pressed", String(signup));
  confirmRow.hidden = !signup;
  confirmInput.required = signup;
  passwordInput.autocomplete = signup ? "new-password" : "current-password";
  submitButton.textContent = signup ? "Criar conta" : "Entrar";
  resetButton.hidden = signup;
  signupNote.hidden = !signup;
}

function safeNext() {
  const candidate = new URLSearchParams(window.location.search).get("next") || "/";
  if (!candidate.startsWith("/") || candidate.startsWith("//") || candidate.includes("\\")) return "/";
  try {
    const parsed = new URL(candidate, window.location.origin);
    return parsed.origin === window.location.origin && !["/login.html", "/login", "/login/"].includes(parsed.pathname)
      ? `${parsed.pathname}${parsed.search}${parsed.hash}`
      : "/";
  } catch {
    return "/";
  }
}

async function establishSession(user) {
  if (!user?.emailVerified) throw new Error("Confirme seu e-mail antes de entrar.");
  if (sessionRequest) return sessionRequest;
  sessionRequest = (async () => {
    const idToken = await user.getIdToken(true);
    const response = await fetch("/auth/session", {
      method: "POST",
      credentials: "same-origin",
      headers: { "content-type": "application/json" },
      cache: "no-store",
      body: JSON.stringify({ idToken, returnTo: safeNext() }),
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok || !result.ok) throw new Error(result.error || "Não foi possível iniciar a sessão.");
    window.location.replace(result.redirectTo || "/");
  })();
  try {
    await sessionRequest;
  } finally {
    sessionRequest = undefined;
  }
}

loginModeButton.addEventListener("click", () => setMode("login"));
signupModeButton.addEventListener("click", () => setMode("signup"));

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  statusBox.hidden = true;
  const email = emailInput.value.trim();
  const password = passwordInput.value;
  submitButton.disabled = true;

  try {
    if (mode === "signup") {
      if (password.length < 8) throw new Error("Use uma senha com pelo menos 8 caracteres.");
      if (password !== confirmInput.value) throw new Error("As senhas digitadas não são iguais.");
      const credential = await createUserWithEmailAndPassword(auth, email, password);
      await sendEmailVerification(credential.user);
      await signOut(auth);
      passwordInput.value = "";
      confirmInput.value = "";
      setMode("login");
      showStatus("Conta criada. Abra o link de confirmação enviado pelo Firebase ao seu e-mail; depois volte aqui para entrar. Não é preciso configurar SMTP.");
      return;
    }

    const credential = await signInWithEmailAndPassword(auth, email, password);
    if (!credential.user.emailVerified) {
      await sendEmailVerification(credential.user);
      await signOut(auth);
      showStatus("Antes de entrar, confirme seu e-mail pelo link enviado pelo Firebase. Reenviamos a confirmação.");
      return;
    }
    await establishSession(credential.user);
  } catch (error) {
    showStatus(error?.message?.startsWith("Confirme") || error?.message?.startsWith("Use uma") || error?.message?.startsWith("As senhas")
      ? error.message
      : errorMessage(error), "error");
  } finally {
    submitButton.disabled = false;
  }
});

resetButton.addEventListener("click", async () => {
  statusBox.hidden = true;
  const email = emailInput.value.trim();
  if (!email) {
    showStatus("Digite seu e-mail para receber o link de redefinição.", "error");
    emailInput.focus();
    return;
  }
  resetButton.disabled = true;
  try {
    await sendPasswordResetEmail(auth, email);
    showStatus("Se houver uma conta com esse endereço, o Firebase enviará um link para redefinir a senha.");
  } catch (error) {
    showStatus(errorMessage(error), "error");
  } finally {
    resetButton.disabled = false;
  }
});

async function start() {
  try {
    const response = await fetch("/auth/config", { cache: "no-store" });
    const result = await response.json();
    if (!response.ok || !result.configured || !result.config) {
      showStatus("A configuração do Firebase ainda não foi concluída. O site não libera as páginas sem uma sessão válida.", "error");
      return;
    }
    const app = initializeApp(result.config);
    auth = getAuth(app);
    panel.hidden = false;
    onAuthStateChanged(auth, async (user) => {
      if (user?.emailVerified) {
        try {
          await establishSession(user);
        } catch {
          // O usuário ainda pode usar o formulário para entrar novamente.
        }
      }
    });
  } catch {
    showStatus("Não foi possível conectar ao serviço de autenticação. Verifique a conexão e tente novamente.", "error");
  }
}

setMode("login");
start();
