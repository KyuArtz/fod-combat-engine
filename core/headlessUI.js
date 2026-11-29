// Default UI for createBattle: prints nothing and never prompts. Headless battles
// must supply a player controller and a partyOrder. For terminal play pass
// `ui: createTerminalUI()` from ui/terminal.js; any object with the same shape
// (a GUI, a test double) works too.
function createHeadlessUI() {
  const noInput = () => {
    throw new Error("No interactive UI configured: pass `ui` (e.g. createTerminalUI()) or supply controllers.player and partyOrder.");
  };
  return {
    ask: () => Promise.reject(new Error("No interactive UI configured: pass `ui` to createBattle.")),
    close() {},
    showParty() {},
    showStatus() {},
    createBattleMenu: () => ({ chooseAction: noInput, showParty() {} }),
    createDeploymentSelector: () => ({
      selectFormation: noInput,
      selectFaction: noInput,
      selectMixedFormation: noInput,
    }),
  };
}

const UI_METHODS = ["ask", "close", "showParty", "showStatus", "createBattleMenu", "createDeploymentSelector"];

function validateUI(ui) {
  if (!ui || typeof ui !== "object") throw new TypeError("ui must be an object.");
  for (const method of UI_METHODS) {
    if (typeof ui[method] !== "function") throw new TypeError(`ui.${method} must be a function.`);
  }
  return ui;
}

module.exports = { createHeadlessUI, validateUI, UI_METHODS };
