import { renderWelcomeView } from "@/features/home/views/WelcomeView";
import { getSelectedLanguage, TRANSLATIONS } from "@/features/translations/translations";

export function renderRegisterForm() {
  return `
    <div class="page-wrapper center-content">
      <div class="welcome-menu-signUP">
        <div class="welcome-content">
          <h2 class="game-title">${TRANSLATIONS[getSelectedLanguage()].auth.signup_title}</h2>

          <input type="text" id="pseudo" class="input-arcade" placeholder="${TRANSLATIONS[getSelectedLanguage()].auth.username_placeholder}" required /><br>
          <input type="email" id="email" class="input-arcade" placeholder="${TRANSLATIONS[getSelectedLanguage()].auth.email_placeholder}" required /><br>
          <input type="password" id="password" class="input-arcade" placeholder="${TRANSLATIONS[getSelectedLanguage()].auth.password_placeholder}" required /><br>
          <input type="password" id="confirm-password" class="input-arcade" placeholder="${TRANSLATIONS[getSelectedLanguage()].auth.repeat_password_placeholder}" required /><br>

          <select id="language" class="input-arcade">
            <option value="" disabled selected>${TRANSLATIONS[getSelectedLanguage()].auth.language_select}</option>
            <option value="fr">${TRANSLATIONS[getSelectedLanguage()].auth.language_french}</option>
            <option value="en">${TRANSLATIONS[getSelectedLanguage()].auth.language_english}</option>
            <option value="es">${TRANSLATIONS[getSelectedLanguage()].auth.language_spanish}</option>
            <option value="pt">${TRANSLATIONS[getSelectedLanguage()].auth.language_portuguese}</option>
            <option value="qc">${TRANSLATIONS[getSelectedLanguage()].auth.language_quebecois}</option>
          </select>

          <div class="avatar-picker">
            <img id="avatar-preview" src="/assets/img/no_picture_profile.png" alt="avatar preview" class="avatar-logo avatar-margin" style="cursor: pointer;" /><br>
            <input type="file" id="avatar" accept="image/*" style="display: none;" />
          </div>

          <div class="action-buttons">
            <div id="register-error" class="form-error"></div>
            <span class="btn" id="register-btn">${TRANSLATIONS[getSelectedLanguage()].auth.signup_button}</span>
            <span class="btn btn-back" id="back-btn">${TRANSLATIONS[getSelectedLanguage()].auth.back_button}</span>
          </div>
        </div>
      </div>
    </div>
  `;
}

