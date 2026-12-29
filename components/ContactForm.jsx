'use client'

import { useState } from 'react'
import styles from './ContactForm.module.css'

export default function ContactForm() {
  const [status, setStatus] = useState('')
  async function submit(event) {
    event.preventDefault()
    const form = event.currentTarget
    setStatus('Sending…')
    try {
      const response = await fetch('/api/contact', { method: 'POST', body: new FormData(form) })
      setStatus((await response.json()).message)
      if (response.ok) form.reset()
    } catch {
      setStatus('Unable to confirm delivery. Check your connection.')
    }
  }
  return <form className={styles.form} onSubmit={submit}>
    <label>Name<input name="name" autoComplete="name" maxLength={80} required /></label>
    <label>Email<input name="email" type="email" autoComplete="email" maxLength={160} required /></label>
    <label>Message<textarea name="message" minLength={10} maxLength={2000} rows={5} required /></label>
    <input type="hidden" name="company" />
    <button className="primary" disabled={status === 'Sending…'}>Send message</button>
    <p role="status">{status}</p>
  </form>
}
