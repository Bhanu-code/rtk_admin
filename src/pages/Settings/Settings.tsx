import { useState } from "react";
import { useQuery } from "react-query";
import { useDispatch, useSelector } from "react-redux";
import { Field, Loaded, Page, Panel, inputCls, primaryBtn } from "@/components/admin/ui";
import { nameChanged } from "@/redux/userRedux";
import { customerName } from "@/utils/orders";
import { useSave } from "@/utils/queries";
import { userRequest } from "@/utils/requestMethods";

interface Admin { id: string; firstname: string | null; lastname: string | null; email: string }

const NEW_ADMIN = { firstname: "", lastname: "", email: "", password: "" };

const Settings = () => {
  const dispatch = useDispatch();
  const me = useSelector((state: any) => state.user);
  const [account, setAccount] = useState({ firstname: me.firstName ?? "", lastname: me.lastName ?? "", currentPassword: "", newPassword: "" });
  const [admin, setAdmin] = useState(NEW_ADMIN);
  const admins = useQuery<Admin[], Error>("admins", async () => (await userRequest({ url: "/auth/admins" })).data);

  const saveAccount = useSave(() => ({ url: "/account", method: "put", data: account }), {
    done: "Account saved", refresh: ["admins"],
    onSuccess: (name) => {
      dispatch(nameChanged(name));
      setAccount({ ...account, currentPassword: "", newPassword: "" });
    },
  });
  const addAdmin = useSave(() => ({ url: "/auth/register", method: "post", data: admin }), {
    done: "Admin added", refresh: ["admins"], onSuccess: () => setAdmin(NEW_ADMIN),
  });
  const removeAdmin = useSave((id: string) => ({ url: `/auth/admins/${id}`, method: "delete" }), {
    done: "Access removed", refresh: ["admins"],
  });

  return (
    <Page title="Settings">
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <Panel title="Your account">
          <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); saveAccount.mutate(undefined); }}>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="First name"><input required value={account.firstname} onChange={(e) => setAccount({ ...account, firstname: e.target.value })} className={inputCls} /></Field>
              <Field label="Last name"><input value={account.lastname} onChange={(e) => setAccount({ ...account, lastname: e.target.value })} className={inputCls} /></Field>
            </div>
            <Field label="New password (leave empty to keep the current one)">
              <input type="password" autoComplete="new-password" minLength={8} value={account.newPassword} onChange={(e) => setAccount({ ...account, newPassword: e.target.value })} className={inputCls} />
            </Field>
            {account.newPassword && (
              <Field label="Current password">
                <input type="password" autoComplete="current-password" required value={account.currentPassword} onChange={(e) => setAccount({ ...account, currentPassword: e.target.value })} className={inputCls} />
              </Field>
            )}
            <button disabled={saveAccount.isLoading} className={primaryBtn}>Save</button>
          </form>
        </Panel>

        <Panel title="People with admin access" note="They can see and change everything in this panel">
          <Loaded queries={[admins]}>
            <ul className="mb-6 divide-y divide-white/5">
              {admins.data?.map((a) => (
                <li key={a.id} className="flex items-center justify-between gap-3 py-3 text-sm">
                  <span className="min-w-0"><span className="block text-white">{customerName(a) || "—"}</span><span className="block truncate text-slate-500">{a.email}</span></span>
                  {a.id === me.userId ? <span className="text-slate-500">You</span> : (
                    <button onClick={() => window.confirm(`Remove admin access for ${a.email}?`) && removeAdmin.mutate(a.id)} className="text-red-400 hover:text-red-300">Remove</button>
                  )}
                </li>
              ))}
            </ul>
          </Loaded>
          <form className="space-y-4 border-t border-white/5 pt-5" onSubmit={(e) => { e.preventDefault(); addAdmin.mutate(undefined); }}>
            <h3 className="text-sm font-medium text-white">Add an admin</h3>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="First name"><input required value={admin.firstname} onChange={(e) => setAdmin({ ...admin, firstname: e.target.value })} className={inputCls} /></Field>
              <Field label="Last name"><input value={admin.lastname} onChange={(e) => setAdmin({ ...admin, lastname: e.target.value })} className={inputCls} /></Field>
              <Field label="Email"><input type="email" required autoComplete="off" value={admin.email} onChange={(e) => setAdmin({ ...admin, email: e.target.value })} className={inputCls} /></Field>
              <Field label="Password"><input type="password" required minLength={8} autoComplete="new-password" value={admin.password} onChange={(e) => setAdmin({ ...admin, password: e.target.value })} className={inputCls} /></Field>
            </div>
            <button disabled={addAdmin.isLoading} className={primaryBtn}>Add admin</button>
          </form>
        </Panel>
      </div>
    </Page>
  );
};

export default Settings;
