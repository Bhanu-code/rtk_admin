import { useState } from "react";
import { Field, Modal, inputCls, plainBtn, primaryBtn } from "@/components/admin/ui";
import { useSave } from "@/utils/queries";

const EMPTY = { firstname: "", lastname: "", email: "", telephone: "" };

const AddCustomer = ({ onClose, onAdded }: { onClose: () => void; onAdded: (id: string) => void }) => {
  const [form, setForm] = useState(EMPTY);
  const { mutate: save, isLoading } = useSave(
    (data: typeof EMPTY) => ({ url: "/user", method: "post", data }),
    { done: "Customer added", refresh: ["get-customers"], onSuccess: (user) => onAdded(user.id) }
  );
  const input = (key: keyof typeof EMPTY, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <input value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })} className={inputCls} {...props} />
  );

  return (
    <Modal
      title="Add customer" onClose={onClose}
      description="For customers who call or visit the shop. If they register on the website later with this email, they keep their orders."
    >
      <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); save(form); }}>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="First name">{input("firstname", { required: true })}</Field>
          <Field label="Last name">{input("lastname")}</Field>
        </div>
        <Field label="Email">{input("email", { type: "email", required: true })}</Field>
        <Field label="Mobile number">{input("telephone", { type: "tel", required: true })}</Field>
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} className={plainBtn}>Cancel</button>
          <button disabled={isLoading} className={primaryBtn}>{isLoading ? "Adding..." : "Add customer"}</button>
        </div>
      </form>
    </Modal>
  );
};

export default AddCustomer;
