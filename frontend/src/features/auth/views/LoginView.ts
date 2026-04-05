import { renderWelcomeView } from "@/features/home/views/WelcomeView";
import { HomeAnimation } from "@/features/home/views/WelcomeAnimation";
import {
  getSelectedLanguage,
  TRANSLATIONS,
} from "@/features/translations/translations";

export function renderLoginForm() {
  return `
    <div class="page-wrapper center-content">
      <canvas id="welcome-bg-canvas" class="welcome-bg-canvas"></canvas>
      <div class="welcome-menu">
        <div class="welcome-content">
          <h2 class="game-title">${
            TRANSLATIONS[getSelectedLanguage()].auth.login_title
          }</h2>
          <form class="login-form" id="login-form">
            <input type="text" id="login" class="input-arcade" placeholder="${
              TRANSLATIONS[getSelectedLanguage()].auth
                .email_or_username_placeholder
            }" required /><br>
            <input type="password" id="password" class="input-arcade" placeholder="${
              TRANSLATIONS[getSelectedLanguage()].auth.password_placeholder
            }" required /><br>
          </form>
          <div class="action-buttons">
            <div id="login-error" class="form-error"></div>
            <span class="btn" id="login-btn">${
              TRANSLATIONS[getSelectedLanguage()].auth.login_button
            }</span>
            <span class="btn btn-back" id="back-btn">${
              TRANSLATIONS[getSelectedLanguage()].auth.back_button
            }</span>
          </div>

          <!-- Modal 2FA -->
          <div id="modal-2fa" class="modal hidden">
          <div class="modal-content">
            <h2 class="modal-title">
              ${TRANSLATIONS[getSelectedLanguage()].auth.enter_2fa_code}
            </h2>
            <input
              id="code-2fa"
              class="input-arcade"
              placeholder="${
                TRANSLATIONS[getSelectedLanguage()].auth.six_digit_code
              }"
            />
            <div id="error-2fa" class="form-error"></div>
            <div class="modal-buttons">
              <button id="submit-2fa" class="btn btn-save">
                ${TRANSLATIONS[getSelectedLanguage()].auth.verify_button}
              </button>
              <button id="cancel-2fa" class="btn btn-cancel">
                ${TRANSLATIONS[getSelectedLanguage()].auth.cancel_button}
              </button>
            </div>
          </div>
        </div>
    </div>
  `;
}

let tempToken = "";
const PUBLIC_URL = import.meta.env.VITE_API_URL;

export function setupLoginFormButtons() {
  const loginBtn = document.getElementById("login-btn");
  const backBtn = document.getElementById("back-btn");
  const errorBox = document.getElementById("login-error");
  const canvas = document.getElementById(
    "welcome-bg-canvas"
  ) as HTMLCanvasElement;
  let animation: HomeAnimation | undefined;

  if (canvas) {
    animation = new HomeAnimation(canvas);
    animation.start();
  }

  const modal = document.getElementById("modal-2fa")!;
  const submit2FA = document.getElementById("submit-2fa")!;
  const cancel2FA = document.getElementById("cancel-2fa")!;
  const error2FA = document.getElementById("error-2fa")!;
  const input2FA = document.getElementById("code-2fa") as HTMLInputElement;

  const showLoginError = (msg: string) => {
    if (errorBox) errorBox.textContent = msg;
  };

  const show2FAError = (msg: string) => {
    error2FA.textContent = msg;
  };

  // Function to translate backend error messages
  const translateError = (errorMessage: string) => {
    const t = TRANSLATIONS[getSelectedLanguage()];
    
    // Map backend error messages to translation keys
    if (errorMessage.includes("Password must be at least 8 characters long")) {
      return t.login_menu.errors.invalid_credentials;  // For login, password length error is treated as invalid credentials
    }
    if (errorMessage.includes("Invalid email format")) {
      return t.signup_menu.errors.invalid_email_format;
    }
    if (errorMessage.includes("Email or pseudo is required")) {
      return t.signup_menu.errors.login_required;
    }
    if (errorMessage.includes("Invalid credentials")) {
      return t.login_menu.errors.invalid_credentials;
    }
    
    // If no match found, return the original message or a fallback
    return errorMessage || t.auth.unknown_error;
  };

  const reset2FAModal = () => {
    modal.classList.add("hidden");
    show2FAError("");
    input2FA.value = "";
    input2FA.blur();
    tempToken = "";
  };

  submit2FA.addEventListener("click", async () => {
    const code = input2FA.value.trim();
    if (!code) {
      show2FAError(TRANSLATIONS[getSelectedLanguage()].auth.please_enter_2fa);
      return;
    }

    try {
      const res = await fetch(`${PUBLIC_URL}/auth/2fa/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${tempToken}`,
        },
        body: JSON.stringify({ code }),
      });

      const finalData = await res.json();

      if (!res.ok) {
        show2FAError(translateError(finalData.error));
        return;
      }

      localStorage.setItem("token", finalData.token);
      localStorage.setItem("user", JSON.stringify(finalData.user));
      window.location.href = "/";
    } catch (err) {
      // console.error(err);
      show2FAError(TRANSLATIONS[getSelectedLanguage()].auth.something_wrong);
    }
  });

  cancel2FA.addEventListener("click", () => {
    reset2FAModal();
  });

  // Handle Enter key for 2FA input
  input2FA.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      submit2FA.click();
    }
  });

  // Handle Enter key forx login form inputs
  const loginInput = document.getElementById("login") as HTMLInputElement;
  const passwordInput = document.getElementById("password") as HTMLInputElement;
  
  [loginInput, passwordInput].forEach(input => {
    if (input) {
      input.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          loginBtn?.click();
        }
      });
    }
  });

  loginBtn?.addEventListener("click", async () => {
    const login = (
      document.getElementById("login") as HTMLInputElement
    )?.value.trim();
    const password = (document.getElementById("password") as HTMLInputElement)
      ?.value;

    if (!login || !password) {
      showLoginError(TRANSLATIONS[getSelectedLanguage()].auth.fill_all_fields);
      return;
    }

    try {
      const response = await fetch(`${PUBLIC_URL}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ login, password }),
      });

      const data = await response.json();

      if (!response.ok) {
        showLoginError(translateError(data.error));
        return;
      }

      if (data.requires_2fa) {
        tempToken = data.temp_token;
        modal.classList.remove("hidden");
        show2FAError("");
        input2FA.focus();
        return;
      }

      localStorage.setItem("token", data.token);
      localStorage.setItem("user", JSON.stringify(data.user));
      window.location.href = "/";
    } catch (err) {
      // console.error(err);
      showLoginError(TRANSLATIONS[getSelectedLanguage()].auth.login_failed);
    }
  });

  backBtn?.addEventListener("click", () => {
    const page = document.getElementById("page-content");
    if (page) {
      if (animation) animation.stop();
      renderWelcomeView();
    }
  });
}
