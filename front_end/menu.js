async function loadMenu() {
  const response = await fetch("menu.html");

  if (!response.ok) {
    throw new Error(`Impossibile caricare il menu: ${response.status}`);
  }

  document.body.insertAdjacentHTML("afterbegin", await response.text());

  const menu = document.querySelector("#menu-pre-partita");
  const battleInterface = document.querySelector("#interfaccia-battaglia");
  const startButton = document.querySelector("#avvia-battaglia");

  startButton.addEventListener("click", () => {
    menu.classList.add("menu-uscita");

    window.setTimeout(() => {
      menu.hidden = true;
      battleInterface.hidden = false;
      window.dispatchEvent(new CustomEvent("start-battle"));
    }, 220);
  });
}

loadMenu().catch((error) => console.error(error));
