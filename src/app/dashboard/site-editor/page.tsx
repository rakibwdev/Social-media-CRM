"use client";

import { useEffect, useMemo, useState } from "react";
import DashboardShell from "@/components/DashboardShell";
import { useSellerSession } from "@/lib/useSession";
import { Save, Plus, Trash2, ArrowUp, ArrowDown, Eye, EyeOff, FilePlus2, Copy, LayoutTemplate } from "lucide-react";

type SectionType = "hero" | "products" | "about" | "testimonials" | "contact" | "footer";
type Section = { id: string; type: SectionType; visible: boolean; title: string; subtitle: string; buttonText?: string; align?: "left" | "center"; };
type PageBuilder = { id: string; name: string; slug: string; status: "draft" | "published"; template: "classic" | "modern" | "bold"; primaryColor: string; accentColor: string; sections: Section[]; };
type BuilderState = { pages: PageBuilder[]; activePageId: string };

function uid(prefix = "id") { return `${prefix}-${Math.random().toString(36).slice(2, 9)}`; }
function keyFor(sellerId: string) { return `smcrm_site_builder_v3_${sellerId}`; }
const sectionLabels: Record<SectionType, string> = { hero: "Hero", products: "Products Grid", about: "About", testimonials: "Testimonials", contact: "Contact", footer: "Footer" };

function makeDefaultSections(siteName: string): Section[] {
  return [
    { id: uid("sec"), type: "hero", visible: true, title: `Welcome to ${siteName}`, subtitle: "Quality products, honest prices, fast delivery.", buttonText: "Shop now", align: "left" },
    { id: uid("sec"), type: "products", visible: true, title: "Featured products", subtitle: "Our best selling items, ready for order.", align: "left" },
    { id: uid("sec"), type: "about", visible: true, title: "About us", subtitle: "We sell quality products and deliver nationwide with cash on delivery.", align: "left" },
    { id: uid("sec"), type: "contact", visible: true, title: "Contact & Order", subtitle: "Call us or place your order directly from the product page.", align: "left" },
    { id: uid("sec"), type: "footer", visible: true, title: "Thank you for shopping", subtitle: "Powered by SosalCRM", align: "center" },
  ];
}
function makePage(name: string, slug: string, siteName: string, template: PageBuilder["template"] = "modern"): PageBuilder {
  return { id: uid("page"), name, slug, status: "published", template, primaryColor: "#2f7df6", accentColor: "#0f9f6e", sections: makeDefaultSections(siteName) };
}
function defaultState(siteName: string): BuilderState {
  const home = makePage("Home Page", "home", siteName, "modern");
  return { pages: [home], activePageId: home.id };
}

