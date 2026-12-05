// src/lib/storageUpload.js
// Làm đúng theo ticket, không biết nhà cung cấp là ai.
export async function uploadByTicket(ticket, file) {
  let res;

  if (ticket.method === 'POST') {
    const form = new FormData();
    Object.entries(ticket.fields).forEach(([k, v]) => form.append(k, v));
    form.append('file', file);                       // file phải đặt cuối
    res = await fetch(ticket.url, { method: 'POST', body: form });
  } else {
    res = await fetch(ticket.url, {
      method: 'PUT',
      headers: ticket.headers,
      body: file,
    });
  }

  if (!res.ok) throw new Error('Upload thất bại');
}