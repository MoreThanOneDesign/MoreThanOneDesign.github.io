import { supabase } from "./services/supabase-client.js";


const loginForm = document.querySelector("#login-form");
const emailInput = document.querySelector("#login-email");
const passwordInput = document.querySelector("#login-password");
const loginButton = document.querySelector("#login-button");
const loginMessage = document.querySelector("#login-message");
const passwordToggle = document.querySelector("#password-toggle");


function showMessage(message, type = "error") {
    loginMessage.textContent = message;

    loginMessage.classList.remove(
        "is-error",
        "is-success"
    );

    loginMessage.classList.add(
        "is-visible",
        type === "success"
            ? "is-success"
            : "is-error"
    );
}


function clearMessage() {
    loginMessage.textContent = "";

    loginMessage.classList.remove(
        "is-visible",
        "is-error",
        "is-success"
    );
}


function setLoading(isLoading) {
    loginButton.disabled = isLoading;

    loginButton.textContent = isLoading
        ? "Signing in..."
        : "Sign in";
}


async function checkExistingSession() {
    const {
        data,
        error
    } = await supabase.auth.getSession();

    if (error) {
        console.error(
            "Could not check existing session:",
            error
        );

        return;
    }

    if (data.session) {
        window.location.replace("./dashboard.html");
    }
}


async function handleLogin(event) {
    event.preventDefault();

    clearMessage();

    const email = emailInput.value.trim();
    const password = passwordInput.value;

    if (!email || !password) {
        showMessage(
            "Enter your email address and password."
        );

        return;
    }

    setLoading(true);

    try {
        const {
            data,
            error
        } = await supabase.auth.signInWithPassword({
            email,
            password
        });

        if (error) {
            console.error(
                "Login error:",
                error
            );

            showMessage(
                "The email address or password is incorrect."
            );

            return;
        }

        if (!data.session) {
            showMessage(
                "No login session could be created. Please try again."
            );

            return;
        }

        showMessage(
            "Signed in successfully.",
            "success"
        );

        window.location.replace("./dashboard.html");

    } catch (error) {
        console.error(
            "Unexpected login error:",
            error
        );

        showMessage(
            "Something went wrong while signing in. Please try again."
        );

    } finally {
        setLoading(false);
    }
}


function togglePasswordVisibility() {
    const passwordIsHidden =
        passwordInput.type === "password";

    passwordInput.type =
        passwordIsHidden
            ? "text"
            : "password";

    passwordToggle.textContent =
        passwordIsHidden
            ? "Hide"
            : "Show";

    passwordToggle.setAttribute(
        "aria-label",
        passwordIsHidden
            ? "Hide password"
            : "Show password"
    );
}


loginForm.addEventListener(
    "submit",
    handleLogin
);

passwordToggle.addEventListener(
    "click",
    togglePasswordVisibility
);


checkExistingSession();