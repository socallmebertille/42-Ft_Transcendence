// Contact management view - Frontend only
import "../../../styles/views/contact.css";
import { getContacts, addContact, deleteContact } from "../contactServices";
import type { Contact } from "../../../types/contact";
import { getSelectedLanguage, TRANSLATIONS } from '../../translations/translations';
import { setOnlineStatusCallback, clearOnlineStatusCallback } from '../../auth/utils/auth';

export function renderContactView(): string {
  const t = TRANSLATIONS[getSelectedLanguage()];
  return `
		<div class="page-wrapper center-content">
			<div class="contact-container">
				<div class="contact-header-section">
					<div class="header-left">
						<h1 class="contact-title">${t.contacts.page_title}</h1>
					</div>
					<div class="header-right">
						<button class="btn-arcade btn-add-contact" id="btn-add-contact">
							<span class="btn-icon">+</span>
							<span class="btn-text">${t.contacts.add_button}</span>
						</button>
					</div>
				</div>

				<div class="contact-controls-section">
					<div class="controls-row">
						<div class="search-zone">
							<div class="search-container">
								<input
									type="text"
									class="search-input"
									id="search-input"
									placeholder="${t.contacts.search_placeholder}"
								/>
							</div>
						</div>

						<div class="filter-zone">
							<span class="filter-label">${t.contacts.filter_label}</span>
							<div class="filter-container">
								<button class="filter-btn" data-filter="all">${t.contacts.filter_all}</button>
								<button class="filter-btn" data-filter="online">${t.contacts.filter_online}</button>
								<button class="filter-btn" data-filter="offline">${t.contacts.filter_offline}</button>
							</div>
						</div>
					</div>
				</div>

				<div class="contact-content-section">
					<div class="contact-menu">
						<div class="contact-menu-header">
							<span class="contact-count" id="contact-count">${t.contacts.no_contacts}</span>
						</div>
						<ul class="contact-list" id="contact-list">
						</ul>
					</div>
				</div>

				<div class="modal-overlay" id="add-contact-modal">
					<div class="modal-content">
						<div class="modal-header">
							<h2>${t.contact_ui.new_contact}</h2>
							<button class="btn-close" id="btn-close-modal">✕</button>
						</div>
						<div class="modal-body">
							<input
								type="text"
								class="modal-input"
								id="new-contact-username"
								placeholder="${t.contact_ui.username_placeholder}"
							/>
							<div class="modal-actions">
								<button class="btn-arcade btn-confirm" id="btn-confirm-add">${t.contacts.add_modal_button}</button>
							</div>
						</div>
					</div>
				</div>
			</div>
		</div>
	`;
}

