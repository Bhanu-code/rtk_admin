import { useState } from "react";
import { Pencil, Plus, Trash2, X } from "lucide-react";
import { Field, Loaded, Modal, Page, Panel, Table, iconBtn, inputCls, plainBtn, primaryBtn } from "@/components/admin/ui";
import { Astrologer, useAstrologers, useSave } from "@/utils/queries";

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const EMPTY: Omit<Astrologer, "id"> = { full_name: "", experience: "", contact_no: "", address: "", availibity: {} };

const AstrologerForm = ({ astrologer, onClose }: { astrologer?: Astrologer; onClose: () => void }) => {
  const [form, setForm] = useState(astrologer ?? EMPTY);
  const hours = form.availibity ?? {};
  const { mutate: save, isLoading } = useSave(
    () => ({ url: astrologer ? `/astrologers/${astrologer.id}` : "/astrologers", method: astrologer ? "put" : "post", data: form }),
    { done: "Astrologer saved", refresh: ["astrologers"], onSuccess: onClose }
  );

  const setSlots = (day: string, slots: string[]) => setForm({ ...form, availibity: { ...hours, [day]: slots } });
  const input = (key: "full_name" | "experience" | "contact_no" | "address", props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <input value={form[key] ?? ""} onChange={(e) => setForm({ ...form, [key]: e.target.value })} className={inputCls} {...props} />
  );

  return (
    <Modal title={astrologer ? "Edit astrologer" : "Add astrologer"} description="Customers see the name and experience on the website's astrology page." onClose={onClose}>
      <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); save(undefined); }}>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Name">{input("full_name", { required: true })}</Field>
          <Field label="Experience">{input("experience", { required: true, placeholder: "15 years, Vedic astrology" })}</Field>
          <Field label="Contact number">{input("contact_no", { required: true, type: "tel" })}</Field>
          <Field label="Address">{input("address")}</Field>
        </div>
        <fieldset>
          <legend className="mb-2 text-sm text-slate-300">Working hours</legend>
          <div className="divide-y divide-white/5 rounded-xl border border-white/10">
            {DAYS.map((day) => {
              const slots = hours[day] ?? [];
              const setTime = (index: number, part: 0 | 1, time: string) =>
                setSlots(day, slots.map((slot, i) => {
                  if (i !== index) return slot;
                  const times = slot.split("-");
                  times[part] = time;
                  return times.join("-");
                }));
              return (
                <div key={day} className="flex items-start gap-3 px-3 py-2 text-sm">
                  <span className="w-24 py-2 text-slate-300">{day}</span>
                  <div className="flex-1 space-y-2">
                    {slots.length === 0 && <p className="py-2 text-slate-500">Not available</p>}
                    {slots.map((slot, i) => (
                      <div key={i} className="flex items-center gap-2">
                        <input type="time" required aria-label={`${day} from`} value={slot.split("-")[0]} onChange={(e) => setTime(i, 0, e.target.value)} className={`${inputCls} !w-auto !px-2 !py-1.5`} />
                        to
                        <input type="time" required aria-label={`${day} to`} value={slot.split("-")[1] ?? ""} onChange={(e) => setTime(i, 1, e.target.value)} className={`${inputCls} !w-auto !px-2 !py-1.5`} />
                        <button type="button" aria-label={`Remove ${day} hours`} onClick={() => setSlots(day, slots.filter((_, j) => j !== i))} className={iconBtn}><X className="h-4 w-4" /></button>
                      </div>
                    ))}
                  </div>
                  <button type="button" aria-label={`Add ${day} hours`} onClick={() => setSlots(day, [...slots, "10:00-18:00"])} className={iconBtn}><Plus className="h-4 w-4" /></button>
                </div>
              );
            })}
          </div>
        </fieldset>
        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} className={plainBtn}>Cancel</button>
          <button disabled={isLoading} className={primaryBtn}>{isLoading ? "Saving..." : "Save"}</button>
        </div>
      </form>
    </Modal>
  );
};

const Astrologers = () => {
  const query = useAstrologers();
  const [editing, setEditing] = useState<Astrologer | "new" | null>(null);
  const { mutate: remove } = useSave(
    (id: string) => ({ url: `/astrologers/${id}`, method: "delete" }),
    { done: "Astrologer deleted", refresh: ["astrologers", "appointments"] }
  );

  return (
    <Page
      title="Astrologers" subtitle="They appear on the website's astrology page, where customers can call to book"
      actions={<button onClick={() => setEditing("new")} className={primaryBtn}><Plus className="h-4 w-4" /> Add astrologer</button>}
    >
      <Loaded queries={[query]}>
        <Panel flush>
          <Table
            rows={query.list}
            empty="No astrologers yet. Add one to show the consultation section on the website."
            columns={[
              { label: "Name", sort: (a) => a.full_name ?? "", cell: (a) => <><span className="block text-white">{a.full_name}</span><span className="text-xs text-slate-500">{a.address}</span></> },
              { label: "Experience", cell: (a) => a.experience },
              { label: "Contact", cell: (a) => <a href={`tel:${a.contact_no}`} className="whitespace-nowrap hover:text-white">{a.contact_no}</a> },
              {
                label: "Working hours", cell: (a) => {
                  const days = DAYS.filter((d) => a.availibity?.[d]?.length);
                  return days.length === 0 ? "Not set" : days.map((d) => (
                    <span key={d} className="block whitespace-nowrap text-xs">{d.slice(0, 3)} {a.availibity![d].map((s) => s.replace("-", " to ")).join(", ")}</span>
                  ));
                },
              },
              {
                label: "Actions", right: true, cell: (a) => (
                  <>
                    <button aria-label={`Edit ${a.full_name}`} onClick={() => setEditing(a)} className={iconBtn}><Pencil className="h-4 w-4" /></button>
                    <button aria-label={`Delete ${a.full_name}`} onClick={() => window.confirm(`Delete ${a.full_name}? Their past appointments are deleted too.`) && remove(a.id)} className={iconBtn}><Trash2 className="h-4 w-4" /></button>
                  </>
                ),
              },
            ]}
          />
        </Panel>
      </Loaded>
      {editing && <AstrologerForm astrologer={editing === "new" ? undefined : editing} onClose={() => setEditing(null)} />}
    </Page>
  );
};

export default Astrologers;
