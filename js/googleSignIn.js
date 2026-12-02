const GOOGLE_CLIENT_ID = "560584095186-fcd3o89u0j9v93foh1bsqvedrqn1s4v2.apps.googleusercontent.com";
const STORAGE_KEY = "laLigaGoogleUser";

const AUTHOR_FIELDS = {
    author: "name",         
    commentAuthor: "name", 
    nameElm: "name",     
    email: "email"       
};

window.currentGoogleUser = loadStoredUser();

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

function updateAuthUi() {
    const user = window.currentGoogleUser;
    const status = document.getElementById("google-user-status");
    const signInBox = document.getElementById("google-signin");
    const signOutBtn = document.getElementById("google-signout");

    if (status) {
        status.textContent = user
            ? `Signed in as ${user.name}`
            : "You are not signed in.";
    }
    if (signInBox) signInBox.hidden = Boolean(user);
    if (signOutBtn) signOutBtn.hidden = !user;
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
            email: data.email || ""
        };

        sessionStorage.setItem(STORAGE_KEY, JSON.stringify(window.currentGoogleUser));

        updateAuthUi();
        fillAuthorFields(); // a form may already be open
    } catch (error) {
        console.error("Could not read Google user data:", error);
        window.alert("Google sign-in failed. Please try again.");
    }
}

function signOut() {
    if (window.google?.accounts?.id) {
        window.google.accounts.id.disableAutoSelect();
    }

    window.currentGoogleUser = null;
    sessionStorage.removeItem(STORAGE_KEY);
    updateAuthUi();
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

export async function initGoogleSignIn() {
    const signInBox = document.getElementById("google-signin");
    const signOutBtn = document.getElementById("google-signout");

    if (!signInBox || !signOutBtn) {
        console.error("Google Sign-In elements were not found in index.html.");
        return;
    }

    signOutBtn.addEventListener("click", signOut);
    watchRenderedForms();
    updateAuthUi();
    fillAuthorFields();

    try {
        await loadGoogleScript();

        window.google.accounts.id.initialize({
            client_id: GOOGLE_CLIENT_ID,
            callback: handleCredentialResponse,
            auto_select: false
        });

        window.google.accounts.id.renderButton(signInBox, {
            type: "standard",
            theme: "outline",
            size: "medium",
            text: "signin_with"
        });
    } catch (error) {
        console.error(error);
        document.getElementById("google-user-status").textContent =
            "Google Sign-In could not be loaded.";
    }
}