export function setupRegisterFormButtons() {
  const registerBtn = document.getElementById("register-btn");
  const backBtn = document.getElementById("back-btn");
  const errorBox = document.getElementById("register-error");

  const fileInput = document.getElementById("avatar") as HTMLInputElement;
  const imgPreview = document.getElementById("avatar-preview") as HTMLImageElement;
  
  // Rendre l'image cliquable pour déclencher la sélection de fichier
  imgPreview?.addEventListener("click", () => {
    fileInput?.click();
  });

  // Ajouter l'effet hover pour changer l'image
  if (imgPreview) {
    const animatedSrc = "/assets/img/no_picture_profile_anim.png";
    
    imgPreview.addEventListener("mouseenter", () => {
      if (imgPreview.src.includes("no_picture_profile.png")) {
        imgPreview.src = animatedSrc;
      }
    });
    
    imgPreview.addEventListener("mouseleave", () => {
      if (imgPreview.src.includes("no_picture_profile_anim.png")) {
        imgPreview.src = "/assets/img/no_picture_profile.png";
      }
    });
  }

  fileInput?.addEventListener("change", () => {
    const file = fileInput.files?.[0];
    if (file) {
      const url = URL.createObjectURL(file);
      imgPreview.src = url;
      imgPreview.onload = () => URL.revokeObjectURL(url);
      // Ne pas afficher le nom du fichier puisque fileStatus est masqué
    } else {
      // Restaurer l'image par défaut
      imgPreview.src = new URL("/assets/img/no_picture_profile.png", import.meta.url).pathname;
    }
  });

  const showError = (msg: string) => {
    if (errorBox) {
      errorBox.textContent = msg;
      errorBox.style.color = "red";
    }
  };

  const showSuccess = (msg: string) => {
    if (errorBox) {
      errorBox.textContent = msg;
      errorBox.style.color = "green";
    }
  };

  // Function to translate backend error messages
  const translateError = (errorMessage: string) => {
    const t = TRANSLATIONS[getSelectedLanguage()];
    
    // Map backend error messages to translation keys
    if (errorMessage.includes("Password must be at least 8 characters long")) {
      return t.signup_menu.errors.password_too_short;
    }
    if (errorMessage.includes("Password must be at most 100 characters long")) {
      return t.signup_menu.errors.password_too_long;
    }
    if (errorMessage.includes("Invalid email format")) {
      return t.signup_menu.errors.invalid_email_format;
    }
    if (errorMessage.includes("Pseudo must be at least 3 characters long")) {
      return t.signup_menu.errors.username_too_short;
    }
    if (errorMessage.includes("Pseudo must be at most 20 characters long")) {
      return t.signup_menu.errors.username_too_long;
    }
    if (errorMessage.includes("Pseudo can only contain letters, numbers, underscores and hyphens")) {
      return t.signup_menu.errors.username_invalid_chars;
    }
    if (errorMessage.includes("Email or pseudo is required")) {
      return t.signup_menu.errors.login_required;
    }
    if (errorMessage.includes("Email already in use")) {
      return t.signup_menu.errors.email_already_in_use;
    }
    if (errorMessage.includes("Username already in use")) {
      return t.signup_menu.errors.username_already_in_use;
    }
    
    // If no match found, return the original message or a fallback
    return errorMessage || t.auth.unknown_error;
  };

  // Handle Enter key for registration form inputs
  const formInputs = [
    document.getElementById("pseudo") as HTMLInputElement,
    document.getElementById("email") as HTMLInputElement,
    document.getElementById("password") as HTMLInputElement,
    document.getElementById("confirm-password") as HTMLInputElement
  ];
  
  formInputs.forEach(input => {
    if (input) {
      input.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          registerBtn?.click();
        }
      });
    }
  });

  registerBtn?.addEventListener("click", async () => {
    const pseudo = (document.getElementById("pseudo") as HTMLInputElement).value.trim();
    const email = (document.getElementById("email") as HTMLInputElement).value.trim();
    const password = (document.getElementById("password") as HTMLInputElement).value;
    const confirmPassword = (document.getElementById("confirm-password") as HTMLInputElement).value;
    const language = (document.getElementById("language") as HTMLSelectElement).value;

    // Validation pour empêcher la sélection d'une langue invalide
    if (!language || language === "") {
      showError(TRANSLATIONS[getSelectedLanguage()].auth.invalid_language_selection);
      return;
    }
    const avatarFile = (document.getElementById("avatar") as HTMLInputElement)?.files?.[0];

    if (!pseudo || !email || !password || !confirmPassword) {
      showError(TRANSLATIONS[getSelectedLanguage()].auth.all_fields_required);
      return;
    }

    if (password !== confirmPassword) {
      showError(TRANSLATIONS[getSelectedLanguage()].auth.passwords_not_match);
      return;
    }

    if (avatarFile && avatarFile.size > 1_000_000) {
      showError(TRANSLATIONS[getSelectedLanguage()].auth.avatar_too_heavy);
      return;
    }

    const form = new FormData();
    form.append("pseudo", pseudo);
    form.append("email", email);
    form.append("password", password);
    form.append("favorite_language", language);
    if (avatarFile) form.append("avatar", avatarFile);

    try {
      const VITE_API_URL = import.meta.env.VITE_API_URL;
      const response = await fetch(`${VITE_API_URL}/auth/signup`, {
        method: "POST",
        body: form,
      });
      const data = await response.json();

      if (!response.ok) {
        showError(translateError(data.error));
        return;
      }

      showSuccess(TRANSLATIONS[getSelectedLanguage()].auth.account_created);
      // renderWelcomeView(); // activer si auto-login
    } catch (err) {
      // console.error(err);
      showError(TRANSLATIONS[getSelectedLanguage()].auth.request_error);
    }
  });

  backBtn?.addEventListener("click", () => {
    const page = document.getElementById("page-content");
    if (page) renderWelcomeView();
  });
}
