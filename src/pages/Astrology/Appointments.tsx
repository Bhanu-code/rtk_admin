import { useState } from "react";
import { useQuery } from "react-query";
import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import Picker from "@/components/admin/Picker";
import { Empty, Field, Loaded, Modal, Page, Panel, SearchBox, Stat, Table, iconBtn, inputCls, plainBtn, primaryBtn } from "@/components/admin/ui";
import { addDays, customerName, toDay } from "@/utils/orders";
import { useAstrologers, useCustomers, useSave } from "@/utils/queries";
import { userRequest } from "@/utils/requestMethods";

interface Appointment {
  id: string;
  userId: string;
  astrolgerId: string; // spelled this way in the database
  date: string | null;
  time: string | null;
  user: { firstname: string | null; lastname: string | null; email: string; telephone: string | null };
  astrolger: { full_name: string | null };
}

// Dates are saved as midnight UTC, so the day is read as text and never shifts with the time zone
const dayOf = (a: Appointment) => a.date?.slice(0, 10) ?? "";
const showDay = (day: string) =>
  day ? new Date(`${day}T12:00:00`).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short", year: "numeric" }) : "—";

const AppointmentForm = ({ appointment, onClose }: { appointment?: Appointment; onClose: () => void }) => {
  const customers = useCustomers();
  const astrologers = useAstrologers();
  const [form, setForm] = useState({
    userId: appointment?.userId ?? "", astrolgerId: appointment?.astrolgerId ?? "",
    date: appointment ? dayOf(appointment) : "", time: appointment?.time ?? "",
  });
  const { mutate: save, isLoading } = useSave(
    () => ({ url: appointment ? `/appointments/${appointment.id}` : "/appointments", method: appointment ? "put" : "post", data: form }),
    { done: appointment ? "Appointment changed" : "Appointment booked", refresh: ["appointments"], onSuccess: onClose }
  );

  const astrologer = astrologers.list.find((a) => a.id === form.astrolgerId);
  const weekday = form.date && new Date(`${form.date}T12:00:00`).toLocaleDateString("en-US", { weekday: "long" });
  const hours = (weekday && astrologer?.availibity?.[weekday]) || [];
  const outside = form.time && !hours.some((slot) => form.time >= slot.split("-")[0] && form.time < slot.split("-")[1]);

  return (
    <Modal title={appointment ? "Reschedule appointment" : "New appointment"} onClose={onClose}>
      <Loaded queries={[customers, astrologers]}>
        <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); save(undefined); }}>
          {appointment ? (
            <p className="text-sm text-slate-300">For {customerName(appointment.user) || appointment.user.email}</p>
          ) : (
            <div className="text-sm">
              <span className="mb-1.5 block text-slate-300">Customer</span>
              <Picker
                label="Customer" value={form.userId} onChange={(userId) => setForm({ ...form, userId })}
                options={customers.list.map((c) => ({ id: c.id, label: customerName(c) || c.email, detail: `${c.telephone ?? ""} ${c.email}` }))}
              />
            </div>
          )}
          <Field label="Astrologer">
            <select required value={form.astrolgerId} onChange={(e) => setForm({ ...form, astrolgerId: e.target.value })} className={inputCls}>
              <option value="">Choose</option>
              {astrologers.list.map((a) => <option key={a.id} value={a.id}>{a.full_name}</option>)}
            </select>
          </Field>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Date"><input type="date" required min={toDay(new Date())} value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} className={inputCls} /></Field>
            <Field label="Time"><input type="time" required value={form.time} onChange={(e) => setForm({ ...form, time: e.target.value })} className={inputCls} /></Field>
          </div>
          {astrologer && weekday && (
            <p className={`text-sm ${outside || hours.length === 0 ? "text-amber-400" : "text-slate-400"}`}>
              {hours.length === 0
                ? `${astrologer.full_name} has no working hours on ${weekday}. You can still book.`
                : `${outside ? "Outside working hours. " : ""}${weekday}: ${hours.map((s) => s.replace("-", " to ")).join(", ")}`}
            </p>
          )}
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={onClose} className={plainBtn}>Cancel</button>
            <button disabled={isLoading || !form.userId} className={primaryBtn}>{isLoading ? "Saving..." : appointment ? "Save" : "Book"}</button>
          </div>
        </form>
      </Loaded>
    </Modal>
  );
};