export default function SiteEditorPage() {
  const { seller } = useSellerSession();
  const [state, setState] = useState<BuilderState>(() => defaultState("Our Store"));
  const [saved, setSaved] = useState(false);
  const [newPageName, setNewPageName] = useState("");

  useEffect(() => {
    try {
      const raw = localStorage.getItem(keyFor(seller.id));
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed?.pages?.length) { setState(parsed); return; }
      }
    } catch {}
    setState(defaultState(seller.name));
  }, [seller.id, seller.name]);

  const active = state.pages.find((p) => p.id === state.activePageId) || state.pages[0];

  function setActivePage(pageId: string) { setState((prev) => ({ ...prev, activePageId: pageId })); }
  function updatePage(patch: Partial<PageBuilder>) { setState((prev) => ({ ...prev, pages: prev.pages.map((p) => p.id === active.id ? { ...p, ...patch } : p) })); }
  function updateSection(id: string, patch: Partial<Section>) { updatePage({ sections: active.sections.map((s) => s.id === id ? { ...s, ...patch } : s) }); }
  function addSection(type: SectionType) { updatePage({ sections: [...active.sections, { id: uid("sec"), type, visible: true, title: sectionLabels[type], subtitle: `Edit this ${sectionLabels[type].toLowerCase()} content.`, buttonText: type === "hero" ? "Shop now" : undefined, align: "left" }] }); }
  function moveSection(id: string, dir: -1 | 1) { const arr = [...active.sections]; const i = arr.findIndex((s) => s.id === id); const j = i + dir; if (i < 0 || j < 0 || j >= arr.length) return; [arr[i], arr[j]] = [arr[j], arr[i]]; updatePage({ sections: arr }); }
  function removeSection(id: string) { const arr = active.sections.filter((s) => s.id !== id); if (arr.length) updatePage({ sections: arr }); }
  function addPage() { const name = newPageName.trim() || `Landing Page ${state.pages.length + 1}`; const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "") || `page-${state.pages.length + 1}`; const page = makePage(name, slug, seller.name, "modern"); setState((prev) => ({ ...prev, pages: [...prev.pages, page], activePageId: page.id })); setNewPageName(""); }
  function duplicatePage() { const copy: PageBuilder = { ...active, id: uid("page"), name: `${active.name} (Copy)`, slug: `${active.slug}-copy`, sections: active.sections.map((s) => ({ ...s, id: uid("sec") })) }; setState((prev) => ({ ...prev, pages: [...prev.pages, copy], activePageId: copy.id })); }
  function deletePage(id: string) { if (state.pages.length <= 1) return; const pages = state.pages.filter((p) => p.id !== id); setState({ pages, activePageId: state.activePageId === id ? pages[0].id : state.activePageId }); }
  function save() { localStorage.setItem(keyFor(seller.id), JSON.stringify(state)); setSaved(true); setTimeout(() => setSaved(false), 1500); }

  const visibleSections = useMemo(() => active.sections.filter((s) => s.visible), [active.sections]);

  return (
    <DashboardShell title="Pages" subtitle="Add pages, select a template, then click any text in the preview to edit it (contenteditable)." action={<button onClick={save} className="inline-flex items-center gap-2 rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700"><Save className="h-4 w-4" /> {saved ? "Saved" : "Save"}</button>}>
      <div className="grid gap-6 xl:grid-cols-[300px_minmax(0,1fr)]">
        <div className="space-y-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="flex items-center justify-between gap-2"><h2 className="font-semibold text-slate-900">Pages</h2><button onClick={duplicatePage} className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"><Copy className="h-3.5 w-3.5" />Copy</button></div>
            <div className="mt-3 space-y-2">
              {state.pages.map((p) => (
                <button key={p.id} onClick={() => setActivePage(p.id)} className={`w-full rounded-xl border px-3 py-2 text-left ${active.id === p.id ? "border-brand-300 bg-brand-50/50" : "border-slate-200 bg-white hover:bg-slate-50"}`}>
                  <div className="flex items-center justify-between gap-2"><p className="text-sm font-medium text-slate-900 truncate">{p.name}</p><span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${p.status === "published" ? "bg-emerald-100 text-emerald-700" : "bg-slate-100 text-slate-600"}`}>{p.status}</span></div>
                  <p className="mt-0.5 text-[11px] text-slate-500">/{p.slug} · {p.template}</p>
                </button>
              ))}
            </div>
            <div className="mt-3 flex gap-2">
              <input value={newPageName} onChange={(e) => setNewPageName(e.target.value)} placeholder="New page name" className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
              <button onClick={addPage} className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-3 py-2 text-xs font-semibold text-white"><FilePlus2 className="h-3.5 w-3.5" />Add</button>
            </div>
            {state.pages.length > 1 && <button onClick={() => deletePage(active.id)} className="mt-3 text-xs font-medium text-rose-600 hover:text-rose-700">Delete current page</button>}
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="flex items-center gap-2"><LayoutTemplate className="h-4 w-4 text-brand-600" /><h2 className="font-semibold text-slate-900">Template & style</h2></div>
            <div className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-600">Template</label>
                <div className="mt-2 grid grid-cols-3 gap-2">{(["classic", "modern", "bold"] as const).map((t) => (<button key={t} onClick={() => updatePage({ template: t })} className={`rounded-lg border px-2 py-2 text-xs font-semibold capitalize ${active.template === t ? "border-brand-300 bg-brand-50 text-brand-700" : "border-slate-200 text-slate-600"}`}>{t}</button>))}</div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div><label className="block text-xs font-medium text-slate-600">Primary</label><div className="mt-1 flex items-center gap-2"><input type="color" value={active.primaryColor} onChange={(e) => updatePage({ primaryColor: e.target.value })} className="h-9 w-10 rounded border border-slate-200 p-1" /><input value={active.primaryColor} onChange={(e) => updatePage({ primaryColor: e.target.value })} className="w-full rounded-lg border border-slate-300 px-2 py-2 text-xs" /></div></div>
                <div><label className="block text-xs font-medium text-slate-600">Accent</label><div className="mt-1 flex items-center gap-2"><input type="color" value={active.accentColor} onChange={(e) => updatePage({ accentColor: e.target.value })} className="h-9 w-10 rounded border border-slate-200 p-1" /><input value={active.accentColor} onChange={(e) => updatePage({ accentColor: e.target.value })} className="w-full rounded-lg border border-slate-300 px-2 py-2 text-xs" /></div></div>
              </div>
              <div><label className="block text-xs font-medium text-slate-600">Page status</label><select value={active.status} onChange={(e) => updatePage({ status: e.target.value as "draft" | "published" })} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"><option value="published">Published</option><option value="draft">Draft</option></select></div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold text-slate-900">Sections</h2>
              <details className="group relative">
                <summary className="list-none cursor-pointer inline-flex items-center gap-1 rounded-lg bg-slate-900 px-3 py-2 text-xs font-semibold text-white"><Plus className="h-3.5 w-3.5" /> Add</summary>
                <div className="absolute right-0 z-10 mt-2 w-44 rounded-xl border border-slate-200 bg-white p-2 shadow-lg">
                  {(Object.keys(sectionLabels) as SectionType[]).map((t) => (<button key={t} onClick={(e) => { addSection(t); (e.currentTarget.closest("details") as HTMLDetailsElement)?.removeAttribute("open"); }} className="block w-full rounded-lg px-3 py-2 text-left text-sm text-slate-700 hover:bg-slate-50">{sectionLabels[t]}</button>))}
                </div>
              </details>
            </div>
            <div className="mt-3 space-y-2">
              {active.sections.map((s, idx) => (
                <div key={s.id} className="rounded-xl border border-slate-200 px-3 py-2 bg-white">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-medium text-slate-900">{sectionLabels[s.type]}</p>
                    <div className="flex items-center gap-1">
                      <button onClick={() => moveSection(s.id, -1)} disabled={idx === 0} className="rounded p-1 text-slate-500 hover:bg-slate-100 disabled:opacity-30"><ArrowUp className="h-3.5 w-3.5" /></button>
                      <button onClick={() => moveSection(s.id, 1)} disabled={idx === active.sections.length - 1} className="rounded p-1 text-slate-500 hover:bg-slate-100 disabled:opacity-30"><ArrowDown className="h-3.5 w-3.5" /></button>
                      <button onClick={() => updateSection(s.id, { visible: !s.visible })} className="rounded p-1 text-slate-500 hover:bg-slate-100">{s.visible ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}</button>
                      <button onClick={() => removeSection(s.id)} className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"><Trash2 className="h-3.5 w-3.5" /></button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
          <div className="border-b border-slate-200 px-5 py-3 flex items-center justify-between bg-slate-50">
            <div>
              <p className="text-sm font-semibold text-slate-900">Editable preview</p>
              <p className="text-xs text-slate-500">Click text and type to edit (contenteditable). Then Save.</p>
            </div>
            <span className="text-xs text-slate-500">{seller.domain}/{active.slug}</span>
          </div>

          <div className="bg-white">
            <div className="border-b border-slate-200 px-6 py-4 flex items-center justify-between">
              <span className="font-bold text-slate-900">{seller.name}</span>
              <span className="text-xs text-slate-400">{active.template} template</span>
            </div>

            {visibleSections.map((s) => (
              <section key={s.id} className="border-b border-slate-100">
                {s.type === "hero" && (
                  <div className="px-8 py-16 text-white" style={{ background: `linear-gradient(135deg, ${active.primaryColor}, ${active.accentColor})`, textAlign: s.align || "left" }}>
                    <p className="text-xs uppercase tracking-wider opacity-80">{seller.domain}</p>
                    <h1 contentEditable suppressContentEditableWarning onBlur={(e) => updateSection(s.id, { title: e.currentTarget.textContent || "" })} className="mt-3 text-4xl font-extrabold outline-none">{s.title}</h1>
                    <p contentEditable suppressContentEditableWarning onBlur={(e) => updateSection(s.id, { subtitle: e.currentTarget.textContent || "" })} className="mt-4 max-w-2xl text-lg text-white/85 outline-none">{s.subtitle}</p>
                    <span contentEditable suppressContentEditableWarning onBlur={(e) => updateSection(s.id, { buttonText: e.currentTarget.textContent || "" })} className="mt-6 inline-block rounded-xl bg-white px-6 py-3 text-sm font-semibold outline-none" style={{ color: active.primaryColor }}>{s.buttonText || "Shop now"}</span>
                  </div>
                )}
                {s.type === "products" && (
                  <div className="px-8 py-12" style={{ textAlign: s.align || "left" }}>
                    <h2 contentEditable suppressContentEditableWarning onBlur={(e) => updateSection(s.id, { title: e.currentTarget.textContent || "" })} className="text-2xl font-bold text-slate-900 outline-none">{s.title}</h2>
                    <p contentEditable suppressContentEditableWarning onBlur={(e) => updateSection(s.id, { subtitle: e.currentTarget.textContent || "" })} className="mt-2 text-slate-600 outline-none">{s.subtitle}</p>
                    <div className="mt-6 grid grid-cols-3 gap-4">{[1,2,3].map((i) => (<div key={i} className="rounded-xl border border-slate-200 p-3"><div className="h-28 rounded-lg bg-slate-100" /><div className="mt-3 h-3 w-3/4 rounded bg-slate-200" /><div className="mt-2 h-3 w-1/2 rounded bg-slate-100" /></div>))}</div>
                  </div>
                )}
                {s.type === "about" && (
                  <div className="px-8 py-12 bg-slate-50" style={{ textAlign: s.align || "left" }}>
                    <h2 contentEditable suppressContentEditableWarning onBlur={(e) => updateSection(s.id, { title: e.currentTarget.textContent || "" })} className="text-2xl font-bold text-slate-900 outline-none">{s.title}</h2>
                    <p contentEditable suppressContentEditableWarning onBlur={(e) => updateSection(s.id, { subtitle: e.currentTarget.textContent || "" })} className="mt-3 text-slate-600 leading-7 outline-none">{s.subtitle}</p>
                  </div>
                )}
                {s.type === "testimonials" && (
                  <div className="px-8 py-12" style={{ textAlign: s.align || "left" }}>
                    <h2 contentEditable suppressContentEditableWarning onBlur={(e) => updateSection(s.id, { title: e.currentTarget.textContent || "" })} className="text-2xl font-bold text-slate-900 outline-none">{s.title}</h2>
                    <p contentEditable suppressContentEditableWarning onBlur={(e) => updateSection(s.id, { subtitle: e.currentTarget.textContent || "" })} className="mt-2 text-slate-600 outline-none">{s.subtitle}</p>
                  </div>
                )}
                {s.type === "contact" && (
                  <div className="px-8 py-12" style={{ textAlign: s.align || "left" }}>
                    <h2 contentEditable suppressContentEditableWarning onBlur={(e) => updateSection(s.id, { title: e.currentTarget.textContent || "" })} className="text-2xl font-bold text-slate-900 outline-none">{s.title}</h2>
                    <p contentEditable suppressContentEditableWarning onBlur={(e) => updateSection(s.id, { subtitle: e.currentTarget.textContent || "" })} className="mt-2 text-slate-600 outline-none">{s.subtitle}</p>
                    <p className="mt-4 font-medium" style={{ color: active.primaryColor }}>{seller.phone}</p>
                  </div>
                )}
                {s.type === "footer" && (
                  <div className="px-8 py-8 bg-slate-50 text-center">
                    <h3 contentEditable suppressContentEditableWarning onBlur={(e) => updateSection(s.id, { title: e.currentTarget.textContent || "" })} className="font-semibold text-slate-900 outline-none">{s.title}</h3>
                    <p contentEditable suppressContentEditableWarning onBlur={(e) => updateSection(s.id, { subtitle: e.currentTarget.textContent || "" })} className="mt-1 text-sm text-slate-500 outline-none">{s.subtitle}</p>
                  </div>
                )}
              </section>
            ))}
          </div>
        </div>
      </div>
    </DashboardShell>
  );
}
