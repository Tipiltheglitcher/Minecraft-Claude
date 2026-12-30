// Lance Chromium pour les tests, quelle que soit la machine.
// Par défaut : le Chromium de Playwright (npx playwright install chromium).
// Pour utiliser un autre Chrome ou Chromium déjà installé : CHROMIUM_PATH=/chemin/vers/chrome
import { existsSync } from 'node:fs';

export async function launchChromium(options = {}) {
  let chromium;
  try {
    ({ chromium } = await import('playwright'));
  } catch (e) {
    if (e.code !== 'ERR_MODULE_NOT_FOUND') throw e;
    console.error('Playwright est introuvable. Lancez d\'abord : npm install');
    process.exit(1);
  }
  const executablePath = process.env.CHROMIUM_PATH || undefined;
  if (executablePath ? !existsSync(executablePath) : !existsSync(chromium.executablePath())) {
    console.error(executablePath
      ? `CHROMIUM_PATH ne mène à aucun fichier : ${executablePath}`
      : 'Chromium est introuvable. Lancez d\'abord : npx playwright install chromium');
    process.exit(1);
  }
  return chromium.launch({ ...options, executablePath });
}