const MonthView = ({ appointments, onOpen }: { appointments: Appointment[]; onOpen: (a: Appointment) => void }) => {
  const today = toDay(new Date());
  const [month, setMonth] = useState(today.slice(0, 7));
  const first = `${month}-01`;
  const offset = (new Date(`${first}T12:00:00`).getDay() + 6) % 7; // weeks start on Monday
  const start = addDays(first, -offset);
  const last = addDays(`${addDays(first, 31).slice(0, 7)}-01`, -1);
  const days = Array.from({ length: Math.ceil((offset + Number(last.slice(8))) / 7) * 7 }, (_, i) => addDays(start, i));

  return (
    <div className="p-5">
      <div className="mb-4 flex items-center gap-2 text-white">
        <button aria-label="Previous month" onClick={() => setMonth(addDays(first, -1).slice(0, 7))} className={iconBtn}><ChevronLeft className="h-4 w-4" /></button>
        <span className="w-40 text-center text-sm font-medium">{new Date(`${first}T12:00:00`).toLocaleDateString("en-IN", { month: "long", year: "numeric" })}</span>
        <button aria-label="Next month" onClick={() => setMonth(addDays(first, 31).slice(0, 7))} className={iconBtn}><ChevronRight className="h-4 w-4" /></button>
      </div>
      <div className="overflow-x-auto">
        <div className="grid min-w-[700px] grid-cols-7 gap-px overflow-hidden rounded-xl border border-white/5 bg-white/5 text-xs">
          {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => <div key={d} className="bg-slate-900 p-2 text-slate-400">{d}</div>)}
          {days.map((day) => (
            <div key={day} className={`min-h-[84px] bg-slate-900 p-2 ${day.startsWith(month) ? "" : "opacity-40"}`}>
              <span className={day === today ? "rounded-full bg-indigo-600 px-1.5 py-0.5 text-white" : "text-slate-400"}>{Number(day.slice(8))}</span>
              {appointments.filter((a) => dayOf(a) === day).map((a) => (
                <button key={a.id} disabled={day < today} onClick={() => onOpen(a)} title={`${a.time} ${customerName(a.user)} with ${a.astrolger.full_name}`}
                  className="mt-1 block w-full truncate rounded bg-indigo-500/20 px-1.5 py-1 text-left text-indigo-200 enabled:hover:bg-indigo-500/30">
                  {a.time} {customerName(a.user) || a.user.email}
                </button>
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

const Appointments = () => {
  const query = useQuery<Appointment[], Error>("appointments", async () => (await userRequest({ url: "/appointments" })).data);
  const [search, setSearch] = useState("");
  const [show, setShow] = useState("Upcoming");
  const [view, setView] = useState("List");
  const [editing, setEditing] = useState<Appointment | "new" | null>(null);
  const { mutate: cancel } = useSave(
    (id: string) => ({ url: `/appointments/${id}`, method: "delete" }),
    { done: "Appointment cancelled", refresh: ["appointments"] }
  );

  const today = toDay(new Date());
  const all = query.data ?? [];
  const words = search.toLowerCase().split(/\s+/).filter(Boolean);
  const matching = all.filter((a) => {
    const text = `${customerName(a.user)} ${a.user.email} ${a.user.telephone} ${a.astrolger.full_name}`.toLowerCase();
    return words.every((w) => text.includes(w));
  });
  const upcoming = matching.filter((a) => dayOf(a) >= today);
  const past = matching.filter((a) => dayOf(a) < today).reverse(); // latest first
  const within = (days: number) => all.filter((a) => dayOf(a) >= today && dayOf(a) < addDays(today, days)).length;

  return (
    <Page
      title="Appointments"
      actions={<button onClick={() => setEditing("new")} className={primaryBtn}><Plus className="h-4 w-4" /> New appointment</button>}
    >
      <Loaded queries={[query]}>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
          <Stat label="Today" value={within(1)} />
          <Stat label="Next 7 days" value={within(7)} />
          <Stat label="All upcoming" value={all.filter((a) => dayOf(a) >= today).length} />
        </div>
        <div className="flex flex-wrap gap-2">
          <SearchBox value={search} onChange={setSearch} placeholder="Search customer or astrologer" />
          {view === "List" && (
            <select aria-label="Show" value={show} onChange={(e) => setShow(e.target.value)} className={`${inputCls} !w-auto`}><option>Upcoming</option><option>Past</option></select>
          )}
          <select aria-label="View" value={view} onChange={(e) => setView(e.target.value)} className={`${inputCls} !w-auto`}><option>List</option><option>Calendar</option></select>
        </div>
        <Panel flush>
          {view === "Calendar" ? <MonthView appointments={matching} onOpen={setEditing} /> : all.length === 0 ? <Empty>No appointments yet</Empty> : (
            <Table
              rows={show === "Upcoming" ? upcoming : past}
              empty={`No ${show.toLowerCase()} appointments`}
              columns={[
                { label: "Date", cell: (a) => <span className="whitespace-nowrap text-white">{showDay(dayOf(a))}, {a.time}</span> },
                { label: "Customer", cell: (a) => <><span className="block">{customerName(a.user) || a.user.email}</span><span className="text-xs text-slate-500">{a.user.telephone || a.user.email}</span></> },
                { label: "Astrologer", cell: (a) => a.astrolger.full_name },
                {
                  label: "Actions", right: true, cell: (a) => dayOf(a) >= today && (
                    <span className="inline-flex gap-4">
                      <button onClick={() => setEditing(a)} className="text-indigo-400 hover:text-indigo-300">Reschedule</button>
                      <button onClick={() => window.confirm(`Cancel ${customerName(a.user) || a.user.email}'s appointment? They are not told automatically.`) && cancel(a.id)} className="text-red-400 hover:text-red-300">Cancel</button>
                    </span>
                  ),
                },
              ]}
            />
          )}
        </Panel>
      </Loaded>
      {editing && <AppointmentForm appointment={editing === "new" ? undefined : editing} onClose={() => setEditing(null)} />}
    </Page>
  );
};

export default Appointments;
