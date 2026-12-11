import { useState } from "react";
import { Mail, MapPin, Phone } from "lucide-react";
import FilterSelect from "../components/ui/FilterSelect";
import { api } from "../services/api";

export default function Contact() {
  const [submitted, setSubmitted] = useState(false);
  const [reference, setReference] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [topic, setTopic] = useState("");
  const [message, setMessage] = useState("");
  // Hidden honeypot field: real visitors never see or fill it.
  const [website, setWebsite] = useState("");

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    if (!topic) {
      setError("Please choose a topic.");
      return;
    }

    setSubmitting(true);
    try {
      const { data } = await api.post("/support/contact", {
        name,
        email,
        topic,
        message,
        website,
      });
      setReference(String(data.reference ?? ""));
      setSubmitted(true);
    } catch (requestError: unknown) {
      const apiMessage = (requestError as { response?: { data?: { message?: string } } })
        ?.response?.data?.message;
      setError(apiMessage ?? "We could not send your message. Please try again or email support directly.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="mx-auto max-w-7xl px-5 py-16 lg:px-8 lg:py-24">
      <div className="grid gap-14 lg:grid-cols-[0.8fr_1.2fr]">
        <section>
          <p className="text-sm font-semibold text-teal">
            CONTACT MEDILINK
          </p>

          <h1 className="mt-3 font-display text-4xl font-extrabold text-navy">
            How can we help?
          </h1>

          <p className="mt-5 max-w-lg leading-7 text-[#647583]">
            Contact us about patient support, healthcare provider
            onboarding, hospital partnerships or technical assistance.
          </p>

          <div className="mt-10 space-y-6">
            <div className="flex gap-4">
              <Mail className="mt-1 h-5 w-5 text-teal" />

              <div>
                <p className="font-semibold text-navy">
                  General support
                </p>

                <p className="mt-1 text-sm text-[#647583]">
                  support@medilink.co.zw
                </p>
              </div>
            </div>

            <div className="flex gap-4">
              <Phone className="mt-1 h-5 w-5 text-teal" />

              <div>
                <p className="font-semibold text-navy">
                  Phone
                </p>

                <p className="mt-1 text-sm text-[#647583]">
                  +263 77 000 0000
                </p>
              </div>
            </div>

            <div className="flex gap-4">
              <MapPin className="mt-1 h-5 w-5 text-teal" />

              <div>
                <p className="font-semibold text-navy">
                  Location
                </p>

                <p className="mt-1 text-sm text-[#647583]">
                  Harare, Zimbabwe
                </p>
              </div>
            </div>
          </div>
        </section>

        <section className="card p-7 md:p-9">
          <h2 className="font-display text-2xl font-bold text-navy">
            Send us a message
          </h2>

          {submitted ? (
            <div className="mt-8 rounded-xl bg-[#EAF8FA] p-5 text-sm leading-6 text-navy">
              Thank you. We have received your message and will reply soon.
              {reference && (
                <span className="mt-2 block font-semibold">
                  Your reference: {reference}
                </span>
              )}
            </div>
          ) : (
            <form onSubmit={submit} className="mt-7 grid gap-5">
              <label className="text-sm font-semibold text-navy">
                Full name

                <input
                  required
                  minLength={2}
                  maxLength={120}
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  className="field mt-2"
                  placeholder="Your name"
                />
              </label>

              <label className="text-sm font-semibold text-navy">
                Email

                <input
                  required
                  type="email"
                  maxLength={254}
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  className="field mt-2"
                  placeholder="you@example.com"
                />
              </label>

              <div style={{ display: "none" }} aria-hidden="true">
                <label>
                  Website
                  <input
                    tabIndex={-1}
                    autoComplete="off"
                    value={website}
                    onChange={(event) => setWebsite(event.target.value)}
                  />
                </label>
              </div>

              <div className="text-sm font-semibold text-navy">
                <span>Topic</span>

                <div className="mt-2 font-normal">
                  <FilterSelect
                    value={topic}
                    placeholder="Patient support"
                    options={[
                      "Healthcare provider onboarding",
                      "Hospital partnership",
                      "Technical support",
                      "Other",
                    ]}
                    onChange={setTopic}
                  />
                </div>
              </div>

              <label className="text-sm font-semibold text-navy">
                Message

                <textarea
                  required
                  minLength={10}
                  maxLength={4000}
                  value={message}
                  onChange={(event) => setMessage(event.target.value)}
                  className="field mt-2 min-h-36"
                  placeholder="How can we help?"
                />
              </label>

              {error && (
                <p role="alert" className="text-sm font-medium text-red-700">
                  {error}
                </p>
              )}

              <button
                className="btn-primary w-fit px-8"
                disabled={submitting}
              >
                {submitting ? "Sending..." : "Send message"}
              </button>
            </form>
          )}
        </section>
      </div>
    </main>
  );
}