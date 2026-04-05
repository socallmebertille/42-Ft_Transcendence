import { fetchCurrentUser } from "@/features/auth/utils/auth";
import {
  getSelectedLanguage,
  TRANSLATIONS,
} from "@/features/translations/translations";

export function renderUserView(): string {
  return `
	<div class="user-wrapper">

	<!-- ——— COLONNE GAUCHE : ton formulaire existant ——— -->
	<div class="profile-left">
		<div class="welcome-menu2">
		<div class="welcome-content">

      <div class="avatar-picker">
        <img id="avatar-preview"
              src="/assets/img/no_picture_profile.png"
              alt="avatar preview"
              class="avatar-logo"
              style="cursor: pointer;" /><br>
        <input type="file" id="avatar" accept="image/*" style="display: none;" />
      </div>

			<div class="form-group-myprofile">
      <input type="text" id="pseudo" class="input-arcade" placeholder="${
        TRANSLATIONS[getSelectedLanguage()].user_menu.username_label
      }" required /><br>
      <input type="password" id="password" class="input-arcade" placeholder="${
        TRANSLATIONS[getSelectedLanguage()].user_menu.password_label
      }" required /><br>
      <input type="password" id="confirm-password" class="input-arcade" placeholder="${
        TRANSLATIONS[getSelectedLanguage()].user_menu.repeat_password_label
      }" required /><br>
			</div>

      <select id="language" class="input-arcade">
        <option value="" disabled>${
          TRANSLATIONS[getSelectedLanguage()].auth.language_select
        }</option>
        <option value="fr">${
          TRANSLATIONS[getSelectedLanguage()].auth.language_french
        }</option>
        <option value="en">${
          TRANSLATIONS[getSelectedLanguage()].auth.language_english
        }</option>
        <option value="es">${
          TRANSLATIONS[getSelectedLanguage()].auth.language_spanish
        }</option>
        <option value="pt">${
          TRANSLATIONS[getSelectedLanguage()].auth.language_portuguese
        }</option>
        <option value="qc">${
          TRANSLATIONS[getSelectedLanguage()].auth.language_quebecois
        }</option>
      </select>

			<div class="form-group mt-4 form-group-inline">
			<span id="label-2fa" class="label-2fa">2FA</span>
			<label class="switch">
				<input type="checkbox" id="my-toggle" />
				<span class="slider"></span>
			</label>
			<span id="toggle-state" class="toggle-label"></span>
			</div>

			<div class="action-buttons">
			<div id="profile-error" class="form-error"></div>
      <button id="save-btn" class="btn btn-save">${
        TRANSLATIONS[getSelectedLanguage()].user_menu.save_changes_btn
      }</button>

      <!-- Bouton gestion de mes données -->
      <button id="manage-data-btn" class="btn btn-privacy">
        ${TRANSLATIONS[getSelectedLanguage()].user_menu.manage_data_btn}
      </button>

      <!-- Bouton pour politique de confidentialité -->
      <button id="privacy-btn" class="btn btn-privacy">
        ${TRANSLATIONS[getSelectedLanguage()].user_menu.privacy_policy_btn}
      </button>

		</div>
		</div>
		</div>
	</div>

	<!-- ——— COLONNE DROITE : deux boîtes vides pour l’instant ——— -->
	<div class="profile-right">
    <div class="side-box matchH">
      ${TRANSLATIONS[getSelectedLanguage()].user_menu.match_history}
      <div id="last-matches"></div>
    </div>
    <div class="side-box UserS">
      ${TRANSLATIONS[getSelectedLanguage()].user_menu.stats}
      <div id="user-stats"></div>
    </div>
	</div>

	<!-- MODAL POUR LA CONFIGURATION 2FA -->
    <div id="twofa-modal" class="modal hidden">
      <div class="modal-content">
      <h2>${TRANSLATIONS[getSelectedLanguage()].user.two_factor_auth}</h2>
      <img id="qr-code" class="qrcode-img" src="" alt="QR Code">
      <input type="text" id="totp-code" class="input-arcade" placeholder="${
        TRANSLATIONS[getSelectedLanguage()].user.enter_six_digit
      }" />
      <div id="2fa-error" class="form-error"></div>
      <div class="modal-buttons">
      <button id="verify-btn" class="btn btn-save">${
        TRANSLATIONS[getSelectedLanguage()].auth.verify_button
      }</button>
      <button id="cancel-2fa-btn" class="btn btn-cancel">${
        TRANSLATIONS[getSelectedLanguage()].auth.cancel_button
      }</button>
      </div>
      </div>
    </div>
    <!-- 2FA one-off prompt modal -->
    <div id="modal-2fa" class="modal hidden">
    <div class="modal-content">
      <h2 class="modal-title">
        ${TRANSLATIONS[getSelectedLanguage()].auth.enter_2fa_code}
      </h2>
      <input
        id="code-2fa"
        class="input-arcade"
        placeholder="${TRANSLATIONS[getSelectedLanguage()].auth.six_digit_code}"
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
  <!-- Modal Politique de Confidentialité -->
    <div id="privacy-modal" class="modal hidden">
      <div class="modal-content">
        <h2>${
          TRANSLATIONS[getSelectedLanguage()].user.privacy_policy_title
        }</h2>
        <div class="modal-text">
          ${TRANSLATIONS[getSelectedLanguage()].user.privacy_policy_text}
        </div>
        <div class="modal-buttons">
          <button id="close-privacy-btn" class="btn btn-cancel">
            ${TRANSLATIONS[getSelectedLanguage()].tournament_setup.quit}
          </button>
        </div>
      </div>
    </div>
        <!-- Modal : Gérer mes données (choix anonymiser/supprimer) -->
    <div id="data-mgmt-modal" class="modal hidden">
      <div class="modal-content">
        <h2 class="modal-title">
          ${TRANSLATIONS[getSelectedLanguage()].user.data_mgmt_title}
        </h2>
        <p class="modal-text">
          ${TRANSLATIONS[getSelectedLanguage()].user.data_mgmt_text}
        </p>
        <div class="modal-buttons">
          <button id="anonymize-btn" class="btn btn-save">
            ${TRANSLATIONS[getSelectedLanguage()].user.anonymize_data_btn}
          </button>
          <button id="go-delete-btn" class="btn btn-delete">
            ${TRANSLATIONS[getSelectedLanguage()].user.delete_data_btn}
          </button>
          <button id="close-data-mgmt-btn" class="btn btn-cancel">
            ${TRANSLATIONS[getSelectedLanguage()].user.close_button}
          </button>
        </div>
      </div>
    </div>

    <!-- Modal : confirmation anonymisation -->
    <div id="anonymize-confirm-modal" class="modal hidden">
      <div class="modal-content">
        <h2 class="modal-title">
          ${TRANSLATIONS[getSelectedLanguage()].user.anonymize_confirm_title}
        </h2>
        <p class="modal-text">
          ${TRANSLATIONS[getSelectedLanguage()].user.anonymize_confirm_text}
        </p>
        <div class="modal-buttons">
          <button id="confirm-anonymize-btn" class="btn btn-save">
            ${TRANSLATIONS[getSelectedLanguage()].user.anonymize_confirm_yes}
          </button>
          <button id="cancel-anonymize-btn" class="btn btn-cancel">
            ${TRANSLATIONS[getSelectedLanguage()].user.anonymize_confirm_no}
          </button>
        </div>
      </div>
    </div>

    <!-- Modal confirmation suppression -->
    <div id="delete-confirm-modal" class="modal hidden">
      <div class="modal-content">
        <h2>${
          TRANSLATIONS[getSelectedLanguage()].user.delete_confirm_title
        }</h2>
        <p class="modal-text">
          ${TRANSLATIONS[getSelectedLanguage()].user.delete_confirm_text}
        </p>
        <div class="modal-buttons">
          <button id="confirm-delete-btn" class="btn btn-delete">
            ${TRANSLATIONS[getSelectedLanguage()].user.delete_confirm_yes}
          </button>
          <button id="cancel-delete-btn" class="btn btn-cancel">
            ${TRANSLATIONS[getSelectedLanguage()].user.delete_confirm_no}
          </button>
        </div>
      </div>
    </div>
	</div>
`;
}

