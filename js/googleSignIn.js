const GOOGLE_CLIENT_ID = "560584095186-fcd3o89u0j9v93foh1bsqvedrqn1s4v2.apps.googleusercontent.com";
const STORAGE_KEY = "laLigaGoogleUser";

const AUTHOR_FIELDS = {
    author: "name",
    commentAuthor: "name",
    nameElm: "name",
    email: "email"
};

window.currentGoogleUser = loadStoredUser();

let googleReady = null;          // Promise, resolved when the Google script is initialised
let returnHash = "#articles";    // where "Continue" on the login page leads

function loadStoredUser() {
    try {
        return JSON.parse(sessionStorage.getItem(STORAGE_KEY)) || null;
    } catch (error) {
        return null;
    }
}

/* -------------------- filling the forms -------------------- */

function fillAuthorFields() {
    const user = window.currentGoogleUser;
    if (!user) return;

    Object.entries(AUTHOR_FIELDS).forEach(([fieldId, property]) => {
        const field = document.getElementById(fieldId);

        // fill every newly rendered form once, the user can still change it
        if (field && user[property] && !field.dataset.googleFilled) {
            field.value = user[property];
            field.dataset.googleFilled = "true";
        }
    });
}

// Forms are rendered by the router into #router-view -> watch for new forms.
function watchRenderedForms() {
    const routerView = document.getElementById("router-view");
    if (!routerView) return;

    new MutationObserver(fillAuthorFields).observe(routerView, {
        childList: true,
        subtree: true
    });
}

/* -------------------- UI -------------------- */

function setAvatar(elementId, user) {
    const avatar = document.getElementById(elementId);
    if (!avatar || !user) return;

    avatar.textContent = "";

    if (user.picture) {
        const img = document.createElement("img");
        img.src = user.picture;
        img.alt = "";
        img.referrerPolicy = "no-referrer";
        img.onerror = () => { avatar.textContent = initials(user.name); };
        avatar.appendChild(img);
    } else {
        avatar.textContent = initials(user.name);
    }
}

function initials(name) {
    return String(name || "?")
        .split(" ")
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part[0])
        .join("");
}

function setText(elementId, text) {
    const element = document.getElementById(elementId);
    if (element) element.textContent = text;
}

function setHidden(elementId, hidden) {
    const element = document.getElementById(elementId);
    if (element) element.hidden = hidden;
}

function updateAuthUi() {
    const user = window.currentGoogleUser;

    // header
    setHidden("header-login", Boolean(user));
    setHidden("header-user", !user);

    if (user) {
        setText("header-user-name", user.name);
        setAvatar("header-user-avatar", user);
    }

    // login page (exists only when #login is open)
    setHidden("login-signed-out", Boolean(user));
    setHidden("login-signed-in", !user);

    if (user) {
        setText("login-user-name", user.name);
        setText("login-user-email", user.email);
        setAvatar("login-user-avatar", user);
    }

    const continueLink = document.getElementById("login-continue");
    if (continueLink) continueLink.href = returnHash;
}

/* -------------------- sign in / sign out -------------------- */

function decodeJwtPayload(token) {
    const base64 = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    const bytes = Uint8Array.from(atob(base64), (ch) => ch.charCodeAt(0));
    return JSON.parse(new TextDecoder().decode(bytes));
}

function handleCredentialResponse(response) {
    try {
        const data = decodeJwtPayload(response.credential);

        window.currentGoogleUser = {
            name: data.name || `${data.given_name || ""} ${data.family_name || ""}`.trim(),
            email: data.email || "",
            picture: data.picture || ""
        };

        sessionStorage.setItem(STORAGE_KEY, JSON.stringify(window.currentGoogleUser));

        updateAuthUi();
        fillAuthorFields(); // a form may already be open
    } catch (error) {
        console.error("Could not read Google user data:", error);
        setText("google-user-status", "Google sign-in failed. Please try again.");
    }
}

function signOut() {
    if (window.google?.accounts?.id) {
        window.google.accounts.id.disableAutoSelect();
    }

    window.currentGoogleUser = null;
    sessionStorage.removeItem(STORAGE_KEY);
    updateAuthUi();

    // the Google button must be drawn again on the login page
    renderGoogleButton();
}

function loadGoogleScript() {
    return new Promise((resolve, reject) => {
        if (window.google?.accounts?.id) {
            resolve();
            return;
        }

        const script = document.createElement("script");
        script.src = "https://accounts.google.com/gsi/client";
        script.async = true;
        script.defer = true;
        script.onload = resolve;
        script.onerror = () => reject(new Error("Could not load Google Sign-In."));
        document.head.appendChild(script);
    });
}

function renderGoogleButton() {
    if (!googleReady) return;

    googleReady
        .then(() => {
            const signInBox = document.getElementById("google-signin");
            if (!signInBox) return;

            signInBox.innerHTML = "";
            window.google.accounts.id.renderButton(signInBox, {
                type: "standard",
                theme: "filled_black",
                size: "large",
                shape: "pill",
                text: "continue_with",
                logo_alignment: "left",
                width: 280
            });
        })
        .catch((error) => {
            console.error(error);
            setText("google-user-status", "Google Sign-In could not be loaded.");
        });
}

/* -------------------- login page (route #login) -------------------- */

export function renderLoginPage(targetElm) {
    document.getElementById(targetElm).innerHTML =
        document.getElementById("template-login").innerHTML;

    document.getElementById("login-signout")?.addEventListener("click", signOut);

    updateAuthUi();
    renderGoogleButton();
}

/* -------------------- start -------------------- */

export function initGoogleSignIn() {
    const signOutBtn = document.getElementById("google-signout");

    if (signOutBtn) {
        signOutBtn.addEventListener("click", signOut);
    }

    // remember the last page before #login, "Continue" goes back there
    window.addEventListener("hashchange", (event) => {
        const oldHash = new URL(event.oldURL).hash;
        if (oldHash && !oldHash.startsWith("#login")) {
            returnHash = oldHash;
        }
    });

    watchRenderedForms();
    updateAuthUi();
    fillAuthorFields();

    googleReady = loadGoogleScript().then(() => {
        window.google.accounts.id.initialize({
            client_id: GOOGLE_CLIENT_ID,
            callback: handleCredentialResponse,
            auto_select: false
        });
    });

    // login page may already be open (page opened directly on #login)
    renderGoogleButton();
}