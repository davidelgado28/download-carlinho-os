"use strict";

const GITHUB_REPO = "SEU-USUARIO/CarlinhoOS";

const REPO_URL = `https://github.com/${GITHUB_REPO}`;
const API_URL = `https://api.github.com/repos/${GITHUB_REPO}/releases/latest`;
const EDITIONS = {
  golden: "CarlinhoOS-Golden.iso",
  diamond: "CarlinhoOS-Diamond.iso",
};

const byId = (id) => document.getElementById(id);

byId("repo-link").href = REPO_URL;

function setButton(edition, label, url, message) {
  const button = byId(`btn-download-${edition}`);
  button.textContent = label;
  button.disabled = false;
  button.onclick = () => {
    byId(`status-${edition}`).textContent = message;
    window.location.assign(url);
  };
}

function showFallback(edition, path, label) {
  byId(`size-${edition}`).textContent = "indisponível";
  setButton(edition, label, `${REPO_URL}/${path}`, "Abrindo o GitHub…");
}

async function loadRelease() {
  const status = byId("release-status");
  try {
    const response = await fetch(API_URL, {
      headers: { Accept: "application/vnd.github+json" },
      signal: AbortSignal.timeout?.(10000),
    });
    if (!response.ok) {
      const error = new Error(`HTTP ${response.status}`);
      error.status = response.status;
      throw error;
    }

    const release = await response.json();
    const date = new Date(release.published_at).toLocaleDateString("pt-BR");
    status.textContent = `Versão mais recente: ${release.tag_name}`;

    for (const [edition, fileName] of Object.entries(EDITIONS)) {
      byId(`version-${edition}`).textContent = release.tag_name;
      byId(`date-${edition}`).textContent = date;

      const asset = release.assets.find((item) => item.name === fileName);
      if (!asset) {
        showFallback(edition, "releases", "Ver arquivos da versão");
        byId(`status-${edition}`).textContent = `${fileName} ainda não está nesta versão.`;
        continue;
      }

      const sizeMB = asset.size / (1024 * 1024);
      byId(`size-${edition}`).textContent =
        `${sizeMB.toLocaleString("pt-BR", { maximumFractionDigits: 1 })} MB`;
      const name = edition === "golden" ? "Golden" : "Diamond";
      setButton(edition, `Baixar ${name}`, asset.browser_download_url,
        `Download de ${fileName} iniciado. Acompanhe no navegador.`);
    }
  } catch (error) {
    console.warn("Não foi possível carregar a release:", error);
    const noRelease = error.status === 404;
    status.textContent = noRelease
      ? "Ainda não há uma versão publicada. Acompanhe a compilação na aba Actions."
      : "Não foi possível consultar o GitHub agora. Veja os arquivos na aba Releases.";

    const path = noRelease ? "actions" : "releases";
    const label = noRelease ? "Acompanhar compilação" : "Abrir Releases";
    Object.keys(EDITIONS).forEach((edition) => showFallback(edition, path, label));
  }
}

let copyTimer;

byId("btn-copy").addEventListener("click", async (event) => {
  const button = event.currentTarget;
  const code = byId("qemu-command");
  const status = byId("copy-status");
  try {
    await navigator.clipboard.writeText(code.textContent.trim());
    button.textContent = "Copiado!";
    status.textContent = "";
    clearTimeout(copyTimer);
    copyTimer = setTimeout(() => (button.textContent = "Copiar comando"), 2000);
  } catch {
    window.getSelection().selectAllChildren(code);
    status.textContent = "Não deu para copiar automaticamente. O comando está selecionado: use Ctrl+C.";
  }
});

loadRelease();