const PUBLIC_URL = import.meta.env.VITE_API_URL;

export async function anonymizeCurrentUser(): Promise<boolean> {
  try {
    const token = localStorage.getItem("token");
    const res = await fetch(`${PUBLIC_URL}/user/anonymize`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
    });
    return res.ok;
  } catch (e) {
    // console.error("Anonymize error:", e);
    return false;
  }
}

export async function setupUserView() {
  let stats: any = undefined;
  let user: any = undefined;
  const t = TRANSLATIONS[getSelectedLanguage()];

  try {
    const token = localStorage.getItem("token");
    const res = await fetch(`${PUBLIC_URL}/auth/me`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      const data = await res.json();
      user = data.user;
      stats = data.stats;
      // Robust fallback for stats fields
      const victories = Number(stats?.victories) || 0;
      const defeats = Number(stats?.defeats) || 0;
      const goalsScored = Number(stats?.goals_scored) || 0;
      const goalsReceived = Number(stats?.goals_received) || 0;
      const gamesPlayed = victories + defeats;
      const winRate =
        gamesPlayed > 0 ? ((victories / gamesPlayed) * 100).toFixed(2) : "0.00";
      const lastMatches = Array.isArray(stats?.last_matches)
        ? stats.last_matches
        : [];

      // Helper function to translate game modes
      const translateMode = (mode: string) => {
        switch (mode.toLowerCase()) {
          case "ai":
            return t.stats.match_mode_ai;
          case "local":
            return t.stats.match_mode_local;
          case "remote":
          case "online":
            return t.stats.match_mode_remote;
          case "tournament":
            return t.stats.match_mode_tournament;
          default:
            return mode;
        }
      };

      // Helper function to translate results
      const translateResult = (result: string) => {
        switch (result.toLowerCase()) {
          case "win":
          case "victory":
            return t.stats.match_result_win;
          case "loss":
          case "defeat":
            return t.stats.match_result_loss;
          default:
            return result;
        }
      };

      // Helper function to translate difficulty levels
      const translateLevel = (text: string) => {
        return text
          .replace(/\bLEVEL easy\b/gi, `LEVEL ${t.stats.level_easy}`)
          .replace(/\bLEVEL medium\b/gi, `LEVEL ${t.stats.level_medium}`)
          .replace(/\bLEVEL hard\b/gi, `LEVEL ${t.stats.level_hard}`)
          .replace(/\beasy\b/gi, t.stats.level_easy)
          .replace(/\bmedium\b/gi, t.stats.level_medium)
          .replace(/\bhard\b/gi, t.stats.level_hard);
      };

      const lastMatchesDiv = document.getElementById(
        "last-matches"
      ) as HTMLDivElement;
      lastMatchesDiv.innerHTML = lastMatches.length
        ? lastMatches
            .map((m: any) => {
              const dateOnly = m.date ? m.date.slice(0, 10) : "";
              let modeText = translateMode(m.mode);

              // Handle AI difficulty levels in the mode text
              if (m.mode && m.mode.toString().toLowerCase().includes("ai")) {
                modeText = translateLevel(modeText);
              }

              const resultText = translateResult(m.result);
              return `<div>${dateOnly} - ${modeText}: ${m.score}-${m.opponentScore} (${resultText})</div>`;
            })
            .join("")
        : `<div>${t.stats.no_match_history}</div>`;

      const userStats = document.getElementById("user-stats") as HTMLDivElement;
      userStats.innerHTML = `
        <div class="stat-item">${t.stats.games_played}: ${gamesPlayed}</div>
        <div class="stat-item">${t.stats.wins}: ${victories}</div>
        <div class="stat-item">${t.stats.losses}: ${defeats}</div>
        <div class="stat-item">${t.stats.goals_scored}: ${goalsScored}</div>
        <div class="stat-item">${t.stats.goals_received}: ${goalsReceived}</div>
        <div class="stat-item">${t.stats.win_rate}: ${winRate}%</div>
      `;
    }
  } catch (err) {
    // console.error("Erreur récupération user/stats:", err);
  }

  // Récupère les éléments après le rendu
  const saveBtn = document.getElementById("save-btn")! as HTMLButtonElement;
  const errorBox = document.getElementById("profile-error");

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

  async function saveProfileChanges(user: any) {
    // Clear previous messages
    if (errorBox) {
      errorBox.textContent = "";
    }
    const pseudo = (document.getElementById("pseudo") as HTMLInputElement)
      .value;
    const password = (document.getElementById("password") as HTMLInputElement)
      .value;
    const confirm = (
      document.getElementById("confirm-password") as HTMLInputElement
    ).value;
    const favorite_language = (
      document.getElementById("language") as HTMLSelectElement
    ).value;
    if (!favorite_language || favorite_language === "") {
      showError(
        TRANSLATIONS[getSelectedLanguage()].auth.invalid_language_selection
      );
      return;
    }
    const is_2fa_enabled = (
      document.getElementById("my-toggle") as HTMLInputElement
    ).checked;
    const avatarFile = (document.getElementById("avatar") as HTMLInputElement)
      .files?.[0];

    if (!pseudo) {
      showError(TRANSLATIONS[getSelectedLanguage()].auth.all_fields_required);
      return;
    }

    if (password && password !== confirm) {
      showError(TRANSLATIONS[getSelectedLanguage()].auth.passwords_not_match);
      return;
    }

    if (avatarFile && avatarFile.size > 1_000_000) {
      showError(TRANSLATIONS[getSelectedLanguage()].auth.avatar_too_heavy);
      return;
    }

    if (user.is_2fa_enabled && !is_2fa_enabled) {
      await fetch(`${PUBLIC_URL}/auth/2fa/disable`, {
        method: "POST",
        headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
      });
    }

    const formData = new FormData();
    formData.append("pseudo", pseudo);
    formData.append("favorite_language", favorite_language);
    formData.append("is_2fa_enabled", is_2fa_enabled ? "1" : "0");
    if (password) formData.append("password", password);
    if (avatarFile) formData.append("avatar", avatarFile);

    const token = localStorage.getItem("token");
    const res = await fetch(`${PUBLIC_URL}/user/update`, {
      method: "PUT",
      headers: {
        Authorization: `Bearer ${token}`,
      },
      body: formData,
    });

    if (!res.ok) {
      const errorText = await res.text();
      // console.error("Erreur de mise à jour:", res.status, errorText);
      showError(TRANSLATIONS[getSelectedLanguage()].user.update_error);
      return;
    }

    localStorage.setItem("lang", favorite_language);
    showSuccess(TRANSLATIONS[getSelectedLanguage()].user.changes_saved);
    setTimeout(() => location.reload(), 2000);
  }

  async function check2FA(): Promise<boolean> {
    try {
      const token = localStorage.getItem("token");
      const modal = document.getElementById("modal-2fa")!;
      const submitBtn = document.getElementById("submit-2fa")!;
      const cancelBtn = document.getElementById("cancel-2fa")!;
      const errorDiv = document.getElementById("error-2fa")!;
      const input = document.getElementById("code-2fa") as HTMLInputElement;

      // reset + show
      errorDiv.textContent = "";
      input.value = "";
      modal.classList.remove("hidden");
      input.focus();

      const cleanup = () => {
        input.value = "";
        errorDiv.textContent = "";
        modal.classList.add("hidden");
        // enlever les handlers pour éviter les doublons
        submitBtn.onclick = null;
        cancelBtn.onclick = null;
        input.onkeydown = null;
      };

      return await new Promise<boolean>((resolve) => {
        const doVerify = async () => {
          const code = input.value.trim();
          if (!code) {
            errorDiv.textContent =
              TRANSLATIONS[getSelectedLanguage()].auth.six_digit_required ??
              "Veuillez entrer le code à 6 chiffres.";
            return;
          }

          // Appel back: on réutilise /auth/2fa/verify comme “check”
          const res = await fetch(`${PUBLIC_URL}/auth/2fa/verify`, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({ code }),
          });

          if (!res.ok) {
            errorDiv.textContent =
              TRANSLATIONS[getSelectedLanguage()].user.invalid_code_retry;
            return;
          }

          cleanup();
          resolve(true);
        };

        submitBtn.onclick = doVerify;
        cancelBtn.onclick = () => {
          cleanup();
          resolve(false);
        };
        input.onkeydown = (e: KeyboardEvent) => {
          if (e.key === "Enter") {
            e.preventDefault();
            void doVerify();
          }
          if (e.key === "Escape") {
            e.preventDefault();
            cancelBtn.click();
          }
        };
      });
    } catch (err) {
      // console.error("check2FA error:", err);
      return false;
    }
  }

  async function generate2FASetup(): Promise<boolean> {
    try {
      const token = localStorage.getItem("token");
      const res = await fetch(`${PUBLIC_URL}/auth/2fa/setup`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!res.ok) return false;

      const { otpauthUrl } = await res.json();
      const qrImageUrl = `https://api.qrserver.com/v1/create-qr-code/?data=${encodeURIComponent(
        otpauthUrl
      )}&size=200x200`;

      (document.getElementById("qr-code") as HTMLImageElement).src = qrImageUrl;
      document.getElementById("twofa-modal")!.classList.remove("hidden");

      return new Promise((resolve) => {
        const verifyBtn = document.getElementById("verify-btn")!;
        const cancelBtn = document.getElementById("cancel-2fa-btn")!;
        const errorDiv = document.getElementById("2fa-error")!;

        const cleanup = () => {
          document.getElementById("twofa-modal")!.classList.add("hidden");
          errorDiv.textContent = "";
          (document.getElementById("totp-code") as HTMLInputElement).value = "";
        };

        verifyBtn.onclick = async () => {
          const code = (
            document.getElementById("totp-code") as HTMLInputElement
          ).value;

          const verifyRes = await fetch(`${PUBLIC_URL}/auth/2fa/verify`, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({ code }),
          });

          if (!verifyRes.ok) {
            errorDiv.textContent =
              TRANSLATIONS[getSelectedLanguage()].user.invalid_code_retry;
            return;
          }

          cleanup();
          return resolve(true);
        };

        cancelBtn.onclick = () => {
          cleanup();
          return resolve(false);
        };
      });
    } catch (err) {
      // console.error(err);
      return false;
    }
  }
  try {
    const user = await fetchCurrentUser();
    if (!user)
      throw new Error(TRANSLATIONS[getSelectedLanguage()].user.user_not_loaded);

    // Préremplir les champs du formulaire
    (document.getElementById("pseudo") as HTMLInputElement).value = user.pseudo;
    (document.getElementById("language") as HTMLSelectElement).value =
      user.favorite_language;

    // Gérer le sélecteur de langue
    const languageSelect = document.getElementById(
      "language"
    ) as HTMLSelectElement;
    if (user.favorite_language) {
      languageSelect.value = user.favorite_language;
    } else {
      // Si aucune langue n'est définie, sélectionner le placeholder
      languageSelect.value = "";
      const placeholderOption = languageSelect.querySelector(
        'option[value=""]'
      ) as HTMLOptionElement;
      if (placeholderOption) {
        placeholderOption.selected = true;
      }
    }

    (document.getElementById("my-toggle") as HTMLInputElement).checked =
      user.is_2fa_enabled;

    document.getElementById("toggle-state")!.textContent = user.is_2fa_enabled
      ? TRANSLATIONS[getSelectedLanguage()].user_menu.on_label
      : TRANSLATIONS[getSelectedLanguage()].user_menu.off_label;
    const toggleState = document.getElementById("toggle-state")!;
    toggleState.classList.toggle("toggle-on", user.is_2fa_enabled);
    toggleState.classList.toggle("toggle-off", !user.is_2fa_enabled);

    (document.getElementById("avatar-preview") as HTMLImageElement).src =
      user.avatar_url;

    // Rendre l'image cliquable pour déclencher la sélection de fichier
    const avatarPreview = document.getElementById(
      "avatar-preview"
    ) as HTMLImageElement;
    const avatarInput = document.getElementById("avatar") as HTMLInputElement;
    avatarPreview?.addEventListener("click", () => {
      avatarInput?.click();
    });

    // Ajouter l'effet hover pour changer l'image
    if (avatarPreview) {
      const animatedSrc = "/assets/img/no_picture_profile_anim.png";

      avatarPreview.addEventListener("mouseenter", () => {
        if (avatarPreview.src.includes("no_picture_profile.png")) {
          avatarPreview.src = animatedSrc;
        }
      });

      avatarPreview.addEventListener("mouseleave", () => {
        if (avatarPreview.src.includes("no_picture_profile_anim.png")) {
          avatarPreview.src = "/assets/img/no_picture_profile.png";
        }
      });
    }

    // Gère le changement dynamique de l'aperçu de l'avatar
    document.getElementById("avatar")!.addEventListener("change", (event) => {
      const input = event.target as HTMLInputElement;
      const preview = document.getElementById(
        "avatar-preview"
      ) as HTMLImageElement;

      if (input.files && input.files[0]) {
        const file = input.files[0];
        // Ne pas afficher le nom du fichier puisque fileStatus est masqué

        const reader = new FileReader();
        reader.onload = (e) => {
          if (e.target?.result) {
            preview.src = e.target.result.toString();
          }
        };
        reader.readAsDataURL(file);
      } else {
        // Ne pas toucher au fileStatus puisqu'il est masqué
      }
    });

    // Gère le changement dynamique du label 2FA
    document.getElementById("my-toggle")!.addEventListener("change", (e) => {
      const checked = (e.target as HTMLInputElement).checked;
      const toggleState = document.getElementById("toggle-state")!;
      toggleState.textContent = checked
        ? TRANSLATIONS[getSelectedLanguage()].user.on_label
        : TRANSLATIONS[getSelectedLanguage()].user.off_label;
      toggleState.classList.toggle("toggle-on", checked);
      toggleState.classList.toggle("toggle-off", !checked);
    });

    // Handle Enter key for profile form inputs
    const profileInputs = [
      document.getElementById("pseudo") as HTMLInputElement,
      document.getElementById("password") as HTMLInputElement,
      document.getElementById("confirm-password") as HTMLInputElement,
    ];

    profileInputs.forEach((input) => {
      if (input) {
        input.addEventListener("keydown", (e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            saveBtn?.click();
          }
        });
      }
    });

    // Handle Enter key for 2FA setup modal
    const totpInput = document.getElementById("totp-code") as HTMLInputElement;
    if (totpInput) {
      totpInput.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          const verifyBtn = document.getElementById("verify-btn");
          verifyBtn?.click();
        }
      });
    }

    // Gestion du bouton SAVE
    saveBtn.addEventListener("click", async () => {
      const is_2fa_enabled = (
        document.getElementById("my-toggle") as HTMLInputElement
      ).checked;

      // activation 2FA (setup)
      if (!user.is_2fa_enabled && is_2fa_enabled) {
        const success = await generate2FASetup();
        if (!success) return;
      }

      // désactivation 2FA → demander un code TOTP et vérifier côté back
      if (user.is_2fa_enabled && !is_2fa_enabled) {
        const ok = await check2FA();
        if (!ok) return;

        await fetch(`${PUBLIC_URL}/auth/2fa/disable`, {
          method: "POST",
          headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
        });
      }

      await saveProfileChanges(user);
    });

    // Boutons modal politique de confidentialité
    const privacyBtn = document.getElementById("privacy-btn")!;
    const privacyModal = document.getElementById("privacy-modal")!;
    const closePrivacyBtn = document.getElementById("close-privacy-btn")!;

    privacyBtn.addEventListener("click", () => {
      privacyModal.classList.remove("hidden");
    });

    closePrivacyBtn.addEventListener("click", () => {
      privacyModal.classList.add("hidden");
    });

    // Fermeture si clic à l’extérieur du contenu
    privacyModal.addEventListener("click", (event) => {
      if (event.target === privacyModal) {
        privacyModal.classList.add("hidden");
      }
    });
    // ===== Flow "Gérer mes données" (RGPD) =====
    // Modales existantes / nouvelles
    const dataMgmtModal = document.getElementById("data-mgmt-modal")!;
    const anonymizeConfirmModal = document.getElementById(
      "anonymize-confirm-modal"
    )!;
    const deleteConfirmModal = document.getElementById("delete-confirm-modal")!;

    // Boutons "Gérer mes données"
    const manageBtn = document.getElementById("manage-data-btn")!;
    const closeDataMgmtBtn = document.getElementById("close-data-mgmt-btn")!;
    const anonymizeBtn = document.getElementById("anonymize-btn")!;
    const goDeleteBtn = document.getElementById("go-delete-btn")!;

    // Boutons confirmation anonymisation
    const confirmAnonymizeBtn = document.getElementById(
      "confirm-anonymize-btn"
    )!;
    const cancelAnonymizeBtn = document.getElementById("cancel-anonymize-btn")!;

    // Boutons confirmation suppression (modale déjà existante)
    const confirmDeleteBtn = document.getElementById("confirm-delete-btn")!;
    const cancelDeleteBtn = document.getElementById("cancel-delete-btn")!;

    // — Ouvrir/Fermer la modale "Gérer mes données"
    manageBtn.addEventListener("click", () => {
      dataMgmtModal.classList.remove("hidden");
    });
    const closeDataMgmt = () => dataMgmtModal.classList.add("hidden");
    closeDataMgmtBtn.addEventListener("click", closeDataMgmt);
    dataMgmtModal.addEventListener("click", (e) => {
      if (e.target === dataMgmtModal) closeDataMgmt();
    });

    // — Choix "Anonymiser" -> ouvre la confirmation anonymisation
    anonymizeBtn.addEventListener("click", () => {
      dataMgmtModal.classList.add("hidden");
      anonymizeConfirmModal.classList.remove("hidden");
    });

    // — Annuler anonymisation
    cancelAnonymizeBtn.addEventListener("click", () => {
      anonymizeConfirmModal.classList.add("hidden");
    });
    anonymizeConfirmModal.addEventListener("click", (e) => {
      if (e.target === anonymizeConfirmModal)
        anonymizeConfirmModal.classList.add("hidden");
    });

    // — Confirmer anonymisation -> POST /user/anonymize
    confirmAnonymizeBtn.addEventListener("click", async () => {
      anonymizeConfirmModal.classList.add("hidden");

      // Clear previous messages
      if (errorBox) errorBox.textContent = "";

      const ok = await anonymizeCurrentUser();

      if (ok) {
        showSuccess(TRANSLATIONS[getSelectedLanguage()].user.anonymize_success);
        // Recharge pour refléter pseudo/avatar anonymisés
        setTimeout(() => location.reload(), 1500);
      } else {
        showError(TRANSLATIONS[getSelectedLanguage()].user.anonymize_error);
      }
    });

    // — Choix "Supprimer" -> ouvre la modale de confirmation suppression (déjà en place)
    goDeleteBtn.addEventListener("click", () => {
      dataMgmtModal.classList.add("hidden");
      deleteConfirmModal.classList.remove("hidden");
    });

    // — Annuler suppression
    cancelDeleteBtn.addEventListener("click", () => {
      deleteConfirmModal.classList.add("hidden");
    });

    // — Confirmer suppression -> DELETE /user/delete (comportement inchangé)
    confirmDeleteBtn.addEventListener("click", async () => {
      // Clear previous messages
      if (errorBox) errorBox.textContent = "";

      const token = localStorage.getItem("token");
      const res = await fetch(`${PUBLIC_URL}/user/delete`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });

      if (res.ok) {
        showSuccess(TRANSLATIONS[getSelectedLanguage()].user.delete_success);
        localStorage.clear();
        setTimeout(() => (location.href = "/"), 2000);
      } else {
        showError(TRANSLATIONS[getSelectedLanguage()].user.delete_error);
      }
    });
  } catch (err) {
    // console.error(err);
  }
}