function sanitizeInput(input: string): string {
  return input
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

export async function setupContactView() {
  let allContacts: Contact[] = [];
  let currentFilter: "all" | "online" | "offline" = "all";

  const addBtn = document.getElementById("btn-add-contact");
  const modal = document.getElementById("add-contact-modal");
  const closeBtn = document.getElementById("btn-close-modal");
  const addConfirmBtn = document.getElementById("btn-confirm-add");
  const inputField = document.getElementById(
    "new-contact-username"
  ) as HTMLInputElement;

  if (!addBtn || !modal || !closeBtn) {
    // console.error("Contact modal elements not found.");
    return;
  }

  addBtn.addEventListener("click", () => {
    modal.classList.add("active");
  });
  closeBtn.addEventListener("click", closeModal);
  modal.addEventListener("click", (e) => {
    if (e.target === modal) closeModal();
  });

  addConfirmBtn?.addEventListener("click", async () => {
    let pseudo = inputField.value.trim();
    if (!pseudo) {
      showNotification(TRANSLATIONS[getSelectedLanguage()].contacts.enter_username, "error");
      return;
    }
    const invalidChars = /[^a-zA-Z0-9_\-]/;
    if (invalidChars.test(pseudo)) {
      showNotification(TRANSLATIONS[getSelectedLanguage()].contact_ui.invalid_characters, "error");
      return;
    }
    pseudo = sanitizeInput(pseudo);

    try {
      await addContact(pseudo);
      closeModal();
      showNotification(TRANSLATIONS[getSelectedLanguage()].contacts.contact_added.replace('{pseudo}', pseudo), "success");
      await loadContacts();
      renderContactList();
    } catch (err: any) {
      showNotification(err.message || TRANSLATIONS[getSelectedLanguage()].contacts.error_adding, "error");
    }
  });

  function closeModal() {
    modal.classList.remove("active");
    inputField.value = "";
  }

  async function loadContacts() {
    try {
      const res = await getContacts();
      allContacts = res.contacts;
    } catch (err) {
      // console.error("Erreur lors du chargement des contacts :", err);
      allContacts = [];
    }
  }

  function updateContactStatus(onlineUserIds: number[]) {
    
    // Update the online status for all contacts
    allContacts.forEach(contact => {
      const wasOnline = contact.online;
      contact.online = onlineUserIds.includes(contact.id);
      
      if (wasOnline !== contact.online) {
        // console.log(`Contact ${contact.pseudo} status changed: ${wasOnline ? 'online' : 'offline'} → ${contact.online ? 'online' : 'offline'}`);
      }
    });
    
    // Re-render the contact list with updated statuses
    renderContactList();
  }

  function renderContactList() {
    const list = document.getElementById("contact-list");
    const count = document.getElementById("contact-count");
    if (!list || !count) return;

    const contactsToShow = allContacts.filter((c) => {
      if (currentFilter === "online") return c.online;
      if (currentFilter === "offline") return !c.online;
      return true;
    });

    count.textContent = `${contactsToShow.length} contact${
      contactsToShow.length !== 1 ? "s" : ""
    }`;
    list.innerHTML = "";

    if (contactsToShow.length === 0) {
      list.innerHTML = `<li class="no-contacts">${TRANSLATIONS[getSelectedLanguage()].contacts.no_contacts_found}</li>`;
      return;
    }

    for (const contact of contactsToShow) {
      const li = document.createElement("li");
      li.className = "contact-item";
      li.innerHTML = `
				<div class="contact-info">
					<div class="avatar-wrapper">
						<img src="${
              contact.avatar_url || "/assets/img/no_picture_profile.png"
            }" class="avatar" />
						<span class="led ${contact.online ? "led-online" : "led-offline"}"></span>
					</div>
					<div class="contact-details">
						<span class="pseudo">${contact.pseudo}</span>
						<span class="status">${contact.online ? TRANSLATIONS[getSelectedLanguage()].contacts.filter_online : TRANSLATIONS[getSelectedLanguage()].contacts.filter_offline}</span>
					</div>
          </div>
          <div>
            <button class="btn btn-delete" id="btn-delete-contact-${contact.id}">${TRANSLATIONS[getSelectedLanguage()].contacts.delete_btn}</button>
          </div>
			`;
      list.appendChild(li);
      const deleteBtn = document.getElementById(`btn-delete-contact-${contact.id}`);
      deleteBtn?.addEventListener("click", async () => {
        try {
          await deleteContact(contact.id);
          await loadContacts();
          renderContactList();
        } catch (err: any) {}
      });
    }
  }

  const filterButtons = document.querySelectorAll(".filter-btn");
  filterButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      filterButtons.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      currentFilter = (btn as HTMLButtonElement).dataset.filter as
        | "all"
        | "online"
        | "offline";
      renderContactList();
    });
  });

  // Set up WebSocket status update callback
  setOnlineStatusCallback(updateContactStatus);

  await loadContacts();
  renderContactList();

  // Cleanup function to clear callback when leaving the view
  return () => {
    clearOnlineStatusCallback();
  };
}

function showNotification(message: string, type: "success" | "error") {
  const notif = document.createElement("div");
  notif.className = `notification-${type}`;
  notif.textContent = message;

  Object.assign(notif.style, {
    position: "fixed",
    top: "20px",
    right: "20px",
    backgroundColor: type === "success" ? "#4CAF50" : "#F44336",
    color: "#fff",
    padding: "10px 20px",
    borderRadius: "8px",
    zIndex: "10000",
    boxShadow: "0 4px 12px rgba(0,0,0,0.2)",
    fontWeight: "bold",
    transition: "opacity 0.3s ease",
    opacity: "0",
  });

  document.body.appendChild(notif);
  setTimeout(() => (notif.style.opacity = "1"), 10);
  setTimeout(() => {
    notif.style.opacity = "0";
    setTimeout(() => notif.remove(), 300);
  }, 3000);
}
