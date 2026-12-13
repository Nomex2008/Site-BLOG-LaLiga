import Router from "./paramHashRouter.js";
import Routes from "./routes.js";

import DropdownMenuControl from "./dropdownMenuControl.js";
import { initGoogleSignIn } from "./googleSignIn.js";
import initRevealOnScroll from "./revealOnScroll.js";

window.drMenuCntrl = new DropdownMenuControl("menuIts", "menuTitle", "mnShow");

initRevealOnScroll("router-view");

window.router = new Router(Routes, "welcome");

initGoogleSignIn();

function highlightMenuLink() {
    const page = (window.location.hash.slice(1).split("/")[0]) || "welcome";

    const pageForMenu = ["article", "artEdit", "artDelete"].includes(page)
        ? "articles"
        : page;

    document.querySelectorAll(".menu-link").forEach((link) => {
        link.classList.toggle(
            "menu-link-active",
            link.getAttribute("href") === `#${pageForMenu}`
        );
    });
}

window.addEventListener("hashchange", () => {
    highlightMenuLink();
    window.scrollTo({ top: 0, behavior: "smooth" });
});

highlightMenuLink();

const header = document.getElementById("header");

window.addEventListener("scroll", () => {
    header.classList.toggle("header-scrolled", window.scrollY > 10);
});