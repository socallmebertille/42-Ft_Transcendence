import type { Contact } from '../../types/contact';

const VITE_API_URL = import.meta.env.VITE_API_URL;

export async function getContacts(): Promise<{ contacts: Contact[] }> {
	const res = await fetch(`${VITE_API_URL}/contacts`, {
		headers: {
			Authorization: `Bearer ${localStorage.getItem('token')}`
		}
	});
	if (!res.ok) throw new Error('Failed to fetch contacts');
	return await res.json();
}


export async function addContact(pseudo: string): Promise<void> {
	const res = await fetch(`${VITE_API_URL}/contacts/add`, {
		method: 'POST',
		headers: {
			'Content-Type': 'application/json',
			'Authorization': `Bearer ${localStorage.getItem('token')}`,
		},
		body: JSON.stringify({ pseudo }),
	});

	if (!res.ok) {
		let errorMessage = 'Failed to add contact';
		try {
			const data = await res.json(); // ✅ on essaie, mais on catch
			errorMessage = data?.error || errorMessage;
		} catch {
			// pas grave si le corps est vide ou invalide
		}
		throw new Error(errorMessage);
	}
}

export async function deleteContact(contactId: number): Promise<void> {
  const res = await fetch(`${VITE_API_URL}/contacts/delete`, {
    method: 'DELETE',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${localStorage.getItem('token') || ''}`,
    },
    body: JSON.stringify({ contactId }),
  });

  if (!res.ok) {
    const data = await res.json().catch(() => null);
    throw new Error(data?.error || 'Failed to delete contact');
  }
}

