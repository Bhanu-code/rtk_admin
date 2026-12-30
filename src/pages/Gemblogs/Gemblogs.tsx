import { useState } from "react";
import { useQuery } from "react-query";
import { Link, useNavigate } from "react-router-dom";
import { Gem, Plus } from "lucide-react";
import { Empty, Loaded, Page, SearchBox, inputCls, primaryBtn } from "@/components/admin/ui";
import { userRequest } from "@/utils/requestMethods";
import { smallPhoto } from "@/utils/photos";

interface Gemstone { id: string; name: string; imageUrl?: string | null; description?: string; alternateNames?: string[]; featured?: boolean }

const Gemblogs = () => {
  const navigate = useNavigate();
  const query = useQuery<Gemstone[], Error>("get-all-gems", async () => (await userRequest({ url: "/gemstones" })).data, { staleTime: 5 * 60_000 });
  const [search, setSearch] = useState("");
  const [show, setShow] = useState("All");

  const text = search.trim().toLowerCase();
  const found = (query.data ?? [])
    .filter((g) => `${g.name} ${(g.alternateNames ?? []).join(" ")}`.toLowerCase().includes(text) && (show === "All" || g.featured))
    .sort((a, b) => a.name.localeCompare(b.name));

  return (
    <Page
      title="Gem blogs" subtitle="The gemstone pages on the website. Featured ones are shown on its home page."
      actions={<button onClick={() => navigate("/home/gemblogs/add")} className={primaryBtn}><Plus className="h-4 w-4" /> Add gemstone</button>}
    >
      <div className="flex flex-wrap gap-2">
        <SearchBox value={search} onChange={setSearch} placeholder="Search gemstones" />
        <select aria-label="Show" value={show} onChange={(e) => setShow(e.target.value)} className={`${inputCls} !w-auto`}><option>All</option><option>Featured</option></select>
      </div>
      <Loaded queries={[query]}>
        {found.length === 0 && <Empty>{query.data?.length ? "No gemstones match" : "No gemstones yet"}</Empty>}
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {found.map((g) => (
            <Link key={g.id} to={`/home/gemblogs/${g.id}`} className="overflow-hidden rounded-2xl border border-white/5 bg-slate-900 hover:border-white/20">
              <div className="relative flex aspect-square items-center justify-center bg-slate-950">
                {g.imageUrl ? <img src={smallPhoto(g.imageUrl, 320)} alt="" loading="lazy" className="h-full w-full object-contain p-6" /> : <Gem className="h-10 w-10 text-slate-700" />}
                {g.featured && <span className="absolute right-2 top-2 rounded-full bg-amber-400 px-2 py-0.5 text-xs font-medium text-amber-950">Featured</span>}
              </div>
              <div className="p-4">
                <h2 className="text-sm font-medium text-white">{g.name}</h2>
                <p className="mt-1 line-clamp-2 text-xs text-slate-500">{g.description}</p>
              </div>
            </Link>
          ))}
        </div>
      </Loaded>
    </Page>
  );
};

export default Gemblogs;
