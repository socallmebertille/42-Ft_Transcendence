import type { Contact } from '../types/contact';



export async function getContacts(): Promise<{ contacts: Contact[] }> {
	const res = await fetch('/api/contacts', {
		headers: {
			Authorization: `Bearer ${localStorage.getItem('token')}`
		}
	});
	if (!res.ok) throw new Error('Failed to fetch contacts');
	return await res.json();
}