const savedLinksKey = "savedLinks";

function addLinkToLocalStorage(newLink) {
  let savedLinks = readLocalStorageToArray(savedLinksKey);
  if (savedLinks === null) {
    savedLinks = [newLink];
  } else if (!savedLinks.some((portal) => portal.primaryURL === newLink.primaryURL)) {
    // don't save the same link twice
    savedLinks.push(newLink);
  }

  writeArrayToLocalStorage(savedLinksKey, savedLinks);
}

function removeLinkFromLocalStorage(link) {
  currentLinks = readLocalStorageToArray(savedLinksKey);
  newLinks = currentLinks.filter((portal) => {
    return portal.primaryURL != link;
  });
  writeArrayToLocalStorage(savedLinksKey, newLinks);
}

function readLocalStorageToArray(key) {
  try {
    localStorageArray = JSON.parse(localStorage.getItem(key));
  } catch (e) {
    localStorageArray = null;
  }
  return localStorageArray;
}

function writeArrayToLocalStorage(key, arr) {
  localStorage.setItem(key, JSON.stringify(arr));
}

// Same shortened link text as the portal pages
function shortUrlText(url) {
  let text = url.replace(/^https?:\/\//i, "");
  return text.length > 48 ? text.substring(0, 45) + "…" : text;
}

function exportSavedLinks() {
  const savedLinks = readLocalStorageToArray(savedLinksKey) || [];
  const blob = new Blob([JSON.stringify(savedLinks, null, 2)], { type: "application/json" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = "msportals-favourites.json";
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(link.href);
}

function importSavedLinks(file) {
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const imported = JSON.parse(reader.result);
      if (!Array.isArray(imported)) throw new Error("not a list");
      imported
        .filter((portal) => portal && typeof portal.primaryURL === "string" && /^https?:\/\//i.test(portal.primaryURL) && portal.portalName)
        .forEach((portal) => {
          // only keep http(s) secondary links from an imported file
          if (Array.isArray(portal.secondaryURLs)) {
            portal.secondaryURLs = portal.secondaryURLs.filter((s) => s && typeof s.url === "string" && /^https?:\/\//i.test(s.url));
          } else {
            delete portal.secondaryURLs;
          }
          addLinkToLocalStorage(portal);
        });
      window.location.reload(); // shows the new links with the B2B Tenant ID filled in
    } catch (e) {
      alert("That file doesn't look like an msportals.io favourites export.");
    }
  };
  reader.readAsText(file);
}

function generateSavedLinksToolbar(entry, hasLinks) {
  const toolbar = document.createElement("div");
  toolbar.className = "favourites-toolbar";

  if (hasLinks) {
    const exportButton = document.createElement("button");
    exportButton.type = "button";
    exportButton.className = "btn";
    exportButton.textContent = "Export favourites";
    exportButton.addEventListener("click", exportSavedLinks);
    toolbar.appendChild(exportButton);
  }

  const importLabel = document.createElement("label");
  importLabel.className = "btn";
  importLabel.textContent = "Import favourites";
  const importInput = document.createElement("input");
  importInput.type = "file";
  importInput.accept = "application/json,.json";
  importInput.className = "visually-hidden";
  importInput.addEventListener("change", () => {
    if (importInput.files.length > 0) importSavedLinks(importInput.files[0]);
  });
  importLabel.appendChild(importInput);
  toolbar.appendChild(importLabel);

  entry.appendChild(toolbar);
}

// One saved link, laid out like a row on the portal pages
function createSavedLinkRow(portal) {
  const portalRow = document.createElement("div");
  portalRow.classList = "portal";

  const portalRowName = document.createElement("span");
  portalRowName.classList = "portal-name";

  const portalRemove = document.createElement("button");
  portalRemove.type = "button";
  portalRemove.classList = "portal-remove";
  portalRemove.dataset.href = portal.primaryURL;
  portalRemove.title = "Remove from favourites";
  portalRemove.setAttribute("aria-label", "Remove " + portal.portalName + " from favourites");
  portalRemove.innerText = "➖";
  portalRemove.addEventListener("click", () => {
    removeLinkFromLocalStorage(portal.primaryURL);
    afterSavedLinkRemoved(portalRow);
  });

  portalRowName.appendChild(portalRemove);
  portalRowName.appendChild(document.createTextNode(" " + portal.portalName));

  portalRow.appendChild(portalRowName);

  if (portal.note) {
    const portalNote = document.createElement("span");
    portalNote.classList = "portal-note";
    portalNote.textContent = " " + portal.note;
    portalRowName.appendChild(portalNote);
  }

  const portalDetails = document.createElement("div");
  portalDetails.classList = "portal-details";

  const portalCopy = document.createElement("button");
  portalCopy.type = "button";
  portalCopy.classList = "portal-copy";
  portalCopy.dataset.url = portal.primaryURL;
  portalCopy.title = "Copy link";
  portalCopy.setAttribute("aria-label", "Copy link to " + portal.portalName);
  portalCopy.textContent = "⧉";
  portalDetails.appendChild(portalCopy);

  const portalURLSpan = document.createElement("span");
  portalURLSpan.classList = "portal-url";

  const portalURL = document.createElement("a");
  portalURL.href = portal.primaryURL;
  portalURL.target = "_blank";
  portalURL.title = portal.primaryURL;
  portalURL.innerText = shortUrlText(portal.primaryURL);

  portalURLSpan.appendChild(portalURL);
  portalDetails.appendChild(portalURLSpan);

  if (portal.menu && portal.secondaryURLs) {
    portalDetails.appendChild(createPortalMenu(portal));
  } else if (portal.secondaryURLs) {
    const portalSecondaryURLs = document.createElement("span");
    portalSecondaryURLs.classList = "portal-secondary-urls";
    portalSecondaryURLs.innerHTML = "&ensp;• ";

    portal.secondaryURLs.forEach((url) => {
      const secondaryURL = document.createElement("a");
      secondaryURL.classList.add("btn-secondary", "btn");
      if (url.icon === "B2B") secondaryURL.classList.add("btn-B2B"); // the B2B Tenant ID box fills these in
      secondaryURL.href = url.url;
      secondaryURL.target = "_blank";
      secondaryURL.innerText = url.icon;
      portalSecondaryURLs.appendChild(secondaryURL);
    });

    portalDetails.appendChild(portalSecondaryURLs);
  }

  portalRow.appendChild(portalDetails);
  return portalRow;
}

// Take the row off the page, along with its group if that was the last one in it
function afterSavedLinkRemoved(row) {
  const group = row.closest(".portal-group");
  row.remove();
  if (!group.querySelector(".portal")) group.remove();
  const count = group.querySelector(".group-count");
  if (count) count.dataset.count = group.querySelectorAll(".portal").length;
  // the favourites page explains how to add links once there are none left
  if (!document.getElementById("search") && !document.querySelector(".portal-group")) {
    removeSavedLinksHTML();
    generateSavedLinksHTML();
  }
}

// The home page starts with the visitor's saved links, if there are any. Called as the page is read, so nothing moves later.
function showSavedLinksOnHome(marker) {
  const savedLinks = readLocalStorageToArray(savedLinksKey);
  if (!Array.isArray(savedLinks) || savedLinks.length === 0) return;

  const group = document.createElement("div");
  group.className = "portal-group saved-links";
  group.innerHTML =
    '<h2><button type="button" class="group-toggle" aria-label="Show or hide Your Saved Links"><span class="group-toggle-icon" aria-hidden="true"></span></button>' +
    'Your Saved Links<span class="group-count"></span></h2>';
  group.querySelector(".group-count").dataset.count = savedLinks.length;
  savedLinks.forEach((portal) => group.appendChild(createSavedLinkRow(portal)));
  marker.before(group);
  startGroup(group);
}

function generateSavedLinksHTML() {
  let savedLinks = readLocalStorageToArray(savedLinksKey);
  const entry = document.getElementsByClassName("entry")[0];

  if (savedLinks != null && savedLinks.length > 0) {
    generateSavedLinksToolbar(entry, true);
    let groups = new Set(savedLinks.map((i) => i.groupName));

    groups.forEach((group) => {
      let groupPortals = savedLinks.filter(
        (portal) => portal.groupName === group
      );

      let portalGroup = document.createElement("div");
      portalGroup.classList = "portal-group";
      entry.appendChild(portalGroup);

      let heading = document.createElement("h2");
      heading.innerText = groupPortals[0].groupName;
      portalGroup.appendChild(heading);

      groupPortals.forEach((portal) => {
        portalGroup.appendChild(createSavedLinkRow(portal));
      });
    });

    applyMenuPicks();
  } else {
    entry.innerHTML = "You haven't added any links for your favorites page.<br/>"
    entry.innerHTML += "Click the <span style='color: red;'>❤</span> next to a portal name to add some, then come back!<br/>";
    generateSavedLinksToolbar(entry, false);
  }
}

// --- Drop-down menus, e.g. one address per region ---------------------------
// The last pick is kept in this browser only: { "region|first link in the menu": "picked link" }
const menuPicksKey = "menuPicks";

// Same markup as _includes/portal.html
function createPortalMenu(portal) {
  const menu = document.createElement("details");
  menu.className = "portal-menu";
  menu.dataset.menu = portal.menu;
  const summary = document.createElement("summary");
  summary.className = "btn-secondary btn";
  menu.appendChild(summary);
  const list = document.createElement("span");
  list.className = "portal-menu-list";
  portal.secondaryURLs.forEach((url) => {
    const link = document.createElement("a");
    link.href = url.url;
    link.target = "_blank";
    link.textContent = url.icon;
    list.appendChild(link);
  });
  menu.appendChild(list);
  return menu;
}

function menuKey(menu) {
  return menu.dataset.menu + "|" + menu.querySelector("a").href;
}

// Point each row's main link at the last pick, or hide it until something is picked
function applyMenuPicks() {
  const picks = readLocalStorageToArray(menuPicksKey) || {};
  document.querySelectorAll(".portal-menu").forEach((menu) => {
    const row = menu.closest(".portal");
    const picked = Array.from(menu.querySelectorAll("a")).find((a) => a.href === picks[menuKey(menu)]);
    menu.querySelectorAll("a").forEach((a) => {
      if (a === picked) a.setAttribute("aria-current", "true");
      else a.removeAttribute("aria-current");
    });
    menu.querySelector("summary").textContent = picked ? picked.textContent : "Pick a " + menu.dataset.menu;
    row.querySelector(".portal-url").hidden = !picked;
    const copy = row.querySelector(".portal-copy");
    copy.hidden = !picked;
    if (picked) {
      const link = row.querySelector(".portal-url a");
      link.href = picked.href;
      link.title = picked.href;
      link.textContent = shortUrlText(picked.href);
      if (copy.dataset.url) copy.dataset.url = picked.href;
    }
  });
}

function rememberMenuPick(event) {
  const link = event.target.closest(".portal-menu-list a");
  if (!link || event.button > 1) return; // not a right-click
  const menu = link.closest(".portal-menu");
  const picks = readLocalStorageToArray(menuPicksKey) || {};
  picks[menuKey(menu)] = link.href;
  try {
    writeArrayToLocalStorage(menuPicksKey, picks);
  } catch (e) {
    // storage is blocked: the link still opens
  }
  // after the click has opened the link
  setTimeout(() => {
    menu.open = false;
    applyMenuPicks();
  }, 0);
}

document.addEventListener("DOMContentLoaded", applyMenuPicks);
document.addEventListener("click", rememberMenuPick);
document.addEventListener("auxclick", rememberMenuPick);
// Close an open menu on Escape or a click elsewhere
document.addEventListener("click", (event) => {
  document.querySelectorAll(".portal-menu[open]").forEach((menu) => {
    if (!menu.contains(event.target)) menu.open = false;
  });
});
document.addEventListener("keydown", (event) => {
  if (event.key !== "Escape") return;
  document.querySelectorAll(".portal-menu[open]").forEach((menu) => {
    menu.open = false;
    menu.querySelector("summary").focus();
  });
});

function removeSavedLinksHTML() {
  document.getElementsByClassName("entry")[0].innerHTML = "";
}
