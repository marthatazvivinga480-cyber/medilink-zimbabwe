import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../services/api";
import LoadingState from "../components/ui/LoadingState";
import { statusClasses } from "../components/ui/status";

type SupportStatus = "open" | "in_progress" | "resolved" | "closed";

type SupportTicket = {
  _id: string;
  name: string;
  email: string;
  topic: string;
  message: string;
  status: SupportStatus;
  adminNote: string;
  createdAt: string;
};

const STATUSES: { value: SupportStatus; label: string }[] = [
  { value: "open", label: "Open" },
  { value: "in_progress", label: "In progress" },
  { value: "resolved", label: "Resolved" },
  { value: "closed", label: "Closed" },
];

function statusLabel(status: string) {
  return STATUSES.find((item) => item.value === status)?.label ?? status;
}

function formatDate(value: string) {
  return new Date(value).toLocaleString("en-ZW", { dateStyle: "medium", timeStyle: "short" });
}

export default function AdminSupport() {
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [filter, setFilter] = useState<"all" | SupportStatus>("open");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [drafts, setDrafts] = useState<Record<string, { status: SupportStatus; adminNote: string }>>({});
  const [savingId, setSavingId] = useState("");

  async function loadTickets(selected: "all" | SupportStatus) {
    setLoading(true);
    setError("");
    try {
      const query = selected === "all" ? "" : `?status=${selected}`;
      const { data } = await api.get(`/admin/support-tickets${query}`);
      const list: SupportTicket[] = data.tickets ?? [];
      setTickets(list);
      setDrafts(
        Object.fromEntries(
          list.map((ticket) => [ticket._id, { status: ticket.status, adminNote: ticket.adminNote ?? "" }]),
        ),
      );
    } catch {
      setError("Support tickets could not be loaded. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadTickets(filter);
  }, [filter]);

  function updateDraft(id: string, changes: Partial<{ status: SupportStatus; adminNote: string }>) {
    setDrafts((current) => ({ ...current, [id]: { ...current[id], ...changes } }));
  }

  async function saveTicket(ticket: SupportTicket) {
    const draft = drafts[ticket._id];
    if (!draft) return;
    setSavingId(ticket._id);
    setError("");
    setNotice("");
    try {
      const { data } = await api.patch(`/admin/support-tickets/${ticket._id}`, {
        status: draft.status,
        adminNote: draft.adminNote,
      });
      setNotice(`Ticket from ${ticket.name} updated.`);
      // Keep the ticket on screen until the next reload, even if it no longer matches the filter.
      setTickets((current) => current.map((item) => (item._id === ticket._id ? { ...item, ...data.ticket } : item)));
    } catch {
      setError("The ticket could not be saved. Please try again.");
    } finally {
      setSavingId("");
    }
  }

  return (
    <main className="min-h-screen w-full bg-[#F5FAFB]">
      <section className="mx-auto w-full max-w-7xl px-5 py-10 lg:px-8">
        <div className="flex flex-col gap-4 border-b border-[#DDE8EA] pb-8 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.14em] text-teal">Administration</p>
            <h1 className="mt-2 font-display text-3xl font-extrabold text-navy md:text-4xl">Support tickets</h1>
            <p className="mt-3 max-w-2xl text-[#647583]">
              Messages sent through the contact form. Reply to the sender by email, then update the status here.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <label className="text-sm font-semibold text-navy">
              <span className="sr-only">Filter by status</span>
              <select
                className="field"
                value={filter}
                onChange={(event) => setFilter(event.target.value as "all" | SupportStatus)}
              >
                <option value="all">All tickets</option>
                {STATUSES.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.label}
                  </option>
                ))}
              </select>
            </label>
            <Link className="btn-secondary" to="/admin">
              Back to dashboard
            </Link>
          </div>
        </div>

        {error && (
          <p role="alert" className="mt-6 rounded-xl border border-red-100 bg-red-50 p-4 text-sm text-red-700">
            {error}
          </p>
        )}
        {notice && (
          <p role="status" className="mt-6 rounded-xl border border-emerald-100 bg-emerald-50 p-4 text-sm text-emerald-700">
            {notice}
          </p>
        )}

        {loading ? (
          <LoadingState label="Loading support tickets" />
        ) : tickets.length === 0 ? (
          <p className="mt-10 text-[#647583]">No tickets match this filter.</p>
        ) : (
          <ul className="mt-8 grid gap-5">
            {tickets.map((ticket) => {
              const draft = drafts[ticket._id] ?? { status: ticket.status, adminNote: ticket.adminNote ?? "" };
              const changed = draft.status !== ticket.status || draft.adminNote !== (ticket.adminNote ?? "");
              return (
                <li key={ticket._id} className="card p-6">
                  <div className="flex flex-col gap-2 md:flex-row md:items-start md:justify-between">
                    <div className="min-w-0">
                      <h2 className="font-display text-xl font-bold text-navy">{ticket.name}</h2>
                      <p className="mt-1 text-sm text-[#647583]">
                        <a className="underline" href={`mailto:${ticket.email}`}>
                          {ticket.email}
                        </a>{" "}
                        · {ticket.topic} · {formatDate(ticket.createdAt)}
                      </p>
                    </div>
                    <span className={`rounded-full px-3 py-1 text-xs font-semibold ${statusClasses(ticket.status)}`}>
                      {statusLabel(ticket.status)}
                    </span>
                  </div>

                  <p className="mt-4 whitespace-pre-wrap rounded-xl bg-[#F7FAFB] p-4 text-sm leading-6 text-navy">
                    {ticket.message}
                  </p>

                  <div className="mt-5 grid gap-4 md:grid-cols-[220px_1fr]">
                    <label className="text-sm font-semibold text-navy">
                      Status
                      <select
                        className="field mt-2"
                        value={draft.status}
                        onChange={(event) => updateDraft(ticket._id, { status: event.target.value as SupportStatus })}
                      >
                        {STATUSES.map((item) => (
                          <option key={item.value} value={item.value}>
                            {item.label}
                          </option>
                        ))}
                      </select>
                    </label>

                    <label className="text-sm font-semibold text-navy">
                      Internal note (not shown to the sender)
                      <textarea
                        className="field mt-2 min-h-20"
                        maxLength={2000}
                        value={draft.adminNote}
                        onChange={(event) => updateDraft(ticket._id, { adminNote: event.target.value })}
                      />
                    </label>
                  </div>

                  <div className="mt-4 flex justify-end">
                    <button
                      type="button"
                      className="btn-primary"
                      disabled={!changed || savingId === ticket._id}
                      onClick={() => void saveTicket(ticket)}
                    >
                      {savingId === ticket._id ? "Saving..." : "Save changes"}
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </main>
  );
}
