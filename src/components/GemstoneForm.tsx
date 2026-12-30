// Adds a gemstone page, or edits the one in the URL.
import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "react-query";
import { useNavigate, useParams } from "react-router-dom";
import { Plus, Upload, X } from "lucide-react";
import { toast } from "sonner";
import FormattedPasteArea from "@/components/blog/FormattedPasteArea";
import { Field, Loaded, Page, Panel, iconBtn, inputCls, plainBtn, primaryBtn } from "@/components/admin/ui";
import { userRequest } from "@/utils/requestMethods";
import { smallPhoto } from "@/utils/photos";

const ARTICLES = [
  { key: "whoShouldWear", label: "Who should wear" },
  { key: "benefits", label: "Benefits" },
  { key: "prices", label: "Prices" },
  { key: "quality", label: "Quality" },
  { key: "specifications", label: "Specifications" },
  { key: "faqs", label: "FAQs" },
  { key: "curiousFacts", label: "Curious facts" },
];

const MAX_IMAGE_MB = 4; // the server refuses requests over 4.5 MB

const stripTags = (html: string) => html.replace(/<\/(p|li)>/g, ", ").replace(/<[^>]*>|&nbsp;/g, "").replace(/(,\s*)+/g, ", ").replace(/^, |, $/g, "").trim();

const GemstoneForm = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [form, setForm] = useState<Record<string, string>>({});
  const [names, setNames] = useState([""]);
  const [featured, setFeatured] = useState(false);
  const [image, setImage] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [ready, setReady] = useState(!id);

  // Loaded once: loading again by itself would undo unsaved typing
  const query = useQuery<any, Error>(["gemstone-edit", id], async () => (await userRequest({ url: `/gemstones/${id}` })).data, {
    enabled: !!id, cacheTime: 0, refetchOnReconnect: false, refetchOnWindowFocus: false,
  });
  useEffect(() => {
    const gem = query.data;
    if (!gem) return;
    setForm({
      name: gem.name ?? "", description: gem.description ?? "", shortBenefits: stripTags(gem.shortBenefits ?? ""),
      ...Object.fromEntries(ARTICLES.map(({ key }) => [key, gem[key] ?? ""])),
    });
    setNames(gem.alternateNames?.length ? gem.alternateNames : [""]);
    setFeatured(!!gem.featured);
    setPreview(gem.imageUrl ?? null);
    setReady(true);
  }, [query.data]);

  const save = useMutation<any, Error>(async () => {
    const data = new FormData();
    for (const [key, value] of Object.entries(form)) data.append(key, value === "<p><br></p>" ? "" : value);
    data.append("alternateNames", JSON.stringify(names.map((n) => n.trim()).filter(Boolean)));
    data.append("featured", String(featured));
    if (image) data.append("image", image);
    return userRequest({ url: id ? `/gemstones/${id}` : "/gemstones", method: id ? "put" : "post", data });
  }, {
    onSuccess: () => {
      toast.success("Gemstone saved");
      queryClient.invalidateQueries("get-all-gems");
      queryClient.invalidateQueries(["get-gem-details", id]);
      navigate(id ? `/home/gemblogs/${id}` : "/home/gemblogs");
    },
    onError: (error) => { toast.error(error.message); },
  });

  const chooseImage = (file?: File) => {
    if (!file) return;
    if (file.size > MAX_IMAGE_MB * 1024 * 1024) {
      toast.error(`Choose a photo smaller than ${MAX_IMAGE_MB} MB.`);
      return;
    }
    setImage(file);
    setPreview(URL.createObjectURL(file));
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!preview) toast.error("Choose a photo."); else save.mutate();
  };
  const set = (key: string, value: string) => setForm((prev) => ({ ...prev, [key]: value }));

  return (
    <Page title={id ? "Edit gemstone" : "Add gemstone"} subtitle={form.name}>
      <Loaded queries={id ? [{ ...query, isLoading: !ready }] : []}>
        <form onSubmit={submit} className="max-w-4xl space-y-6">
          <Panel>
            <div className="grid gap-6 md:grid-cols-[200px_1fr]">
              <label className="flex aspect-square cursor-pointer flex-col items-center justify-center gap-2 overflow-hidden rounded-xl border border-dashed border-white/20 text-sm text-slate-400 focus-within:border-indigo-500 hover:border-indigo-500">
                {preview ? <img src={smallPhoto(preview, 320)} alt="" className="min-h-0 flex-1 object-contain p-2" /> : <Upload className="h-6 w-6" />}
                <span className="pb-2">{preview ? "Change photo" : "Choose a photo"}</span>
                <input type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => chooseImage(e.target.files?.[0])} className="sr-only" />
              </label>
              <div className="space-y-4">
                <Field label="Name"><input required value={form.name ?? ""} onChange={(e) => set("name", e.target.value)} className={inputCls} /></Field>
                <Field label="Short description"><textarea required rows={3} value={form.description ?? ""} onChange={(e) => set("description", e.target.value)} className={inputCls} /></Field>
                <Field label="Key benefits, separated by commas"><input value={form.shortBenefits ?? ""} onChange={(e) => set("shortBenefits", e.target.value)} placeholder="Wisdom, Good health, Prosperity" className={inputCls} /></Field>
                <fieldset>
                  <legend className="mb-1.5 text-sm text-slate-300">Other names</legend>
                  <div className="space-y-2">
                    {names.map((name, i) => (
                      <div key={i} className="flex gap-1">
                        <input aria-label={`Other name ${i + 1}`} value={name} onChange={(e) => setNames(names.map((n, j) => (j === i ? e.target.value : n)))} className={inputCls} />
                        {names.length > 1 && <button type="button" aria-label={`Remove name ${i + 1}`} onClick={() => setNames(names.filter((_, j) => j !== i))} className={iconBtn}><X className="h-4 w-4" /></button>}
                      </div>
                    ))}
                  </div>
                  <button type="button" onClick={() => setNames([...names, ""])} className="mt-2 flex items-center gap-1 text-sm text-indigo-400 hover:text-indigo-300"><Plus className="h-4 w-4" /> Add another name</button>
                </fieldset>
                <label className="flex items-center gap-2 text-sm text-slate-200"><input type="checkbox" checked={featured} onChange={(e) => setFeatured(e.target.checked)} className="h-4 w-4 accent-indigo-500" /> Show on the website's home page</label>
              </div>
            </div>
          </Panel>

          {ARTICLES.map(({ key, label }) => (
            <details key={key} className="rounded-2xl border border-white/5 bg-slate-900">
              <summary className="cursor-pointer px-5 py-4 text-sm font-medium text-white">
                {label} {!stripTags(form[key] ?? "") && <span className="font-normal text-slate-500">(empty, not shown on the website)</span>}
              </summary>
              <div className="px-5 pb-5"><FormattedPasteArea content={form[key] ?? ""} onChange={(html) => set(key, html)} /></div>
            </details>
          ))}

          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => navigate(-1)} className={plainBtn}>Cancel</button>
            <button disabled={save.isLoading} className={primaryBtn}>{save.isLoading ? "Saving..." : "Save"}</button>
          </div>
        </form>
      </Loaded>
    </Page>
  );
};

export default GemstoneForm;
