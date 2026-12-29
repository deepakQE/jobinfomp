import ContactForm from '@/components/ContactForm'

export const metadata = { title: 'Contact and corrections' }

export default function Contact() {
  return <section className="sheet"><h1>Contact and corrections</h1>
    {process.env.CONTACT_WEBHOOK_URL?.startsWith('https://') ? <>
      <p>Include the notice title and official source for corrections. Do not share passwords, identity documents or payment details.</p>
      <ContactForm />
    </> : <p>Messages are currently unavailable. For questions about an application, contact the recruiting authority listed in the original notification.</p>}
  </section>
}
