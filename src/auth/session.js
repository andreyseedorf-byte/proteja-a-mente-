import { initializeApp } from "firebase/app";
import { getAuth, onAuthStateChanged, signOut } from "firebase/auth";

const REFRESH_INTERVAL_MS = 45 * 60 * 1000;
let auth;
let refreshTimer;
let logoutInProgress = false;
let activeRenewal;

function currentRelativePath() {
  return `${window.location.pathname}${window.location.search}${window.location.hash}`;
}

async function renewWorkerSession(user) {
  if (!user || logoutInProgress) return;
  if (activeRenewal) return activeRenewal;
  activeRenewal = (async () => {
    const idToken = await user.getIdToken(true);
    if (logoutInProgress) return;
    const response = await fetch("/auth/session", {
      method: "POST",
      credentials: "same-origin",
      headers: { "content-type": "application/json" },
      cache: "no-store",
      body: JSON.stringify({ idToken, returnTo: currentRelativePath() }),
    });
    if (!response.ok) throw new Error("A sessão expirou.");
  })();
  try {
    await activeRenewal;
  } finally {
    activeRenewal = undefined;
  }
}

function addAccountBar() {
  if (document.querySelector(".pm-account-bar")) return;
  const bar = document.createElement("aside");
  bar.className = "pm-account-bar";
  bar.setAttribute("role", "region");
  bar.setAttribute("aria-label", "Sessão da conta");
  const state = document.createElement("div");
  state.className = "pm-account-state";
  const indicator = document.createElement("span");
  indicator.className = "pm-account-indicator";
  indicator.setAttribute("aria-hidden", "true");
  indicator.textContent = "✓";
  const copy = document.createElement("span");
  copy.className = "pm-account-copy";
  const title = document.createElement("strong");
  title.textContent = "Sessão ativa";
  const detail = document.createElement("span");
  detail.textContent = "Conta individual conectada";
  copy.append(title, detail);
  state.append(indicator, copy);
  const logout = document.createElement("button");
  logout.type = "button";
  logout.className = "pm-logout-button";
  logout.setAttribute("aria-label", "Sair da conta");
  logout.textContent = "Sair";
  logout.addEventListener("click", async () => {
    logout.disabled = true;
    logoutInProgress = true;
    if (refreshTimer) clearInterval(refreshTimer);
    try {
      if (activeRenewal) await activeRenewal.catch(() => {});
      await signOut(auth);
      const response = await fetch("/auth/logout", {
        method: "POST",
        credentials: "same-origin",
        headers: { "content-type": "application/json" },
        cache: "no-store",
        body: "{}",
      });
      if (!response.ok) throw new Error("O Worker não confirmou a remoção do cookie.");
      window.location.replace("/login.html");
    } catch {
      title.textContent = "Não foi possível sair";
      detail.textContent = "Tente novamente antes de fechar.";
      logout.textContent = "Tentar novamente";
      logout.setAttribute("aria-label", "Tentar novamente sair da conta");
      logout.disabled = false;
    }
  });
  bar.append(state, logout);
  document.body.prepend(bar);
}

async function start() {
  try {
    const configResponse = await fetch("/auth/config", { cache: "no-store" });
    const result = await configResponse.json();
    if (!configResponse.ok || !result.configured || !result.config) {
      window.location.replace("/login.html");
      return;
    }
    auth = getAuth(initializeApp(result.config));
    onAuthStateChanged(auth, async (user) => {
      if (!user) {
        if (logoutInProgress) return;
        window.location.replace(`/login.html?next=${encodeURIComponent(currentRelativePath())}`);
        return;
      }
      addAccountBar();
      try {
        await renewWorkerSession(user);
      } catch {
        if (!logoutInProgress) window.location.replace(`/login.html?next=${encodeURIComponent(currentRelativePath())}`);
        return;
      }
      if (logoutInProgress) return;
      if (refreshTimer) clearInterval(refreshTimer);
      refreshTimer = setInterval(() => {
        if (auth.currentUser) renewWorkerSession(auth.currentUser).catch(() => {
          if (!logoutInProgress) window.location.replace(`/login.html?next=${encodeURIComponent(currentRelativePath())}`);
        });
      }, REFRESH_INTERVAL_MS);
    });
  } catch {
    window.location.replace("/login.html");
  }
}

start();
